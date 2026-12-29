import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { FormEvent } from "react";
import { useEffect, useState } from "react";
import { useToast } from "@/components/toast-context";
import { operationsApi } from "@/entities/operations/api";
import type {
	PaymentAccount,
	PaymentAccounts,
	WalletPaymentMethod,
} from "@/entities/operations/types";
import { queryKeys } from "@/shared/api/query-keys";
import { getErrorMessage } from "../utils/wallet-formatters";
import {
	createPaymentAccountDraft,
	emptyPaymentAccounts,
} from "../utils/payment-account-draft";

export function usePaymentAccountsForm(value?: PaymentAccounts) {
	const queryClient = useQueryClient();
	const { showToast } = useToast();
	const [form, setForm] = useState<PaymentAccounts>(emptyPaymentAccounts);
	const updateAccounts = useMutation({
		mutationFn: operationsApi.updatePaymentAccounts,
		onSuccess: async () => {
			await queryClient.invalidateQueries({
				queryKey: queryKeys.paymentAccounts(),
			});
			showToast({
				message: "Player deposit instructions were updated.",
				title: "Payment accounts saved",
				tone: "success",
			});
		},
		onError: (error) => {
			showToast({
				message: getErrorMessage(error),
				title: "Payment accounts failed",
				tone: "error",
			});
		},
	});

	useEffect(() => {
		if (value) {
			setForm(value);
		}
	}, [value]);

	const addAccount = (method: Exclude<WalletPaymentMethod, "cash">) => {
		setForm((current) => ({
			accounts: [...current.accounts, createPaymentAccountDraft(method)],
		}));
	};

	const removeAccount = (accountId: string) => {
		setForm((current) => ({
			accounts: current.accounts.filter((account) => account.id !== accountId),
		}));
	};

	const updateAccount = (accountId: string, patch: Partial<PaymentAccount>) => {
		setForm((current) => ({
			accounts: current.accounts.map((account) =>
				account.id === accountId ? { ...account, ...patch } : account,
			),
		}));
	};

	const submit = (event: FormEvent<HTMLFormElement>) => {
		event.preventDefault();
		updateAccounts.mutate(form);
	};

	return {
		addAccount,
		hasChanges: JSON.stringify(form) !== JSON.stringify(value ?? emptyPaymentAccounts),
		form,
		removeAccount,
		submit,
		updateAccount,
		updateAccounts,
	};
}
