import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { FormEvent } from "react";
import { useEffect, useState } from "react";
import { useToast } from "@/components/toast-context";
import { operationsApi } from "@/entities/operations/api";
import type { Draw } from "@/entities/operations/types";
import { queryKeys } from "@/shared/api/query-keys";
import {
	createClientIdempotencyKey,
	formatAmount,
	getErrorMessage,
} from "../utils/bet-formatters";

const normalizePositiveIntegerInput = (value: string) =>
	value.replace(/\D/g, "").replace(/^0+(?=\d)/, "");

export function useBetEntryForm({
	canOperate,
	openDraws,
}: {
	canOperate: boolean;
	openDraws: Draw[];
}) {
	const queryClient = useQueryClient();
	const { showToast } = useToast();
	const [drawId, setDrawId] = useState(openDraws[0]?.id ?? "");
	const [userId, setUserId] = useState("");
	const [number, setNumber] = useState("");
	const [amount, setAmount] = useState("1000");
	const [odds, setOdds] = useState("");
	const [feedback, setFeedback] = useState<string | null>(null);
	const selectedDrawId = drawId || openDraws[0]?.id || "";
	const selectedDraw = openDraws.find((draw) => draw.id === selectedDrawId);
	const selectedGameType = selectedDraw?.gameType ?? "two_d";
	const betLimit = useQuery({
		queryFn: () => operationsApi.getBetLimit(selectedGameType),
		queryKey: queryKeys.betLimits(selectedGameType),
	});
	const placeBet = useMutation({
		mutationFn: operationsApi.placeBet,
		onSuccess: async (result) => {
			await queryClient.invalidateQueries({ queryKey: queryKeys.bets() });
			await queryClient.invalidateQueries({ queryKey: queryKeys.ledger() });
			await queryClient.invalidateQueries({ queryKey: queryKeys.users() });
			setNumber("");
			setAmount("1000");
			setFeedback(
				result.idempotent
					? "Bet was already placed. No duplicate debit was created."
					: "Bet placed successfully.",
			);
			showToast({
				message: result.idempotent
					? `#${number} was already processed.`
					: `#${number} for ${formatAmount(Number(amount))}`,
				title: result.idempotent ? "Bet already processed" : "Bet placed",
				tone: "success",
			});
		},
		onError: (error) => {
			showToast({
				message: getErrorMessage(error),
				title: "Bet could not be placed",
				tone: "error",
			});
		},
	});
	const numberLength = selectedDraw?.gameType === "three_d" ? 3 : 2;
	const amountValue = Number(amount || 0);
	const oddsValue = Number(odds || 0);
	const minBet = betLimit.data?.minBet ?? 1;
	const maxBet = betLimit.data?.maxBet ?? Number.MAX_SAFE_INTEGER;
	const amountValidationMessage =
		amountValue > 0 && amountValue < minBet
			? `Minimum stake is ${formatAmount(minBet)}.`
			: amountValue > maxBet
				? `Maximum stake is ${formatAmount(maxBet)}.`
				: null;
	const canSubmit =
		canOperate &&
		!placeBet.isPending &&
		!betLimit.isPending &&
		Boolean(selectedDrawId) &&
		Boolean(userId.trim()) &&
		number.length === numberLength &&
		amountValue >= minBet &&
		amountValue <= maxBet &&
		(!odds || oddsValue > 0);

	useEffect(() => {
		if (drawId && !openDraws.some((draw) => draw.id === drawId)) {
			setDrawId(openDraws[0]?.id ?? "");
		}
	}, [drawId, openDraws]);

	useEffect(() => {
		setNumber((current) => current.replace(/\D/g, "").slice(0, numberLength));
	}, [numberLength]);

	const submit = (event: FormEvent<HTMLFormElement>) => {
		event.preventDefault();
		setFeedback(null);
		if (amountValidationMessage) {
			setFeedback(amountValidationMessage);
			showToast({
				message: amountValidationMessage,
				title: "Invalid stake",
				tone: "error",
			});
			return;
		}

		placeBet.mutate({
			amount: amountValue,
			drawId: selectedDrawId,
			idempotencyKey: createClientIdempotencyKey(),
			number,
			odds: odds ? oddsValue : undefined,
			userId,
		});
	};

	return {
		amount,
		amountValidationMessage,
		canSubmit,
		drawId,
		feedback,
		number,
		odds,
		placeBet,
		selectedDraw,
		selectedDrawId,
		setAmount: (value: string) => setAmount(normalizePositiveIntegerInput(value)),
		setDrawId,
		setNumber,
		setOdds: (value: string) => setOdds(normalizePositiveIntegerInput(value)),
		setUserId,
		stakeLimits: betLimit.data,
		submit,
		userId,
	};
}
