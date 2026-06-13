import { ShieldCheck } from "lucide-react";

export function UsersSummaryStrip({
	activeConsole,
	admins,
	totalUsers,
	verifiedEmails,
}: {
	activeConsole: number;
	admins: number;
	totalUsers: number;
	verifiedEmails: number;
}) {
	return (
		<div className="grid gap-3 p-3 lg:grid-cols-[minmax(0,1fr)_360px]">
			<div className="rounded-sm border border-white/10 bg-[linear-gradient(135deg,rgba(79,140,255,0.16),rgba(30,203,143,0.08)_52%,rgba(255,255,255,0.04))] p-4">
				<div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
					<div>
						<div className="ops-eyebrow">User directory</div>
						<div className="mt-2 text-3xl font-semibold leading-none tracking-normal">
							{totalUsers}
						</div>
						<div className="mt-2 max-w-xl text-sm text-muted-foreground">
							Player accounts, wallet balances, and console access controls in
							one operator view.
						</div>
					</div>
					<div className="grid min-w-[260px] grid-cols-3 gap-2">
						<div className="rounded-sm border border-white/10 bg-black/18 px-3 py-2">
							<div className="text-xs text-muted-foreground">Admins</div>
							<div className="ops-value mt-1">{admins}</div>
						</div>
						<div className="rounded-sm border border-white/10 bg-black/18 px-3 py-2">
							<div className="text-xs text-muted-foreground">Active</div>
							<div className="ops-value mt-1">{activeConsole}</div>
						</div>
						<div className="rounded-sm border border-white/10 bg-black/18 px-3 py-2">
							<div className="text-xs text-muted-foreground">Verified</div>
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
						<ShieldCheck className="size-5 text-sky-200" />
					</div>
					<div>
						<div className="text-sm font-semibold">Access governance</div>
						<div className="mt-1 text-xs text-muted-foreground">
							Use role and status controls only for console access. Player
							betting access is separate.
						</div>
					</div>
				</div>
			</div>
		</div>
	);
}
