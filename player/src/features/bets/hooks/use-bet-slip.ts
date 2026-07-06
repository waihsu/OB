import {
	useMutation,
	useQueries,
	useQuery,
	useQueryClient,
} from "@tanstack/react-query";
import type { FormEvent } from "react";
import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { MAX_BET_NUMBERS_PER_BATCH } from "shared";
import { useToast } from "@/components/toast-context";
import { operationsApi } from "@/entities/operations/api";
import type {
	DrawGameType,
	PlayerProfile,
} from "@/entities/operations/types";
import { queryKeys } from "@/shared/api/query-keys";
import type { SelectedNumberLimitInfo } from "../types";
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

export const useBetSlip = (initialSelection?: InitialBetSelection) => {
	const { t } = useTranslation();
	const queryClient = useQueryClient();
	const { showToast } = useToast();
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
				queryFn: operationsApi.getBetLimit,
				queryKey: queryKeys.betLimit(),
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
	const initialGameType = initialSelection?.gameType ?? "two_d";
	const [selectedGameType, setSelectedGameType] =
		useState<DrawGameType>(initialGameType);
	const visibleOpenDraws = useMemo(
		() => openDraws.filter((draw) => draw.gameType === selectedGameType),
		[openDraws, selectedGameType],
	);
	const [selectedDrawId, setSelectedDrawId] = useState(initialSelection?.drawId ?? "");
	const [amount, setAmount] = useState(
		initialSelection?.amount ? String(initialSelection.amount) : "100",
	);
	const [selectedNumbers, setSelectedNumbers] = useState<string[]>(() => {
		const initialNumber = normalizeInitialNumber(initialSelection?.number, initialGameType);

		return initialNumber ? [initialNumber] : [];
	});
	const [feedback, setFeedback] = useState<string | null>(null);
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
	const removeNumber = (value: string) =>
		setSelectedNumbers((current) => current.filter((item) => item !== value));
	const selectedNumberLimitKey = useMemo(
		() => [...new Set(selectedNumbers)].sort(),
		[selectedNumbers],
	);
	const numberLimitsQuery = useQuery({
		enabled: Boolean(selectedDrawId && selectedNumberLimitKey.length > 0),
		queryFn: () =>
			operationsApi.getNumberLimits({
				drawId: selectedDrawId,
				numbers: selectedNumberLimitKey,
			}),
		queryKey: queryKeys.numberLimits(selectedNumberLimitKey, selectedDrawId),
		staleTime: 15_000,
	});
	const numberLimitsByNumber = useMemo(
		() =>
			new Map((numberLimitsQuery.data ?? []).map((limit) => [limit.number, limit])),
		[numberLimitsQuery.data],
	);
	const selectedNumberLimits: SelectedNumberLimitInfo[] = selectedNumbers.map(
		(number) => {
			const data = numberLimitsByNumber.get(number);
			const effectiveMaxBet =
				data?.effectiveMaxBet ?? data?.maxBet ?? limits?.maxBet ?? 0;
			const effectivePerNumberCap =
				data?.effectivePerNumberCap ??
				data?.perNumberCap ??
				limits?.perNumberCap ??
				0;

			return {
				effectiveMaxBet,
				effectivePerNumberCap,
				isBlocked: Boolean(data?.isBlocked),
				isCustom: Boolean(data?.isBlocked || data?.maxBet || data?.perNumberCap),
				isLoading: Boolean(
					!limits ||
						(selectedDrawId &&
							(numberLimitsQuery.isLoading ||
								numberLimitsQuery.isFetching ||
								!data)),
				),
				number,
				pendingStake: data?.pendingStake ?? 0,
				remainingStake:
					data?.remainingStake ?? Math.max(0, effectivePerNumberCap),
			};
		},
	);
	const limitWarnings =
		amountValue > 0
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
		setSelectedNumbers((current) =>
			current.filter((number) => number.length === selectedNumberLength),
		);
	}, [selectedNumberLength]);

	const placeManyBets = useMutation({
		mutationFn: async (input: {
			amount: number;
			drawId: string;
			idempotencyKey?: string;
			numbers: string[];
		}) => operationsApi.placeBets(input),
		onSuccess: async (result) => {
			await Promise.all([
				queryClient.invalidateQueries({ queryKey: queryKeys.me() }),
				queryClient.invalidateQueries({ queryKey: queryKeys.bets() }),
				queryClient.invalidateQueries({ queryKey: queryKeys.ledger() }),
				queryClient.invalidateQueries({ queryKey: ["number-limit"] }),
				queryClient.invalidateQueries({ queryKey: ["number-limits"] }),
			]);
			const placedNumbers = new Set(result.entries.map((entry) => entry.bet.number));
			setSelectedNumbers((current) =>
				current.filter((number) => !placedNumbers.has(number)),
			);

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
	});
	const submitDisabled =
		placeManyBets.isPending ||
		!selectedDrawId ||
		selectedNumbers.length === 0 ||
		hasTooManyNumbers ||
		amountValue < minBet ||
		hasInsufficientBalance ||
		isCheckingNumberLimits ||
		limitWarnings.length > 0;

	const toggleNumber = (value: string) => {
		setSelectedNumbers((current) => {
			if (current.includes(value)) {
				return current.filter((item) => item !== value);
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

			return [...current, value];
		});
	};
	const addNumbers = (numbers: string[]) => {
		const normalizedNumbers = [
			...new Set(numbers.filter((number) => number.length === selectedNumberLength)),
		].sort();
		const existingNumbers = new Set(selectedNumbers);
		const addedNumbers = normalizedNumbers.filter((number) => !existingNumbers.has(number));
		const availableSlots = Math.max(0, MAX_BET_NUMBERS_PER_BATCH - selectedNumbers.length);
		const acceptedNumbers = addedNumbers.slice(0, availableSlots);

		if (normalizedNumbers.length === 0) {
			return 0;
		}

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

		setSelectedNumbers((current) => [...current, ...acceptedNumbers]);

		const message = t("bets.patternEntry.addedMessage", {
			count: acceptedNumbers.length,
		});
		setFeedback(message);
		showToast({
			message,
			title: t("bets.patternEntry.added"),
			tone: acceptedNumbers.length > 0 ? "success" : "info",
		});

		return acceptedNumbers.length;
	};
	const clearNumbers = () => setSelectedNumbers([]);

	const submit = (event: FormEvent<HTMLFormElement>) => {
		event.preventDefault();
		setFeedback(null);

		if (!selectedDrawId || selectedNumbers.length === 0) {
			setFeedback(t("bets.toast.slipIncompleteFeedback"));
			showToast({
				message: t("bets.toast.slipIncompleteMessage"),
				title: t("bets.toast.slipIncomplete"),
				tone: "info",
			});
			return;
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
			return;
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
			return;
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
			return;
		}

		if (limitWarnings.length > 0) {
			const message = limitWarnings[0];
			setFeedback(message);
			showToast({ message, title: t("bets.toast.limitExceeded"), tone: "error" });
			return;
		}

		placeManyBets.mutate({
			amount: Number(amount),
			drawId: selectedDrawId,
			idempotencyKey: createClientIdempotencyKey(),
			numbers: selectedNumbers,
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
		feedback,
		limitWarnings,
		limits,
		openDraws,
		pendingBets,
		placeManyBets,
		player,
		recentNumbers,
		refreshBetSlipData,
		removeNumber,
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
