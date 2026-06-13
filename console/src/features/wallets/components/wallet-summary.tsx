import { WalletCards, type LucideIcon } from "lucide-react";
import { formatAmount } from "../utils/wallet-formatters";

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
		neutral: "border-white/10 bg-white/5 text-sky-100",
		success: "border-emerald-300/25 bg-emerald-300/8 text-emerald-100",
		warning: "border-amber-300/25 bg-amber-300/10 text-amber-100",
	}[tone];
	const iconClass = {
		danger: "border-rose-300/25 bg-rose-300/12 text-rose-200",
		neutral: "border-white/10 bg-white/7 text-sky-200",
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

export function WalletSummaryStrip({
	credits,
	debits,
	pendingDeposits,
	pendingWithdrawals,
}: {
	credits: number;
	debits: number;
	pendingDeposits: number;
	pendingWithdrawals: number;
}) {
	const pendingQueue = pendingDeposits + pendingWithdrawals;

	return (
		<div className="grid gap-3 p-3 lg:grid-cols-[minmax(0,1fr)_360px]">
			<div className="rounded-sm border border-white/10 bg-[linear-gradient(135deg,rgba(79,140,255,0.16),rgba(30,203,143,0.08)_52%,rgba(255,255,255,0.04))] p-4">
				<div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
					<div>
						<div className="ops-eyebrow">Wallet desk</div>
						<div className="mt-2 text-3xl font-semibold leading-none tracking-normal">
							{formatAmount(credits - debits)}
						</div>
						<div className="mt-2 max-w-xl text-sm text-muted-foreground">
							Visible ledger delta across the current page, with pending deposit and withdrawal reconciliation.
						</div>
					</div>
					<div className="grid min-w-[260px] grid-cols-3 gap-2">
						<div className="rounded-sm border border-white/10 bg-black/18 px-3 py-2">
							<div className="text-xs text-muted-foreground">Credits</div>
							<div className="ops-value mt-1">{formatAmount(credits)}</div>
						</div>
						<div className="rounded-sm border border-white/10 bg-black/18 px-3 py-2">
							<div className="text-xs text-muted-foreground">Debits</div>
							<div className="ops-value mt-1">{formatAmount(debits)}</div>
						</div>
						<div className="rounded-sm border border-white/10 bg-black/18 px-3 py-2">
							<div className="text-xs text-muted-foreground">Queue</div>
							<div className="ops-value mt-1">{pendingQueue}</div>
						</div>
					</div>
				</div>
			</div>
			<div
				className={`rounded-sm border p-4 ${
					pendingQueue > 0
						? "border-amber-300/25 bg-amber-300/10"
						: "border-emerald-300/20 bg-emerald-300/8"
				}`}
			>
				<div className="flex items-start gap-3">
					<div className="flex size-9 items-center justify-center rounded-sm border border-white/10 bg-white/8">
						<WalletCards className="size-5 text-sky-200" />
					</div>
					<div>
						<div className="text-sm font-semibold">
							{pendingQueue > 0
								? "Payment matching required"
								: "Wallet queue clear"}
						</div>
						<div className="mt-1 text-xs text-muted-foreground">
							{pendingQueue > 0
								? "Review proof, sender name, phone, amount, and transaction reference before approval."
								: "Payment requests are clear. Monitor ledger movements and payment account status."}
						</div>
					</div>
				</div>
			</div>
		</div>
	);
}
