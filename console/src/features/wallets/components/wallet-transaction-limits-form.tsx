import { Loader2, Save } from "lucide-react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { ChangeEvent, FormEvent } from "react";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/toast-context";
import { operationsApi } from "@/entities/operations/api";
import type { WalletTransactionLimits } from "@/entities/operations/types";
import { queryKeys } from "@/shared/api/query-keys";
import { formatAmount, getErrorMessage } from "../utils/wallet-formatters";
import { useAdminI18n } from "@/app/admin-i18n";

const fields: Array<{
	key: keyof WalletTransactionLimits;
	label: string;
}> = [
	{ key: "betCancelFeePercent", label: "Bet cancellation fee (%)" },
	{ key: "depositMin", label: "Minimum deposit per request" },
	{ key: "depositMax", label: "Maximum deposit per request" },
	{ key: "depositDailyMax", label: "Maximum deposits per day" },
	{ key: "withdrawalMin", label: "Minimum withdrawal per request" },
	{ key: "withdrawalMax", label: "Maximum withdrawal per request" },
	{ key: "withdrawalDailyMax", label: "Maximum withdrawals per day" },
];

export function WalletTransactionLimitsForm({
	canManage,
	initialValue,
}: {
	canManage: boolean;
	initialValue: WalletTransactionLimits;
}) {
	const { t } = useAdminI18n();
	const queryClient = useQueryClient();
	const { showToast } = useToast();
	const [form, setForm] = useState(initialValue);
	useEffect(() => setForm(initialValue), [initialValue]);
	const mutation = useMutation({
		mutationFn: operationsApi.updateWalletTransactionLimits,
		onSuccess: async (value) => {
			await queryClient.invalidateQueries({
				queryKey: queryKeys.walletTransactionLimits(),
			});
			showToast({
					message: t("Deposit up to {{depositMax}} per request; withdrawal up to {{withdrawalMax}}.", { depositMax: formatAmount(value.depositMax), withdrawalMax: formatAmount(value.withdrawalMax) }),
				title: "Wallet limits saved",
				tone: "success",
			});
		},
		onError: (error) => {
			showToast({
				message: getErrorMessage(error),
				title: "Wallet limits failed",
				tone: "error",
			});
		},
	});
	const onChange = (key: keyof WalletTransactionLimits) =>
		(event: ChangeEvent<HTMLInputElement>) => {
			const value = Number(event.target.value);
			const isValidValue = Number.isSafeInteger(value) && (
				key === "betCancelFeePercent" ? value >= 0 : value > 0
			);
			setForm((current) => ({
				...current,
				[key]: isValidValue ? value : key === "betCancelFeePercent" ? 0 : 1,
			}));
		};
	const submit = (event: FormEvent<HTMLFormElement>) => {
		event.preventDefault();
		mutation.mutate(form);
	};
	const invalid =
		form.betCancelFeePercent < 0 ||
		form.betCancelFeePercent > 99 ||
		form.depositMax < form.depositMin ||
		form.depositDailyMax < form.depositMax ||
		form.withdrawalMax < form.withdrawalMin ||
		form.withdrawalDailyMax < form.withdrawalMax;
	const hasChanges = JSON.stringify(form) !== JSON.stringify(initialValue);

	return (
		<form className="ops-card overflow-hidden" onSubmit={submit}>
			<div className="flex flex-col gap-3 border-b border-white/10 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
				<div>
					<div className="ops-eyebrow">{t("MMK · per player")}</div>
					<h2 className="ops-title mt-1 font-semibold">{t("Wallet transaction limits")}</h2>
					<p className="mt-1 max-w-2xl text-sm text-muted-foreground">
						{t("These limits apply to cash, KPay, and WavePay requests. Provider and merchant account limits may be lower.")}
					</p>
				</div>
				<Button disabled={!canManage || mutation.isPending || invalid || !hasChanges} type="submit">
					{mutation.isPending ? <Loader2 className="size-4 animate-spin" /> : <Save className="size-4" />}
					{t("Save limits")}
				</Button>
			</div>
			<div className="grid gap-3 p-5 sm:grid-cols-2 xl:grid-cols-3">
				{fields.map((field) => (
					<label className="space-y-2" key={field.key}>
						<span className="text-sm font-medium">{t(field.label)}</span>
						<div className="relative">
							<input
								className="ops-input pr-14 tabular-nums"
								disabled={!canManage || mutation.isPending}
								max={field.key === "betCancelFeePercent" ? 99 : undefined}
								min={field.key === "betCancelFeePercent" ? 0 : 1}
								onChange={onChange(field.key)}
								required
								type="number"
								value={form[field.key]}
							/>
							<span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-xs text-muted-foreground">{field.key === "betCancelFeePercent" ? "%" : "MMK"}</span>
							{field.key === "betCancelFeePercent" ? (
								<span className="mt-2 block text-xs leading-5 text-muted-foreground">
									{t("Cancellation fee applies before draw close. Players see the fee and refund before confirming.")}
								</span>
							) : null}
						</div>
					</label>
				))}
			</div>
			{invalid ? (
				<div className="border-t border-amber-300/20 bg-amber-300/8 px-5 py-3 text-sm text-amber-100">
					{t("Daily limits must be at least the per-request limit, and each maximum must be at least its minimum.")}
				</div>
			) : null}
			{!canManage ? (
				<div className="border-t border-white/10 px-5 py-3 text-sm text-muted-foreground">
					{t("Admin role required to change wallet limits.")}
				</div>
			) : null}
		</form>
	);
}
