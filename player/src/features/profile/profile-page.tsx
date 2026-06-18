import {
	Activity,
	ChevronRight,
	KeyRound,
	LifeBuoy,
	LockKeyhole,
	LogOut,
	Mail,
	ShieldCheck,
	UserCircle,
	UserRound,
	WalletCards,
} from "lucide-react";
import { Link, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { authClient } from "@/entities/auth/auth-client";
import { operationsApi } from "@/entities/operations/api";
import { queryKeys } from "@/shared/api/query-keys";
import { useRealtimeStatus } from "@/shared/realtime/use-player-event-stream";

const formatAmount = (value: number | null) =>
	new Intl.NumberFormat("en-US").format(value ?? 0);

function OverviewRow({
	icon: Icon,
	label,
	value,
}: {
	icon: typeof UserCircle;
	label: string;
	value: string;
}) {
	return (
		<div className="flex items-center gap-3 border-b border-white/10 px-4 py-3 last:border-b-0">
			<div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-white/8 text-muted-foreground ring-1 ring-white/10">
				<Icon className="size-5" />
			</div>
			<div className="min-w-0 flex-1">
				<div className="text-sm font-semibold leading-tight">{label}</div>
				<div className="mt-0.5 truncate text-sm leading-tight text-muted-foreground">
					{value}
				</div>
			</div>
		</div>
	);
}

function ManageLink({
	description,
	icon: Icon,
	label,
	to,
}: {
	description: string;
	icon: typeof UserCircle;
	label: string;
	to: "/bets" | "/profile/details" | "/profile/security" | "/support" | "/wallet";
}) {
	return (
		<Link
			className="group flex items-center gap-3 border-b border-white/10 px-4 py-3 transition hover:bg-white/6 last:border-b-0"
			to={to}
		>
			<div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-white/8 text-muted-foreground ring-1 ring-white/10 transition group-hover:text-emerald-200">
				<Icon className="size-5" />
			</div>
			<div className="min-w-0 flex-1">
				<div className="text-sm font-semibold">{label}</div>
				<div className="mt-0.5 truncate text-sm text-muted-foreground">
					{description}
				</div>
			</div>
			<ChevronRight className="size-5 shrink-0 text-muted-foreground transition group-hover:translate-x-0.5 group-hover:text-foreground" />
		</Link>
	);
}

export function ProfilePage() {
	const navigate = useNavigate();
	const queryClient = useQueryClient();
	const realtime = useRealtimeStatus();
	const player = useQuery({
		queryFn: operationsApi.getMe,
		queryKey: queryKeys.me(),
	});

	const signOut = async () => {
		await authClient.signOut();
		queryClient.clear();
		await navigate({ search: { redirect: undefined }, to: "/login" });
	};

	return (
		<div className="space-y-4 pb-3 sm:space-y-5 sm:pb-0">
			<section className="premium-hero p-4 sm:p-5 xl:p-6">
				<div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(260px,0.34fr)] lg:items-stretch">
					<div className="flex min-w-0 flex-col justify-center gap-5">
						<div className="flex min-w-0 items-start gap-3">
							<div className="flex size-12 shrink-0 items-center justify-center rounded-lg bg-white/12 ring-1 ring-white/18 sm:size-14">
								<UserCircle className="size-7 sm:size-8" />
							</div>
							<div className="min-w-0">
								<div className="text-sm font-semibold text-white/70">
									Player profile
								</div>
								<h1 className="type-title mt-1 truncate font-semibold">
									{player.data?.name ?? "Player"}
								</h1>
								<div className="mt-1 truncate text-sm font-medium text-white/70">
									{player.data?.email ?? "Loading account"}
								</div>
								<div className="mt-3 flex flex-wrap gap-2">
									<span className="rounded-full border border-emerald-300/25 bg-emerald-300/10 px-2.5 py-1 text-xs font-semibold text-emerald-100">
										Active
									</span>
									<span className="rounded-full border border-white/12 bg-white/8 px-2.5 py-1 text-xs font-semibold text-white/75">
										{realtime.label}
									</span>
								</div>
							</div>
						</div>
					</div>

					<div className="flex min-h-32 flex-col justify-between rounded-lg border border-white/12 bg-black/20 p-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.12)]">
						<div className="flex items-start justify-between gap-3">
							<div>
								<div className="text-sm font-semibold text-white/70">
									Wallet balance
								</div>
							</div>
							<WalletCards className="size-6 text-white/70" />
						</div>
						<div>
							<div className="type-display-sm numeric font-semibold">
								{formatAmount(player.data?.walletBalance ?? 0)}
							</div>
							<div className="mt-2 text-sm font-medium text-white/66">
								Available for bets and wallet requests
							</div>
						</div>
					</div>
				</div>
			</section>

			<section className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(300px,0.4fr)]">
				<div className="premium-card overflow-hidden">
					<div className="premium-card-header px-4 py-3">
						<div className="section-eyebrow">Account</div>
						<h2 className="text-base font-semibold">Overview</h2>
					</div>
					<div>
						<OverviewRow
							icon={Mail}
							label="Email"
							value={player.data?.email ?? "Loading"}
						/>
						<OverviewRow
							icon={WalletCards}
							label="Wallet"
							value={formatAmount(player.data?.walletBalance ?? 0)}
						/>
						<OverviewRow icon={Activity} label="Realtime" value={realtime.label} />
						<OverviewRow icon={ShieldCheck} label="Account status" value="Active" />
						<OverviewRow
							icon={LockKeyhole}
							label="Security"
							value="Protected by account sign-in"
						/>
					</div>
				</div>

				<div className="grid gap-4">
					<div className="premium-card overflow-hidden">
						<div className="premium-card-header px-4 py-3">
							<div className="section-eyebrow">Manage</div>
							<h2 className="text-base font-semibold">Account settings</h2>
						</div>
						<ManageLink
							description="Name and account record"
							icon={UserRound}
							label="Profile details"
							to="/profile/details"
						/>
						<ManageLink
							description="Password, sessions, sign-in"
							icon={KeyRound}
							label="Security"
							to="/profile/security"
						/>
					</div>

					<div className="premium-card overflow-hidden">
						<div className="premium-card-header px-4 py-3">
							<div className="section-eyebrow">Activity</div>
							<h2 className="text-base font-semibold">Wallet and help</h2>
						</div>
						<ManageLink
							description="Balance and requests"
							icon={WalletCards}
							label="Wallet"
							to="/wallet"
						/>
						<ManageLink
							description="Ticket history"
							icon={Activity}
							label="Bets"
							to="/bets"
						/>
						<ManageLink
							description="Operations help desk"
							icon={LifeBuoy}
							label="Support"
							to="/support"
						/>
						<div className="px-4 py-3">
							<div className="mb-3 text-sm text-muted-foreground">
								Sign out from this browser after finishing wallet or bet activity.
							</div>
							<Button
								className="h-11 w-full justify-between"
								onClick={signOut}
								type="button"
								variant="outline"
							>
								<span>Sign out</span>
								<LogOut className="size-4" />
							</Button>
						</div>
					</div>
				</div>
			</section>
		</div>
	);
}
