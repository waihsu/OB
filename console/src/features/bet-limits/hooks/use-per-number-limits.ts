import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { FormEvent } from "react";
import { useState } from "react";
import { useToast } from "@/components/toast-context";
import { operationsApi } from "@/entities/operations/api";
import type {
	BetNumberLimitBatchInput,
	BetNumberLimitConfig,
	DrawGameType,
} from "@/entities/operations/types";
import { queryKeys } from "@/shared/api/query-keys";
import { getErrorMessage } from "../utils/limit-formatters";
import { parseLimitNumbers } from "../utils/limit-number-parser";

export function usePerNumberLimits(canManage: boolean, gameType: DrawGameType) {
	const queryClient = useQueryClient();
	const { showToast } = useToast();
	const [numbersInput, setNumbersInput] = useState("");
	const [form, setForm] = useState<Omit<BetNumberLimitBatchInput, "numbers">>({
		isBlocked: false,
		maxBet: undefined,
		perNumberCap: undefined,
	});
	const numberLimits = useQuery({
		queryFn: operationsApi.listNumberLimits,
		queryKey: queryKeys.betNumberLimits(),
	});

	const saveLimits = useMutation({
		mutationFn: operationsApi.updateNumberLimitsBatch,
		onSuccess: async (limits) => {
			await queryClient.invalidateQueries({
				queryKey: queryKeys.betNumberLimits(),
			});
			showToast({
				title: "Number limits saved",
				message: `${limits.map((limit) => limit.number).join(", ")} updated.`,
				tone: "success",
			});
		},
		onError: (error) => {
			showToast({
				title: "Save failed",
				message: getErrorMessage(error),
				tone: "error",
			});
		},
	});

	const disableLimit = useMutation({
		mutationFn: operationsApi.deleteNumberLimit,
		onSuccess: async (limit) => {
			await queryClient.invalidateQueries({
				queryKey: queryKeys.betNumberLimits(),
			});
			showToast({
				title: "Number limit disabled",
				message: `${limit.number} now uses global limits.`,
				tone: "success",
			});
		},
		onError: (error) => {
			showToast({
				title: "Disable failed",
				message: getErrorMessage(error),
				tone: "error",
			});
		},
	});

	const numbers = parseLimitNumbers(numbersInput);
	const numberLength: 2 | 3 = gameType === "three_d" ? 3 : 2;
	const numberPattern = new RegExp(`^\\d{${numberLength}}$`);
	const invalidNumbers = numbers.filter((number) => !numberPattern.test(number));
	const canSubmit =
		canManage &&
		numbers.length > 0 &&
		invalidNumbers.length === 0 &&
		(Boolean(form.isBlocked) ||
			form.maxBet !== undefined ||
			form.perNumberCap !== undefined);

	const submit = (event: FormEvent<HTMLFormElement>) => {
		event.preventDefault();

		if (!canSubmit) {
			return;
		}

		saveLimits.mutate({
			numbers,
			isBlocked: form.isBlocked ?? false,
			maxBet: form.maxBet ?? null,
			perNumberCap: form.perNumberCap ?? null,
		});
	};

	const editLimit = (limit: BetNumberLimitConfig) => {
		setNumbersInput(limit.number);
		setForm({
			isBlocked: Boolean(limit.isBlocked),
			maxBet: limit.maxBet ?? undefined,
			perNumberCap: limit.perNumberCap ?? undefined,
		});
	};

	const clearForm = () => {
		setNumbersInput("");
		setForm({ isBlocked: false, maxBet: undefined, perNumberCap: undefined });
	};

	const disableNumberLimit = (number: string) => disableLimit.mutate(number);

	return {
		canSubmit,
		clearForm,
		disableLimit,
		disableNumberLimit,
		editLimit,
		form,
		invalidNumbers,
		numberLength,
		numberLimits,
		numbersInput,
		saveLimits,
		setForm,
		setNumbersInput,
		submit,
	};
}
