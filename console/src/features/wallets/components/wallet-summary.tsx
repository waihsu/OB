import { WalletCards, type LucideIcon } from "lucide-react";
import { useAdminI18n } from "@/app/admin-i18n";

export function WalletMetricCard({
	detail,
	icon: Icon,
	label,
	tone = "neutral",
	value,
}: {
	detail?: string;
	icon: LucideIcon;
	label: string;
	tone?: "danger" | "neutral" | "success" | "warning";
	value: string;
}) {
	const toneClass = {
		danger: "border-rose-300/25 bg-rose-300/8 text-rose-100",
		neutral: "border-border bg-card text-foreground",
		success: "border-emerald-300/25 bg-emerald-300/8 text-emerald-100",
		warning: "border-amber-300/25 bg-amber-300/10 text-amber-100",
	}[tone];
	const iconClass = {
		danger: "border-rose-300/25 bg-rose-300/12 text-rose-200",
		neutral: "border-border bg-secondary text-muted-foreground",
		success: "border-emerald-300/25 bg-emerald-300/12 text-emerald-200",
		warning: "border-amber-300/25 bg-amber-300/14 text-amber-200",
	}[tone];

	return (
		<div
			className={`rounded-sm border px-3 py-2.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.06)] ${toneClass}`}
		>
			<div className="flex items-start justify-between gap-3">
				<div className="min-w-0 space-y-1">
					<div className="truncate text-xs text-muted-foreground">{label}</div>
					<div className="ops-value font-semibold">{value}</div>
					{detail ? (
						<div className="truncate text-[10px] text-muted-foreground">
							{detail}
						</div>
					) : null}
				</div>
				<div
					className={`flex size-8 shrink-0 items-center justify-center rounded-sm border ${iconClass}`}
				>
					<Icon className="size-4" />
				</div>
			</div>
		</div>
	);
}

export function WalletQueueNotice({
	pendingDeposits,
	pendingWithdrawals,
}: {
	pendingDeposits: number;
	pendingWithdrawals: number;
}) {
	const { t } = useAdminI18n();
	const pendingQueue = pendingDeposits + pendingWithdrawals;

	return (
		<div
			className={`mx-3 my-3 flex items-start gap-3 rounded-lg border px-4 py-3 ${
				pendingQueue > 0
					? "border-amber-300/25 bg-amber-300/10"
					: "border-border bg-secondary/35"
			}`}
		>
			<WalletCards aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
			<div className="min-w-0">
				<div className="text-sm font-semibold">
					{pendingQueue > 0
						? t("Payment matching required")
						: t("Wallet queue clear")}
				</div>
				<div className="mt-1 text-sm text-muted-foreground">
					{pendingQueue > 0
						? t("Review proof, sender name, phone, amount, and transaction last 6 before approval.")
						: t("Payment requests are clear. Monitor ledger movements and payment account status.")}
				</div>
			</div>
		</div>
	);
}
