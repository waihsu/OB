import {
	useMutation,
	useQueries,
	useQueryClient,
} from "@tanstack/react-query";
import type { FormEvent } from "react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { MAX_BET_NUMBERS_PER_BATCH } from "shared";
import { useToast } from "@/components/toast-context";
import { operationsApi } from "@/entities/operations/api";
import type {
	DrawGameType,
	PlayerProfile,
} from "@/entities/operations/types";
import { queryKeys } from "@/shared/api/query-keys";
import type {
	BetPlacementReceipt,
	BetSlipRejectedNumber,
	BetSlipReviewStatus,
	SelectedNumberLimitInfo,
} from "../types";
import {
	createClientIdempotencyKey,
	formatAmount,
	getErrorMessage,
	isBettableDraw,
} from "../utils/bet-formatters";

export type InitialBetSelection = {
	amount?: number;
	drawId?: string;
	gameType?: DrawGameType;
	number?: string;
};

const normalizeInitialNumber = (
	value: string | undefined,
	gameType: DrawGameType,
) => {
	if (!value) {
		return undefined;
	}

	const width = gameType === "three_d" ? 3 : 2;
	const normalized = value.replace(/\D/g, "").slice(0, width).padStart(width, "0");

	return normalized.length === width ? normalized : undefined;
};

const normalizeStakeInput = (value: string) =>
	value.replace(/\D/g, "").replace(/^0+(?=\d)/, "");

type BetSlipReviewSnapshot = {
	amount: number;
	drawId: string;
	limits: SelectedNumberLimitInfo[];
	numbers: string[];
};

type SavedBetSlipDraft = {
	amount: string;
	drawId: string;
	gameType: DrawGameType;
	numbers: string[];
	savedAt: number;
};

const isSavedBetSlipDraft = (value: unknown): value is SavedBetSlipDraft => {
	if (!value || typeof value !== "object") return false;
	const draft = value as Partial<SavedBetSlipDraft>;
	return (
		typeof draft.amount === "string" &&
		typeof draft.drawId === "string" &&
		(draft.gameType === "two_d" || draft.gameType === "three_d") &&
		Array.isArray(draft.numbers) &&
		typeof draft.savedAt === "number"
	);
};

const BET_SLIP_DRAFT_TTL_MS = 2 * 60 * 60 * 1000;

const createReviewKey = (input: {
	amount: number;
	drawId: string;
	numbers: string[];
}) => JSON.stringify({
	amount: input.amount,
	drawId: input.drawId,
	numbers: [...new Set(input.numbers)].sort(),
});

