import { Clock3, Receipt, Wallet } from "lucide-react";
import { useTranslation } from "react-i18next";
import { StatTile } from "@/components/premium";
import type { PlayerProfile } from "@/entities/operations/types";
import { StakeCounter } from "./stake-counter";

export function BetPageHeader({
	openDrawCount,
	pendingBetCount,
	player,
}: {
	openDrawCount: number;
	pendingBetCount: number;
	player?: PlayerProfile;
}) {
	const { t } = useTranslation();

	return (
		<section className="surface-header">
			<div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
				<div className="max-w-2xl">
					<div className="section-eyebrow">{t("bets.header.workstation")}</div>
					<h1 className="type-title mt-1 font-semibold">{t("bets.header.title")}</h1>
					<p className="mt-1 text-sm text-muted-foreground">
						{t("bets.header.description")}
					</p>
				</div>
				<div className="grid grid-cols-1 gap-2 sm:min-w-[30rem] sm:grid-cols-3">
					<StatTile
						icon={Wallet}
						label={t("bets.header.balance")}
						tone="success"
						value={<StakeCounter value={player?.walletBalance ?? 0} />}
					/>
					<StatTile
						icon={Clock3}
						label={t("bets.header.open")}
						tone="info"
						value={<StakeCounter format={(value) => String(value)} value={openDrawCount} />}
					/>
					<StatTile
						icon={Receipt}
						label={t("bets.header.pending")}
						tone="default"
						value={<StakeCounter format={(value) => String(value)} value={pendingBetCount} />}
					/>
				</div>
			</div>
		</section>
	);
}
