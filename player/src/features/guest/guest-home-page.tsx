import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight, CircleAlert, Clock3, LogIn, Radio, Trophy } from "lucide-react";
import { Button } from "@/components/ui/button";
import { operationsApi } from "@/entities/operations/api";

const formatTime = (value: string) => new Intl.DateTimeFormat("en-US", { hour: "numeric", minute: "2-digit", timeZone: "Asia/Yangon" }).format(new Date(value));
const hasTwoDigits = (value?: string | null) => /^\d{2}$/.test(value ?? "");

export function GuestHomePage() {
	const marketQuery = useQuery({
		queryFn: operationsApi.getPublicMarket,
		queryKey: ["public", "market"],
		refetchInterval: 30_000,
		staleTime: 15_000,
	});
	const market = marketQuery.data;
	const liveDigits = hasTwoDigits(market?.live?.twod) ? market!.live!.twod.split("") : null;

	return <main className="min-h-screen bg-[#f4f8f5] text-[#10271a] dark:bg-[#07110d] dark:text-[#f4fbf7]">
		<div className="mx-auto max-w-7xl px-5 py-6 md:px-8 md:py-10">
			<header className="flex items-center justify-between gap-4">
				<Link className="font-black tracking-tight text-xl" to="/">OB <span className="text-emerald-600">2D / 3D</span></Link>
				<div className="flex items-center gap-2"><Button asChild size="sm" variant="ghost"><Link search={{ redirect: undefined }} to="/login">Sign in</Link></Button><Button asChild size="sm"><Link search={{ redirect: undefined }} to="/signup">Create account</Link></Button></div>
			</header>

			<section className="mt-12 grid gap-6 lg:grid-cols-[minmax(0,1.45fr)_minmax(320px,.8fr)]">
				<div className="relative overflow-hidden rounded-[28px] border border-emerald-200 bg-white p-6 shadow-sm dark:border-emerald-950 dark:bg-[#101b16] md:p-9">
					<div className="absolute -right-28 -top-28 h-72 w-72 rounded-full border border-emerald-200/70 dark:border-emerald-900" />
					<div className="relative flex flex-wrap items-start justify-between gap-5"><div><p className="text-xs font-black tracking-[.18em] text-emerald-600">PUBLIC MARKET</p><h1 className="mt-3 text-4xl font-black tracking-tight md:text-5xl">Live 2D market</h1><p className="mt-3 max-w-xl text-sm leading-6 text-slate-600 dark:text-slate-300">Verified SET market information is available before you sign in. Sign in only when you are ready to place a bet.</p></div><div className="inline-flex items-center gap-2 rounded-full bg-emerald-100 px-3 py-2 text-xs font-black text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300"><Radio className="size-3.5" /> {liveDigits ? "LIVE FEED" : "WAITING"}</div></div>
					<div className="relative mt-10 flex items-center gap-3">{liveDigits ? liveDigits.map((digit, index) => <div className="grid h-32 w-28 place-items-center rounded-2xl border border-emerald-200 bg-emerald-50 text-7xl font-black text-emerald-600 dark:border-emerald-900 dark:bg-emerald-950/50" key={`${digit}-${index}`}>{digit}</div>) : <div className="rounded-2xl bg-slate-100 px-6 py-10 text-sm font-bold text-slate-500 dark:bg-white/5 dark:text-slate-300">{marketQuery.isPending ? "Checking verified SET feed…" : "The live 2D value is not available yet."}</div>}</div>
					<p className="relative mt-5 flex items-center gap-2 text-sm font-semibold text-slate-500 dark:text-slate-300"><Clock3 className="size-4 text-emerald-600" /> {market?.live?.time ? `Verified SET feed · ${market.live.time}` : "Server-verified market feed"}</p>
					{market?.marketNotice ? <div className="relative mt-5 flex gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm dark:border-amber-900 dark:bg-amber-950/30"><CircleAlert className="mt-0.5 size-4 shrink-0 text-amber-600" /><div><strong>Market notice</strong><p className="mt-1 text-slate-600 dark:text-slate-300">{market.marketNotice.message}</p></div></div> : null}
					<Button asChild className="relative mt-8 h-12 px-5"><Link search={{ redirect: undefined }} to="/login"><LogIn className="size-4" /> Sign in to bet <ArrowRight className="size-4" /></Link></Button>
				</div>

				<div className="grid gap-6">
					<section className="rounded-[24px] border border-slate-200 bg-white p-5 shadow-sm dark:border-white/10 dark:bg-[#101b16]"><div className="flex items-center justify-between"><h2 className="font-black">Open markets</h2><span className="text-xs font-bold text-emerald-600">Myanmar time</span></div><div className="mt-3 divide-y divide-slate-100 dark:divide-white/10">{market?.openMarkets.length ? market.openMarkets.map((draw) => <div className="flex items-center justify-between gap-3 py-4" key={`${draw.name}-${draw.closeAt}`}><div><p className="font-bold">{draw.name}</p><p className="mt-1 text-xs text-slate-500 dark:text-slate-300">{draw.status === "open" ? `Closes ${formatTime(draw.closeAt)}` : "Betting closed"}</p></div><span className="rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-black text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">{draw.gameType === "two_d" ? "2D" : "3D"}</span></div>) : <p className="py-8 text-center text-sm text-slate-500">No open markets right now.</p>}</div></section>
					<section className="rounded-[24px] border border-slate-200 bg-white p-5 shadow-sm dark:border-white/10 dark:bg-[#101b16]"><div className="flex items-center justify-between"><h2 className="flex items-center gap-2 font-black"><Trophy className="size-4 text-emerald-600" /> Recent official results</h2></div><div className="mt-3 grid grid-cols-2 gap-3">{market?.recentResults.length ? market.recentResults.slice(0, 4).map((result) => <div className="rounded-xl bg-slate-50 p-3 dark:bg-white/5" key={`${result.name}-${result.closeAt}`}><p className="text-xs font-bold text-slate-500 dark:text-slate-300">{result.name}</p><p className="mt-2 text-3xl font-black text-emerald-600">{hasTwoDigits(result.result) ? result.result : "—"}</p></div>) : <p className="col-span-2 py-5 text-center text-sm text-slate-500">Official results will appear here after settlement.</p>}</div></section>
				</div>
			</section>
			<section className="mt-6 flex flex-col items-start justify-between gap-4 rounded-[24px] bg-emerald-600 px-6 py-6 text-white md:flex-row md:items-center"><div><p className="text-xs font-black tracking-[.15em] text-emerald-100">READY WHEN YOU ARE</p><h2 className="mt-2 text-2xl font-black">Create an account to place bets and manage your wallet.</h2></div><Button asChild className="bg-white text-emerald-800 hover:bg-emerald-50"><Link search={{ redirect: undefined }} to="/signup">Create account <ArrowRight className="size-4" /></Link></Button></section>
		</div>
	</main>;
}
