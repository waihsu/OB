import { ShieldCheck } from "lucide-react";
import { useAdminI18n } from "@/app/admin-i18n";

export function UsersSummaryStrip({
	activeConsole,
	admins,
	visibleUsers,
	verifiedEmails,
}: {
	activeConsole: number;
	admins: number;
	visibleUsers: number;
	verifiedEmails: number;
}) {
	const { t } = useAdminI18n();
	return (
		<div className="grid gap-3 p-3 lg:grid-cols-[minmax(0,1fr)_360px]">
			<div className="rounded-lg border border-border bg-card p-4">
				<div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
					<div>
						<div className="ops-eyebrow">{t("Visible users")}</div>
						<div className="mt-2 text-3xl font-semibold leading-none tracking-normal">
							{visibleUsers}
						</div>
					</div>
					<div className="grid min-w-[260px] grid-cols-3 gap-2">
						<div className="rounded-sm border border-white/10 bg-black/18 px-3 py-2">
						<div className="text-xs text-muted-foreground">{t("Admins on page")}</div>
							<div className="ops-value mt-1">{admins}</div>
						</div>
						<div className="rounded-sm border border-white/10 bg-black/18 px-3 py-2">
						<div className="text-xs text-muted-foreground">{t("Active on page")}</div>
							<div className="ops-value mt-1">{activeConsole}</div>
						</div>
						<div className="rounded-sm border border-white/10 bg-black/18 px-3 py-2">
						<div className="text-xs text-muted-foreground">{t("Verified on page")}</div>
							<div className="ops-value mt-1">{verifiedEmails}</div>
						</div>
					</div>
				</div>
			</div>
			<div
				className={`rounded-sm border p-4 ${
					admins > 1
						? "border-amber-300/25 bg-amber-300/10"
						: "border-emerald-300/20 bg-emerald-300/8"
				}`}
			>
				<div className="flex items-start gap-3">
					<div className="flex size-9 items-center justify-center rounded-sm border border-white/10 bg-white/8">
						<ShieldCheck className="size-5 text-muted-foreground" />
					</div>
					<div>
						<div className="text-sm font-semibold">{t("Access governance")}</div>
						<div className="mt-1 text-xs text-muted-foreground">
							{t("Use role and status controls only for console access. Player betting access is separate.")}
						</div>
					</div>
				</div>
			</div>
		</div>
	);
}
