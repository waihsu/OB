import { WalletCards } from "lucide-react";
import { useTranslation } from "react-i18next";
import type { PlayerProfile, WalletRequest } from "@/entities/operations/types";
import { formatAmount } from "../utils/wallet-formatters";

export function WalletHero({ player, requests }: { player?: PlayerProfile; requests: WalletRequest[] }) {
	const { t } = useTranslation();

	return (
		<section className="premium-hero p-4 sm:p-5">
			<div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center">
				<div className="min-w-0">
					<div className="text-sm font-medium text-white/70">
						{t("wallet.hero.balance")}
					</div>
					<div className="numeric mt-1 text-[2.35rem] font-semibold leading-tight sm:mt-2 sm:text-[var(--type-display)]">
						{formatAmount(player?.walletBalance ?? 0)}
					</div>
					<div className="mt-2 text-sm font-medium text-white/70">
						{t("wallet.hero.description")}
					</div>
				</div>
				<div className="hidden items-center gap-3 sm:flex">
					<div className="rounded-lg border border-white/10 bg-black/20 px-4 py-3">
						<div className="text-xs text-white/60">{t("wallet.hero.pending")}</div>
						<div className="numeric mt-1 text-lg font-semibold">
							{requests.filter((request) => request.status === "pending").length}
						</div>
					</div>
					<div className="flex size-12 items-center justify-center rounded-lg bg-white/12 ring-1 ring-white/18">
						<WalletCards className="size-6 text-white/82" />
					</div>
				</div>
			</div>
		</section>
	);
}
