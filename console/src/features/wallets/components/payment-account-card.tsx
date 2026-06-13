import { Button } from "@/components/ui/button";
import type { PaymentAccount, WalletPaymentMethod } from "@/entities/operations/types";
import { paymentMethodLabel } from "../utils/wallet-formatters";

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
	return (
		<div className="rounded-md border p-4">
			<div className="flex items-center justify-between gap-3">
				<div className="font-medium">
					{account.label || paymentMethodLabel(account.method)}
				</div>
				<label className="flex items-center gap-2 text-sm">
					<span className="text-muted-foreground">Enabled</span>
					<input
						checked={account.enabled}
						disabled={!canManage || isSaving}
						onChange={(event) =>
							onUpdate(account.id, { enabled: event.target.checked })
						}
						type="checkbox"
					/>
				</label>
			</div>
			<div className="mt-4 grid gap-3 md:grid-cols-2">
				<label className="space-y-2">
					<span className="text-sm font-medium">Method</span>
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
					<span className="text-sm font-medium">Display label</span>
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
					<span className="text-sm font-medium">Account name</span>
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
					<span className="text-sm font-medium">Phone</span>
					<input
						className="h-10 w-full rounded-md border bg-background px-3 text-sm outline-none focus:border-ring focus:ring-2 focus:ring-ring/20"
						disabled={!canManage || isSaving}
						maxLength={30}
						onChange={(event) =>
							onUpdate(account.id, { phone: event.target.value })
						}
						value={account.phone}
					/>
				</label>
				<label className="space-y-2 md:col-span-2">
					<span className="text-sm font-medium">Instructions</span>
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
					Remove
				</Button>
			</div>
		</div>
	);
}
