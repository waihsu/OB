import { Link } from "@tanstack/react-router";
import { ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { AuditLog } from "@/entities/operations/types";
import {
	metadataString,
	walletRequestStatusFromAction,
} from "../utils/audit-metadata";
import { useAdminI18n } from "@/app/admin-i18n";

export function EntityDrilldown({ log }: { log: AuditLog }) {
	const { t } = useAdminI18n();
	const userId = metadataString(log.metadata, "userId");
	const drawId = metadataString(log.metadata, "drawId");
	const status = walletRequestStatusFromAction(log.action);

	switch (log.entityType) {
		case "user":
		case "profile":
		case "wallet":
			return (
				<Button asChild size="sm" variant="outline">
					<Link params={{ userId: log.entityId }} to="/users/$userId">
						<ExternalLink className="size-4" />
						<span>{t("User")}</span>
					</Link>
				</Button>
			);
		case "bet":
			return (
				<Button asChild size="sm" variant="outline">
					<Link search={{ drawId, userId }} to="/bets">
						<ExternalLink className="size-4" />
						<span>{t("Bets")}</span>
					</Link>
				</Button>
			);
		case "draw":
			return (
				<Button asChild size="sm" variant="outline">
					<Link to="/draws">
						<ExternalLink className="size-4" />
						<span>{t("Draws")}</span>
					</Link>
				</Button>
			);
		case "wallet_request":
			return (
				<Button asChild size="sm" variant="outline">
					<Link search={{ requestStatus: status, userId }} to="/wallets">
						<ExternalLink className="size-4" />
						<span>{t("Wallet")}</span>
					</Link>
				</Button>
			);
		case "bet_limit":
			return (
				<Button asChild size="sm" variant="outline">
					<Link to="/bet-limits">
						<ExternalLink className="size-4" />
						<span>{t("Limits")}</span>
					</Link>
				</Button>
			);
		case "settings":
			return (
				<Button asChild size="sm" variant="outline">
					<Link to="/wallets">
						<ExternalLink className="size-4" />
						<span>{t("Settings")}</span>
					</Link>
				</Button>
			);
		default:
			return null;
	}
}
