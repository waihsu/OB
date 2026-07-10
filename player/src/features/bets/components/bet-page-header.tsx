import { Clock3, Receipt, Wallet } from "lucide-react";
import { useTranslation } from "react-i18next";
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
	const metrics = [
		{
			icon: Wallet,
			label: t("bets.header.balance"),
			value: <StakeCounter value={player?.walletBalance ?? 0} />,
		},
		{
			icon: Clock3,
			label: t("bets.header.open"),
			value: <StakeCounter format={(value) => String(value)} value={openDrawCount} />,
		},
		{
			icon: Receipt,
			label: t("bets.header.pending"),
			value: <StakeCounter format={(value) => String(value)} value={pendingBetCount} />,
		},
	];

	return (
		<section className="bet-page-header surface-header">
			<div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
				<div className="max-w-2xl">
					<div className="section-eyebrow">{t("bets.header.workstation")}</div>
					<h1 className="type-title mt-1 font-semibold">{t("bets.header.title")}</h1>
					<p className="mt-1 text-sm text-muted-foreground">
						{t("bets.header.description")}
					</p>
				</div>
				<dl className="bet-page-header-metrics">
					{metrics.map(({ icon: Icon, label, value }) => (
						<div key={label}>
							<dt>
								<Icon className="size-4" />
								{label}
							</dt>
							<dd className="numeric">{value}</dd>
						</div>
					))}
				</dl>
			</div>
		</section>
	);
}
