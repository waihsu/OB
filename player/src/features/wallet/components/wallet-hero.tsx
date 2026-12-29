import { Clock3 } from "lucide-react";
import { useTranslation } from "react-i18next";
import type { PlayerProfile, WalletRequest } from "@/entities/operations/types";
import { formatAmount } from "../utils/wallet-formatters";

export function WalletHero({
	isLoading,
	player,
	requests,
}: {
	isLoading: boolean;
	player?: PlayerProfile;
	requests: WalletRequest[];
}) {
	const { t } = useTranslation();
	const pendingCount = requests.filter((request) => request.status === "pending").length;

	return (
		<section aria-label={t("wallet.hero.balance")} className="wallet-balance-card">
			<div className="wallet-balance-main">
				<div className="wallet-balance-value">
					<div className="text-sm font-medium text-muted-foreground">
						{t("wallet.hero.balance")}
					</div>
					<strong className="wallet-balance-amount numeric">
						{player?.walletBalance != null ? formatAmount(player.walletBalance) : "—"}
					</strong>
				</div>
				<div aria-live={isLoading ? "polite" : undefined} className="wallet-pending-summary">
					<div aria-hidden="true" className="wallet-pending-icon">
						<Clock3 className="size-5" />
					</div>
					<div className="min-w-0">
						<div className="text-sm font-medium text-muted-foreground">{t("wallet.hero.pending")}</div>
						<strong className="wallet-pending-count numeric">
							{isLoading ? "—" : pendingCount}
						</strong>
					</div>
				</div>
			</div>
		</section>
	);
}
