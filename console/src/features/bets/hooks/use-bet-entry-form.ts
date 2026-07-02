import { useMutation, useQueryClient } from "@tanstack/react-query";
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
	const selectedDrawId = drawId || openDraws[0]?.id || "";
	const selectedDraw = openDraws.find((draw) => draw.id === selectedDrawId);
	const numberLength = selectedDraw?.gameType === "three_d" ? 3 : 2;
	const canSubmit =
		canOperate &&
		!placeBet.isPending &&
		Boolean(selectedDrawId) &&
		Boolean(userId.trim()) &&
		number.length === numberLength &&
		Number(amount) > 0;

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
		placeBet.mutate({
			amount: Number(amount),
			drawId: selectedDrawId,
			idempotencyKey: createClientIdempotencyKey(),
			number,
			odds: odds ? Number(odds) : undefined,
			userId,
		});
	};

	return {
		amount,
		canSubmit,
		drawId,
		feedback,
		number,
		odds,
		placeBet,
		selectedDraw,
		selectedDrawId,
		setAmount,
		setDrawId,
		setNumber,
		setOdds,
		setUserId,
		submit,
		userId,
	};
}