export const useBetSlip = (initialSelection?: InitialBetSelection) => {
	const { t } = useTranslation();
	const queryClient = useQueryClient();
	const { showToast } = useToast();
	const initialGameType = initialSelection?.gameType ?? "two_d";
	const [selectedGameType, setSelectedGameType] =
		useState<DrawGameType>(initialGameType);
	const [meQuery, drawsQuery, betsQuery, limitQuery] = useQueries({
		queries: [
			{
				queryFn: operationsApi.getMe,
				queryKey: queryKeys.me(),
			},
			{
				queryFn: () => operationsApi.listDraws({ limit: 30 }),
				queryKey: queryKeys.draws({ limit: 30 }),
			},
			{
				queryFn: () => operationsApi.listBets({ limit: 8, status: "pending" }),
				queryKey: queryKeys.bets({ limit: 8, status: "pending" }),
			},
			{
				queryFn: () => operationsApi.getBetLimit(selectedGameType),
				queryKey: queryKeys.betLimit(selectedGameType),
			},
		],
	});
	const player = meQuery.data as PlayerProfile | undefined;
	const draws = useMemo(
		() =>
			(drawsQuery.data ?? []).map((draw) => ({
				...draw,
				gameType: draw.gameType ?? "two_d",
			})),
		[drawsQuery.data],
	);
	const pendingBets = useMemo(() => betsQuery.data ?? [], [betsQuery.data]);
	const limits = limitQuery.data;
	const openDraws = useMemo(
		() =>
			draws
				.filter((draw) => isBettableDraw(draw))
				.sort((left, right) => Date.parse(left.closeAt) - Date.parse(right.closeAt)),
		[draws],
	);
	const drawsById = useMemo(
		() => new Map(draws.map((draw) => [draw.id, draw])),
		[draws],
	);
	const drawGameCounts = useMemo(
		() => ({
			three_d: openDraws.filter((draw) => draw.gameType === "three_d").length,
			two_d: openDraws.filter((draw) => draw.gameType === "two_d").length,
		}),
		[openDraws],
	);
	const visibleOpenDraws = useMemo(
		() => openDraws.filter((draw) => draw.gameType === selectedGameType),
		[openDraws, selectedGameType],
	);
	const [selectedDrawId, setSelectedDrawId] = useState(initialSelection?.drawId ?? "");
	const [amount, setAmount] = useState(
		initialSelection?.amount !== undefined ? String(initialSelection.amount) : "",
	);
	const [selectedNumbers, setSelectedNumbers] = useState<string[]>(() => {
		const initialNumber = normalizeInitialNumber(initialSelection?.number, initialGameType);

		return initialNumber ? [initialNumber] : [];
	});
	const draftKey = player?.userId
		? `ob-player-bet-draft:${player.userId}`
		: null;
	const hasRouteSelection = Boolean(
		initialSelection?.amount !== undefined ||
		initialSelection?.drawId ||
		initialSelection?.gameType ||
		initialSelection?.number,
	);
	const [draftReady, setDraftReady] = useState(false);
	const restoredDraftKeyRef = useRef<string | null>(null);
	const selectedNumbersRef = useRef(selectedNumbers);
	const betSubmitLockRef = useRef(false);
	const betIdempotencyRef = useRef<{ key: string; signature: string } | null>(null);
	const [feedback, setFeedback] = useState<string | null>(null);
	const [isConfirmationOpen, setIsConfirmationOpen] = useState(false);
	const [lastReceipt, setLastReceipt] = useState<BetPlacementReceipt | null>(null);
	const [reviewSnapshot, setReviewSnapshot] =
		useState<BetSlipReviewSnapshot | null>(null);
	useEffect(() => {
		if (!draftKey || restoredDraftKeyRef.current === draftKey) return;
		restoredDraftKeyRef.current = draftKey;

		try {
			const stored = hasRouteSelection ? null : sessionStorage.getItem(draftKey);
			const draft: unknown = stored ? JSON.parse(stored) : null;
			if (isSavedBetSlipDraft(draft) && Date.now() - draft.savedAt <= BET_SLIP_DRAFT_TTL_MS) {
				const numberWidth = draft.gameType === "three_d" ? 3 : 2;
				const numbers = Array.isArray(draft.numbers)
					? [...new Set(draft.numbers.filter((number) =>
						typeof number === "string" && new RegExp(`^\\d{${numberWidth}}$`).test(number),
					))]
					: [];
				setSelectedGameType(draft.gameType);
				setSelectedDrawId(draft.drawId);
				setAmount(normalizeStakeInput(draft.amount));
				setSelectedNumbers(numbers);
				selectedNumbersRef.current = numbers;
				if (numbers.length > 0) {
					showToast({
						message: t("bets.draft.reviewAgain"),
						title: t("bets.draft.restored"),
						tone: "info",
					});
				}
			} else if (stored) {
				sessionStorage.removeItem(draftKey);
			}
		} catch {
			try {
				sessionStorage.removeItem(draftKey);
			} catch {
				// Storage can be unavailable in restricted browser contexts.
			}
		}
		setDraftReady(true);
	}, [draftKey, hasRouteSelection, showToast, t]);

	useEffect(() => {
		if (!draftKey || !draftReady) return;
		try {
			if (!selectedDrawId && selectedNumbers.length === 0) {
				sessionStorage.removeItem(draftKey);
				return;
			}
			const draft: SavedBetSlipDraft = {
				amount,
				drawId: selectedDrawId,
				gameType: selectedGameType,
				numbers: selectedNumbers,
				savedAt: Date.now(),
			};
			sessionStorage.setItem(draftKey, JSON.stringify(draft));
		} catch {
			// The bet flow remains usable when browser storage is unavailable.
		}
	}, [amount, draftKey, draftReady, selectedDrawId, selectedGameType, selectedNumbers]);
	const selectedDraw = selectedDrawId ? drawsById.get(selectedDrawId) : undefined;
	const selectedNumberLength =
		(selectedDraw?.gameType ?? selectedGameType) === "three_d" ? 3 : 2;
	const recentNumbers = useMemo(
		() =>
			[...new Set(pendingBets.map((bet) => bet.number))]
				.filter((number) => number.length === selectedNumberLength)
				.slice(0, 6),
		[pendingBets, selectedNumberLength],
	);
	const totalStake = Number(amount || 0) * selectedNumbers.length;
	const amountValue = Number(amount || 0);
	const minBet = limits?.minBet ?? 1;
	const walletBalance = player?.walletBalance ?? 0;
	const hasTooManyNumbers = selectedNumbers.length > MAX_BET_NUMBERS_PER_BATCH;
	const hasInsufficientBalance = selectedNumbers.length > 0 && totalStake > walletBalance;
	const hasAmountBelowMinimum = amountValue > 0 && amountValue < minBet;
	const slipWarning = hasTooManyNumbers
		? t("bets.toast.tooManyNumbersMessage", {
				count: MAX_BET_NUMBERS_PER_BATCH,
			})
		: hasInsufficientBalance
		? t("bets.toast.insufficientBalanceMessage", {
				balance: formatAmount(walletBalance),
				needed: formatAmount(totalStake),
			})
		: hasAmountBelowMinimum
			? t("bets.toast.minimumBetMessage", {
					amount: formatAmount(minBet),
				})
		: null;
	const removeNumber = useCallback((value: string) => {
		setSelectedNumbers((current) => {
			const nextNumbers = current.filter((item) => item !== value);
			selectedNumbersRef.current = nextNumbers;
			return nextNumbers;
		});
	}, []);
	const selectedNumberLimitKey = useMemo(
		() => [...new Set(selectedNumbers)].sort(),
		[selectedNumbers],
	);
	const currentReviewKey = useMemo(
		() =>
			createReviewKey({
				amount: amountValue,
				drawId: selectedDrawId,
				numbers: selectedNumberLimitKey,
			}),
		[amountValue, selectedDrawId, selectedNumberLimitKey],
	);
	const snapshotReviewKey = reviewSnapshot
		? createReviewKey(reviewSnapshot)
		: "";
	const isReviewFresh =
		Boolean(reviewSnapshot) && snapshotReviewKey === currentReviewKey;
	const reviewNumberLimits = useMutation({
		mutationFn: async (input: {
			amount: number;
			drawId: string;
			numbers: string[];
		}) => {
			if (!input.drawId || input.numbers.length === 0) {
				return { input, limits: [] };
			}

			const limitRows = await operationsApi.getNumberLimits({
				drawId: input.drawId,
				numbers: input.numbers,
			});

			return { input, limits: limitRows };
		},
		onSuccess: ({ input, limits: data }) => {
			setReviewSnapshot({
				amount: input.amount,
				drawId: input.drawId,
				limits: data.map((limit) => {
					const effectiveMaxBet =
						limit.effectiveMaxBet ?? limit.maxBet ?? limits?.maxBet ?? 0;
					const effectivePerNumberCap =
						limit.effectivePerNumberCap ??
						limit.perNumberCap ??
						limits?.perNumberCap ??
						0;

					return {
						effectiveMaxBet,
						effectivePerNumberCap,
						isBlocked: Boolean(limit.isBlocked),
						isCustom: Boolean(
							limit.isBlocked || limit.maxBet || limit.perNumberCap,
						),
						isLoading: false,
						number: limit.number,
						pendingStake: limit.pendingStake ?? 0,
						remainingStake:
							limit.remainingStake ?? Math.max(0, effectivePerNumberCap),
					};
				}),
				numbers: input.numbers,
			});
		},
	});
	const reviewFailedForCurrentSlip = Boolean(
		reviewNumberLimits.isError &&
		reviewNumberLimits.variables &&
		createReviewKey(reviewNumberLimits.variables) === currentReviewKey,
	);
	const numberLimitsByNumber = useMemo(
		() =>
			new Map(
				(isReviewFresh ? reviewSnapshot?.limits ?? [] : []).map((limit) => [
					limit.number,
					limit,
				]),
			),
		[isReviewFresh, reviewSnapshot],
	);
	const selectedNumberLimits: SelectedNumberLimitInfo[] = selectedNumbers.map(
		(number) => {
			const data = numberLimitsByNumber.get(number);
			const effectiveMaxBet =
				data?.effectiveMaxBet ?? limits?.maxBet ?? 0;
			const effectivePerNumberCap =
				data?.effectivePerNumberCap ?? limits?.perNumberCap ?? 0;

			return {
				effectiveMaxBet,
				effectivePerNumberCap,
				isBlocked: Boolean(data?.isBlocked),
				isCustom: Boolean(data?.isCustom),
				isLoading: Boolean(reviewNumberLimits.isPending),
				number,
				pendingStake: data?.pendingStake ?? 0,
				remainingStake:
					data?.remainingStake ?? Math.max(0, effectivePerNumberCap),
			};
		},
	);
	const limitWarnings =
		isReviewFresh && amountValue > 0
			? selectedNumberLimits.flatMap((limit) => {
				if (limit.isLoading) {
					return [];
				}

				if (limit.isBlocked) {
					return [t("bets.toast.numberBlocked", { number: limit.number })];
				}

				if (amountValue > limit.effectiveMaxBet) {
					return [
						t("bets.toast.numberMaxBet", {
							amount: formatAmount(limit.effectiveMaxBet),
							number: limit.number,
						}),
					];
				}

				if (amountValue > limit.remainingStake) {
					return [
						t("bets.toast.numberRemaining", {
							amount: formatAmount(limit.remainingStake),
							number: limit.number,
						}),
					];
				}

				return [];
			})
			: [];
	const isCheckingNumberLimits = selectedNumberLimits.some(
		(limit) => limit.isLoading,
	);
	const rejectedNumbers = isReviewFresh
		? selectedNumberLimits
				.filter(
					(limit) =>
						limit.isBlocked ||
						amountValue > limit.effectiveMaxBet ||
						amountValue > limit.remainingStake,
				)
				.map((limit) => limit.number)
		: [];
	const rejectedNumberDetails: BetSlipRejectedNumber[] = isReviewFresh
		? selectedNumberLimits.flatMap((limit) => {
				if (limit.isBlocked) {
					return [
						{
							number: limit.number,
							reason: t("bets.review.reason.blocked"),
						},
					];
				}

				if (amountValue > limit.effectiveMaxBet) {
					return [
						{
							number: limit.number,
							reason: t("bets.review.reason.max", {
								amount: formatAmount(limit.effectiveMaxBet),
							}),
						},
					];
				}

				if (amountValue > limit.remainingStake) {
					return [
						{
							number: limit.number,
							reason: t("bets.review.reason.remaining", {
								amount: formatAmount(limit.remainingStake),
							}),
						},
					];
				}

				return [];
			})
		: [];
	const reviewStatus: BetSlipReviewStatus =
		selectedNumbers.length === 0
			? "empty"
			: reviewNumberLimits.isPending
				? "checking"
				: reviewFailedForCurrentSlip
					? "error"
				: !isReviewFresh
					? "stale"
					: limitWarnings.length > 0
						? "invalid"
						: "valid";
	const reviewMessage =
		reviewStatus === "error"
			? t("bets.review.failedMessage")
			: reviewStatus === "valid"
				? t("bets.review.validMessage", { count: selectedNumbers.length })
				: reviewStatus === "invalid"
					? t("bets.review.invalidMessage", { count: rejectedNumbers.length })
					: reviewStatus === "checking"
						? t("bets.review.checkingMessage")
						: selectedNumbers.length > 0
							? t("bets.review.requiredMessage")
							: t("bets.review.emptyMessage");

	useEffect(() => {
		if (drawsQuery.isLoading) {
			return;
		}

		const selectedOpenDraw = selectedDrawId ? drawsById.get(selectedDrawId) : undefined;
		if (selectedOpenDraw) {
			if (selectedOpenDraw.gameType === selectedGameType) {
				return;
			}

			if (visibleOpenDraws[0]) {
				setSelectedDrawId(visibleOpenDraws[0].id);
				return;
			}

			setSelectedDrawId("");
			return;
		}

		if (visibleOpenDraws[0]) {
			setSelectedDrawId(visibleOpenDraws[0].id);
			return;
		}

		if (openDraws.length === 0) {
			setSelectedDrawId("");
			return;
		}

		// Keep the selected game type if there are no open draws for it.
		// The user should still be able to switch tabs and see the empty state.
		setSelectedDrawId("");
	}, [drawsQuery.isLoading, openDraws, selectedDrawId, selectedGameType, visibleOpenDraws, drawsById]);

	useEffect(() => {
		selectedNumbersRef.current = selectedNumbers;
	}, [selectedNumbers]);

	useEffect(() => {
		setSelectedNumbers((current) => {
			const nextNumbers = current.filter(
				(number) => number.length === selectedNumberLength,
			);
			selectedNumbersRef.current = nextNumbers;
			return nextNumbers;
		});
	}, [selectedNumberLength]);

	const reviewSlip = () => {
		setFeedback(null);

		if (!selectedDrawId || selectedNumbers.length === 0) {
			const message = t("bets.toast.slipIncompleteFeedback");
			setFeedback(message);
			showToast({
				message,
				title: t("bets.toast.slipIncomplete"),
				tone: "info",
			});
			return;
		}

		if (slipWarning) {
			setFeedback(slipWarning);
			showToast({
				message: slipWarning,
				title: t("bets.review.cannotReview"),
				tone: "error",
			});
			return;
		}

		reviewNumberLimits.mutate({
			amount: amountValue,
			drawId: selectedDrawId,
			numbers: selectedNumberLimitKey,
		});
	};

	const removeRejectedNumbers = () => {
		if (rejectedNumbers.length === 0) {
			return;
		}

		const rejected = new Set(rejectedNumbers);
		setSelectedNumbers((current) => {
			const nextNumbers = current.filter((number) => !rejected.has(number));
			selectedNumbersRef.current = nextNumbers;
			return nextNumbers;
		});
		setReviewSnapshot(null);
		setFeedback(t("bets.review.rejectedRemoved", { count: rejectedNumbers.length }));
	};

	const placeManyBets = useMutation({
		mutationFn: async (input: {
			amount: number;
			drawId: string;
			idempotencyKey?: string;
			numbers: string[];
		}) => operationsApi.placeBets(input),
		onSuccess: async (result, input) => {
			betIdempotencyRef.current = null;
			await Promise.all([
				queryClient.invalidateQueries({ queryKey: queryKeys.me() }),
				queryClient.invalidateQueries({ queryKey: queryKeys.bets() }),
				queryClient.invalidateQueries({ queryKey: queryKeys.ledger() }),
				queryClient.invalidateQueries({ queryKey: ["number-limit"] }),
				queryClient.invalidateQueries({ queryKey: ["number-limits"] }),
			]);
			const placedNumbers = new Set(result.entries.map((entry) => entry.bet.number));
			const draw = drawsById.get(input.drawId);
			const receiptNumbers = result.entries.map((entry) => entry.bet.number);
			setLastReceipt({
				balance: result.wallet.balance,
				drawGameType: draw?.gameType ?? selectedGameType,
				drawName: draw?.name ?? t("bets.pending.drawUnavailable"),
				id: result.entries[0]?.bet.id ?? `${input.drawId}-${Date.now()}`,
				numbers: receiptNumbers,
				ticketCount: receiptNumbers.length,
				totalStake: input.amount * receiptNumbers.length,
			});
			setIsConfirmationOpen(false);
			setSelectedNumbers((current) => {
				const nextNumbers = current.filter((number) => !placedNumbers.has(number));
				selectedNumbersRef.current = nextNumbers;
				return nextNumbers;
			});

			const count = result.entries.length;
			setFeedback(t("bets.toast.placedSuccessfully", { count }));
			showToast({
				message: t("bets.toast.placedMessage", {
					amount: formatAmount(totalStake),
					count,
				}),
				title: t("bets.toast.betsPlaced"),
				tone: "success",
			});
		},
		onError: (error) => {
			showToast({
				message: getErrorMessage(error),
				title: t("bets.toast.betsCouldNotBePlaced"),
				tone: "error",
			});
		},
		onSettled: () => {
			betSubmitLockRef.current = false;
		},
	});
	const submitDisabled =
		placeManyBets.isPending ||
		!selectedDrawId ||
		selectedNumbers.length === 0 ||
		hasTooManyNumbers ||
		amountValue < minBet ||
		hasInsufficientBalance ||
		isCheckingNumberLimits ||
		reviewStatus !== "valid" ||
		limitWarnings.length > 0;

	const toggleNumber = (value: string) => {
		setSelectedNumbers((current) => {
			if (current.includes(value)) {
				const nextNumbers = current.filter((item) => item !== value);
				selectedNumbersRef.current = nextNumbers;
				return nextNumbers;
			}

			if (current.length >= MAX_BET_NUMBERS_PER_BATCH) {
				showToast({
					message: t("bets.toast.tooManyNumbersMessage", {
						count: MAX_BET_NUMBERS_PER_BATCH,
					}),
					title: t("bets.toast.tooManyNumbers"),
					tone: "error",
				});
				return current;
			}

			const nextNumbers = [...current, value];
			selectedNumbersRef.current = nextNumbers;
			return nextNumbers;
		});
	};
	const addNumbers = (numbers: string[]) => {
		const normalizedNumbers = [
			...new Set(numbers.filter((number) => number.length === selectedNumberLength)),
		].sort();

		if (normalizedNumbers.length === 0) {
			return 0;
		}

		const currentNumbers = selectedNumbersRef.current;
		const existingNumbers = new Set(currentNumbers);
		const addedNumbers = normalizedNumbers.filter(
			(number) => !existingNumbers.has(number),
		);
		const availableSlots = Math.max(0, MAX_BET_NUMBERS_PER_BATCH - currentNumbers.length);
		const acceptedNumbers = addedNumbers.slice(0, availableSlots);
		const hitLimit = acceptedNumbers.length < addedNumbers.length;

		if (acceptedNumbers.length === 0 && addedNumbers.length > 0) {
			showToast({
				message: t("bets.toast.tooManyNumbersMessage", {
					count: MAX_BET_NUMBERS_PER_BATCH,
				}),
				title: t("bets.toast.tooManyNumbers"),
				tone: "error",
			});
			return 0;
		}

		if (acceptedNumbers.length > 0) {
			const nextNumbers = [...currentNumbers, ...acceptedNumbers];
			selectedNumbersRef.current = nextNumbers;
			setSelectedNumbers(nextNumbers);
		}

		const message = t("bets.patternEntry.addedMessage", {
			count: acceptedNumbers.length,
		});
		setFeedback(message);
		showToast({
			message,
			title: t("bets.patternEntry.added"),
			tone: acceptedNumbers.length > 0 ? "success" : "info",
		});
		if (hitLimit) {
			showToast({
				message: t("bets.toast.tooManyNumbersMessage", {
					count: MAX_BET_NUMBERS_PER_BATCH,
				}),
				title: t("bets.toast.tooManyNumbers"),
				tone: "info",
			});
		}

		return acceptedNumbers.length;
	};
	const clearNumbers = () => {
		selectedNumbersRef.current = [];
		setSelectedNumbers([]);
	};

	const validateSlipForPlacement = () => {
		if (betSubmitLockRef.current || placeManyBets.isPending) return false;
		setFeedback(null);

		if (!selectedDrawId || selectedNumbers.length === 0) {
			setFeedback(t("bets.toast.slipIncompleteFeedback"));
			showToast({
				message: t("bets.toast.slipIncompleteMessage"),
				title: t("bets.toast.slipIncomplete"),
				tone: "info",
			});
			return false;
		}

		if (hasInsufficientBalance) {
			const message =
				slipWarning ?? t("bets.toast.insufficientSlipBalance");
			setFeedback(message);
			showToast({
				message,
				title: t("bets.toast.insufficientBalance"),
				tone: "error",
			});
			return false;
		}

		if (hasTooManyNumbers) {
			const message = t("bets.toast.tooManyNumbersMessage", {
				count: MAX_BET_NUMBERS_PER_BATCH,
			});
			setFeedback(message);
			showToast({
				message,
				title: t("bets.toast.tooManyNumbers"),
				tone: "error",
			});
			return false;
		}

		if (amountValue < minBet) {
			const message = t("bets.toast.minimumBetMessage", {
				amount: formatAmount(minBet),
			});
			setFeedback(message);
			showToast({
				message,
				title: t("bets.toast.minimumBet"),
				tone: "error",
			});
			return false;
		}

		if (limitWarnings.length > 0) {
			const message = limitWarnings[0];
			setFeedback(message);
			showToast({ message, title: t("bets.toast.limitExceeded"), tone: "error" });
			return false;
		}

		if (reviewStatus !== "valid") {
			const message = t("bets.review.requiredBeforeSubmit");
			setFeedback(message);
			showToast({ message, title: t("bets.review.requiredTitle"), tone: "info" });
			return false;
		}
		return true;
	};
	const submit = (event: FormEvent<HTMLFormElement>) => {
		event.preventDefault();
		if (validateSlipForPlacement()) setIsConfirmationOpen(true);
	};
	const confirmPlacement = () => {
		if (!validateSlipForPlacement()) {
			setIsConfirmationOpen(false);
			return;
		}

		const request = {
			amount: Number(amount),
			drawId: selectedDrawId,
			numbers: selectedNumbers,
		};
		const signature = JSON.stringify(request);
		if (betIdempotencyRef.current?.signature !== signature) {
			betIdempotencyRef.current = {
				key: createClientIdempotencyKey(),
				signature,
			};
		}
		betSubmitLockRef.current = true;
		placeManyBets.mutate({
			...request,
			idempotencyKey: betIdempotencyRef.current.key,
		});
	};

	const refreshBetSlipData = () =>
		Promise.all([
			queryClient.invalidateQueries({ queryKey: queryKeys.draws() }),
			queryClient.invalidateQueries({ queryKey: queryKeys.bets() }),
			queryClient.invalidateQueries({ queryKey: queryKeys.me() }),
		]);

	return {
		amount,
		amountValue,
		addNumbers,
		clearNumbers,
		drawsById,
		drawGameCounts,
		dismissReceipt: () => {
			setLastReceipt(null);
			setFeedback(null);
		},
		feedback,
		isConfirmationOpen,
		closeConfirmation: () => setIsConfirmationOpen(false),
		confirmPlacement,
		isDrawsLoading: drawsQuery.isPending,
		isDrawsError: drawsQuery.isError,
		isDrawsRefreshing: drawsQuery.isFetching,
		limitWarnings,
		limits,
		lastReceipt,
		openDraws,
		pendingBets,
		placeManyBets,
		player,
		recentNumbers,
		refreshBetSlipData,
		rejectedNumberDetails,
		rejectedNumbers,
		removeNumber,
		removeRejectedNumbers,
		reviewError: reviewNumberLimits.error,
		reviewMessage,
		reviewSlip,
		reviewStatus,
		selectedDraw,
		selectedDrawId,
		selectedGameType,
		selectedNumberLimits,
		selectedNumbers,
		setAmount: (value: string) => setAmount(normalizeStakeInput(value)),
		setSelectedGameType,
		setSelectedDrawId,
		slipWarning,
		submit,
		submitDisabled,
		toggleNumber,
		totalStake,
		visibleOpenDraws,
	};
};
