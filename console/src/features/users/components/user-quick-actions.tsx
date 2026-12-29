import { Link } from "@tanstack/react-router";
import { Ticket, Users, WalletCards } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { AdminUser } from "@/entities/operations/types";
import { useAdminI18n } from "@/app/admin-i18n";

export function UserQuickActions({ user }: { user: AdminUser }) {
	const { t } = useAdminI18n();
	return (
		<div className="flex flex-wrap gap-2">
			<Button asChild size="sm">
				<Link params={{ userId: user.userId }} to="/users/$userId">
					<Users className="size-4" />
					<span>{t("Detail")}</span>
				</Link>
			</Button>
			<Button asChild size="sm" variant="outline">
				<Link search={{ userId: user.userId }} to="/bets">
					<Ticket className="size-4" />
					<span>{t("Bets")}</span>
				</Link>
			</Button>
			<Button asChild size="sm" variant="outline">
				<Link
					search={{ requestStatus: "pending", userId: user.userId }}
					to="/wallets"
				>
					<WalletCards className="size-4" />
					<span>{t("Wallet")}</span>
				</Link>
			</Button>
		</div>
	);
}
