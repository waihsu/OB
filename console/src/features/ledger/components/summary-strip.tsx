import { ArrowDownRight, ArrowUpRight } from "lucide-react";
import { formatAmount, formatSignedAmount } from "../utils/ledger-formatters";
import { useAdminI18n } from "@/app/admin-i18n";

export function SummaryStrip({
	credits,
	debits,
	rows,
}: {
	credits: number;
	debits: number;
	rows: number;
}) {
	const { t } = useAdminI18n();
	const net = credits + debits;
	const positive = net >= 0;

	return (
		<div className="grid gap-3 p-3 lg:grid-cols-[minmax(0,1fr)_360px]">
			<div className="rounded-lg border border-border bg-card p-4">
				<div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
					<div>
						<div className="ops-eyebrow">{t("Ledger delta")}</div>
						<div className="mt-2 text-3xl font-semibold leading-none tracking-normal">
							{formatSignedAmount(net)}
						</div>
						<div className="mt-2 max-w-xl text-sm text-muted-foreground">
							{t("Net movement across the current ledger view. Use this page to trace every wallet balance change.")}
						</div>
					</div>
					<div className="grid min-w-[260px] grid-cols-3 gap-2">
						<div className="rounded-sm border border-white/10 bg-black/18 px-3 py-2">
							<div className="text-xs text-muted-foreground">{t("Entries")}</div>
							<div className="ops-value mt-1">{rows}</div>
						</div>
						<div className="rounded-sm border border-white/10 bg-black/18 px-3 py-2">
							<div className="text-xs text-muted-foreground">{t("Credits")}</div>
							<div className="ops-value mt-1">{formatAmount(credits)}</div>
						</div>
						<div className="rounded-sm border border-white/10 bg-black/18 px-3 py-2">
							<div className="text-xs text-muted-foreground">{t("Debits")}</div>
							<div className="ops-value mt-1">{formatAmount(debits)}</div>
						</div>
					</div>
				</div>
			</div>
			<div
				className={`rounded-sm border p-4 ${
					positive
								? "border-emerald-300/20 bg-emerald-300/8"
						: "border-rose-300/20 bg-rose-300/8"
				}`}
			>
				<div className="flex items-start gap-3">
					<div className="flex size-9 items-center justify-center rounded-sm border border-white/10 bg-white/8">
						{positive ? (
							<ArrowUpRight className="size-5 text-emerald-200" />
						) : (
							<ArrowDownRight className="size-5 text-rose-200" />
						)}
					</div>
					<div>
						<div className="text-sm font-semibold">
							{positive
								? t("Positive visible movement")
								: t("Negative visible movement")}
						</div>
						<div className="mt-1 text-xs text-muted-foreground">
							{t("Amounts here reflect the current page and filters, not the whole database.")}
						</div>
					</div>
				</div>
			</div>
		</div>
	);
}
