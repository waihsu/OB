import {
	Activity,
	LifeBuoy,
	LockKeyhole,
	LogOut,
	Mail,
	ShieldCheck,
	UserCircle,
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

function ProfileRow({
	icon: Icon,
	label,
	value,
}: {
	icon: typeof UserCircle;
	label: string;
	value: string;
}) {
	return (
		<div className="rounded-lg border border-white/10 bg-white/6 px-3 py-2.5 sm:p-4">
			<div className="flex items-center gap-2.5 sm:gap-3">
				<div className="flex size-8 shrink-0 items-center justify-center rounded-md bg-white/8 text-muted-foreground ring-1 ring-white/10 sm:size-10 sm:rounded-lg">
					<Icon className="size-4 sm:size-5" />
				</div>
				<div className="min-w-0">
					<div className="text-sm font-semibold leading-tight">{label}</div>
					<div className="mt-0.5 truncate text-sm leading-tight text-muted-foreground">
						{value}
					</div>
				</div>
			</div>
		</div>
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
			<section className="premium-hero p-4 sm:p-5">
				<div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(280px,0.42fr)] lg:items-center">
					<div className="flex min-w-0 items-start gap-3">
						<div className="flex size-11 shrink-0 items-center justify-center rounded-lg bg-white/12 ring-1 ring-white/18 sm:size-12">
							<UserCircle className="size-6 sm:size-7" />
						</div>
						<div className="min-w-0">
							<div className="text-sm font-medium text-white/70">Profile</div>
							<h1 className="type-title mt-1 truncate font-semibold">
								{player.data?.name ?? "Player"}
							</h1>
							<div className="mt-1 truncate text-sm font-medium text-white/70">
								{player.data?.email ?? "Loading account"}
							</div>
						</div>
					</div>

					<div className="rounded-lg bg-white/10 p-3.5 ring-1 ring-white/12 sm:p-4">
						<div className="flex items-center justify-between gap-3">
							<div>
								<div className="text-sm font-medium text-white/70">
									Wallet balance
								</div>
								<div className="type-display-sm numeric mt-1 font-semibold">
									{formatAmount(player.data?.walletBalance ?? 0)}
								</div>
							</div>
							<WalletCards className="size-6 text-white/70" />
						</div>
					</div>
				</div>
			</section>

			<section className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(300px,0.42fr)]">
				<div className="premium-card overflow-hidden">
					<div className="border-b border-white/10 px-4 py-3">
						<div className="section-eyebrow">Account</div>
						<h2 className="text-base font-semibold">Player details</h2>
					</div>
					<div className="grid gap-2 p-3 sm:grid-cols-2 sm:gap-3 sm:p-4">
						<ProfileRow
							icon={Mail}
							label="Email"
							value={player.data?.email ?? "Loading"}
						/>
						<ProfileRow
							icon={WalletCards}
							label="Wallet"
							value={formatAmount(player.data?.walletBalance ?? 0)}
						/>
						<ProfileRow icon={Activity} label="Realtime" value={realtime.label} />
						<ProfileRow icon={ShieldCheck} label="Account status" value="Active" />
						<ProfileRow
							icon={LockKeyhole}
							label="Security"
							value="Protected by account sign-in"
						/>
						<ProfileRow
							icon={LifeBuoy}
							label="Support"
							value="Contact operations for wallet or bet help"
						/>
					</div>
				</div>

				<div className="premium-card p-4">
					<div className="section-eyebrow">Quick actions</div>
					<h2 className="mt-1 text-base font-semibold">Account controls</h2>
					<div className="mt-4 grid gap-3">
						<Button asChild className="h-11 justify-between" variant="outline">
							<Link to="/wallet">
								<span>Open wallet</span>
								<WalletCards className="size-4" />
							</Link>
						</Button>
						<Button asChild className="h-11 justify-between" variant="outline">
							<Link to="/bets">
								<span>View tickets</span>
								<Activity className="size-4" />
							</Link>
						</Button>
						<Button
							className="h-11 justify-between"
							onClick={signOut}
							type="button"
							variant="outline"
						>
							<span>Sign out</span>
							<LogOut className="size-4" />
						</Button>
					</div>
				</div>
			</section>
		</div>
	);
}
