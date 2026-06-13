import { Link } from "@tanstack/react-router";
import { Ticket, Users, WalletCards } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { AdminUser } from "@/entities/operations/types";

export function UserQuickActions({ user }: { user: AdminUser }) {
	return (
		<div className="flex flex-wrap gap-2">
			<Button asChild size="sm">
				<Link params={{ userId: user.userId }} to="/users/$userId">
					<Users className="size-4" />
					<span>Detail</span>
				</Link>
			</Button>
			<Button asChild size="sm" variant="outline">
				<Link search={{ userId: user.userId }} to="/bets">
					<Ticket className="size-4" />
					<span>Bets</span>
				</Link>
			</Button>
			<Button asChild size="sm" variant="outline">
				<Link
					search={{ requestStatus: "pending", userId: user.userId }}
					to="/wallets"
				>
					<WalletCards className="size-4" />
					<span>Wallet</span>
				</Link>
			</Button>
		</div>
	);
}
