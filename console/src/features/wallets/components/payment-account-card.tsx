import { Button } from "@/components/ui/button";
import type { PaymentAccount, WalletPaymentMethod } from "@/entities/operations/types";
import { isMyanmarPhone } from "shared";
import { paymentMethodLabel } from "../utils/wallet-formatters";
import { useAdminI18n } from "@/app/admin-i18n";

export function PaymentAccountCard({
	account,
	canManage,
	isSaving,
	onRemove,
	onUpdate,
}: {
	account: PaymentAccount;
	canManage: boolean;
	isSaving: boolean;
	onRemove: (accountId: string) => void;
	onUpdate: (accountId: string, patch: Partial<PaymentAccount>) => void;
}) {
	const { t } = useAdminI18n();
	return (
		<div className="rounded-md border p-4">
			<div className="flex items-center justify-between gap-3">
				<div className="font-medium">
					{account.label || paymentMethodLabel(account.method)}
				</div>
				<label className="flex items-center gap-2 text-sm">
					<span className="text-muted-foreground">{t("Enabled")}</span>
					<input
						checked={account.enabled}
						disabled={
							!canManage ||
							isSaving ||
							(!account.enabled &&
								(!account.accountName.trim() || !isMyanmarPhone(account.phone)))
						}
						onChange={(event) =>
							onUpdate(account.id, { enabled: event.target.checked })
						}
						type="checkbox"
					/>
				</label>
			</div>
			{!account.enabled && (!account.accountName.trim() || !isMyanmarPhone(account.phone)) ? (
				<p className="mt-3 text-xs text-muted-foreground">
					{t("Add the real merchant account name and a valid Myanmar phone before enabling this method.")}
				</p>
			) : null}
			<div className="mt-4 grid gap-3 md:grid-cols-2">
				<label className="space-y-2">
					<span className="text-sm font-medium">{t("Method")}</span>
					<select
						className="h-10 w-full rounded-md border bg-background px-3 text-sm outline-none focus:border-ring focus:ring-2 focus:ring-ring/20"
						disabled={!canManage || isSaving}
						onChange={(event) =>
							onUpdate(account.id, {
								method: event.target.value as Exclude<
									WalletPaymentMethod,
									"cash"
								>,
							})
						}
						value={account.method}
					>
						<option value="kpay">KPay</option>
						<option value="wavepay">WavePay</option>
					</select>
				</label>
				<label className="space-y-2">
					<span className="text-sm font-medium">{t("Display label")}</span>
					<input
						className="h-10 w-full rounded-md border bg-background px-3 text-sm outline-none focus:border-ring focus:ring-2 focus:ring-ring/20"
						disabled={!canManage || isSaving}
						maxLength={80}
						onChange={(event) =>
							onUpdate(account.id, { label: event.target.value })
						}
						value={account.label}
					/>
				</label>
				<label className="space-y-2">
					<span className="text-sm font-medium">{t("Account name")}</span>
					<input
						className="h-10 w-full rounded-md border bg-background px-3 text-sm outline-none focus:border-ring focus:ring-2 focus:ring-ring/20"
						disabled={!canManage || isSaving}
						maxLength={100}
						onChange={(event) =>
							onUpdate(account.id, {
								accountName: event.target.value,
							})
						}
						value={account.accountName}
					/>
				</label>
				<label className="space-y-2">
					<span className="text-sm font-medium">{t("Phone")}</span>
					<input
						className="h-10 w-full rounded-md border bg-background px-3 text-sm outline-none focus:border-ring focus:ring-2 focus:ring-ring/20"
						disabled={!canManage || isSaving}
						maxLength={30}
						inputMode="tel"
						onChange={(event) =>
							onUpdate(account.id, { phone: event.target.value })
						}
						value={account.phone}
					/>
				</label>
				<label className="space-y-2 md:col-span-2">
					<span className="text-sm font-medium">{t("Instructions")}</span>
					<input
						className="h-10 w-full rounded-md border bg-background px-3 text-sm outline-none focus:border-ring focus:ring-2 focus:ring-ring/20"
						disabled={!canManage || isSaving}
						maxLength={500}
						onChange={(event) =>
							onUpdate(account.id, {
								instructions: event.target.value,
							})
						}
						value={account.instructions}
					/>
				</label>
			</div>
			<div className="mt-3 flex justify-end">
				<Button
					disabled={!canManage || isSaving}
					onClick={() => onRemove(account.id)}
					size="sm"
					type="button"
					variant="outline"
				>
					{t("Remove")}
				</Button>
			</div>
		</div>
	);
}
