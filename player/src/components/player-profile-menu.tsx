import { Link } from "@tanstack/react-router";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
	ChevronDown,
	ChevronRight,
	Info,
	KeyRound,
	LifeBuoy,
	LogOut,
	Receipt,
	UserRound,
	WalletCards,
} from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { ConfirmActionButton } from "@/components/confirm-action";
import type { PlayerProfile } from "@/entities/operations/types";

type ProfileMenuItem = {
	icon: typeof UserRound;
	label: string;
	to: "/about" | "/bets" | "/profile" | "/profile/security" | "/support" | "/wallet";
};

export function PlayerProfileMenu({
	onSignOut,
	player,
}: {
	onSignOut: () => void;
	player: PlayerProfile;
}) {
	const { t } = useTranslation();
	const [isOpen, setIsOpen] = useState(false);
	const menuId = useId();
	const menuRef = useRef<HTMLDivElement | null>(null);
	const reduceMotion = useReducedMotion();
	const initial = player.name.trim().slice(0, 1).toUpperCase() || "U";
	const items: ProfileMenuItem[] = [
		{ icon: UserRound, label: t("pageTitles.profile"), to: "/profile" },
		{ icon: WalletCards, label: t("pageTitles.wallet"), to: "/wallet" },
		{ icon: Receipt, label: t("pageTitles.bets"), to: "/bets" },
		{ icon: KeyRound, label: t("pageTitles.security"), to: "/profile/security" },
		{ icon: Info, label: t("pageTitles.about"), to: "/about" },
		{ icon: LifeBuoy, label: t("pageTitles.support"), to: "/support" },
	];

	useEffect(() => {
		if (!isOpen) {
			return;
		}

		const handlePointerDown = (event: PointerEvent) => {
			if (!menuRef.current?.contains(event.target as Node)) {
				setIsOpen(false);
			}
		};
		const handleKeyDown = (event: KeyboardEvent) => {
			if (event.key === "Escape") {
				setIsOpen(false);
			}
		};

		document.addEventListener("pointerdown", handlePointerDown);
		document.addEventListener("keydown", handleKeyDown);

		return () => {
			document.removeEventListener("pointerdown", handlePointerDown);
			document.removeEventListener("keydown", handleKeyDown);
		};
	}, [isOpen]);

	return (
		<div className="player-profile-menu" ref={menuRef}>
			<button
				aria-controls={menuId}
				aria-expanded={isOpen}
				aria-haspopup="dialog"
				aria-label={t("playerLayout.openProfile")}
				className="player-profile-menu-trigger"
				onClick={() => setIsOpen((current) => !current)}
				type="button"
			>
				<span className="player-profile-menu-avatar">{initial}</span>
				<ChevronDown
					className="size-4 text-muted-foreground"
					style={{ transform: isOpen ? "rotate(180deg)" : "rotate(0deg)" }}
				/>
			</button>

			<AnimatePresence>
				{isOpen ? (
					<motion.div
						animate={{ opacity: 1, scale: 1, y: 0 }}
						aria-label={t("playerLayout.openProfile")}
						className="player-profile-menu-panel"
						exit={reduceMotion ? undefined : { opacity: 0, scale: 0.98, y: -6 }}
						id={menuId}
						initial={reduceMotion ? false : { opacity: 0, scale: 0.98, y: -6 }}
						role="dialog"
						transition={{ duration: reduceMotion ? 0 : 0.18, ease: "easeOut" }}
					>
						<div className="player-profile-menu-summary">
							<span className="player-profile-menu-avatar player-profile-menu-avatar-large">
								{initial}
							</span>
							<div className="min-w-0">
								<div className="truncate text-sm font-semibold text-foreground">
									{player.name}
								</div>
								<div className="truncate text-xs text-muted-foreground">
									{player.email}
								</div>
							</div>
						</div>

						<nav aria-label={t("playerLayout.openProfile")} className="player-profile-menu-links">
							{items.map((item) => {
								const Icon = item.icon;

								return (
									<Link
										className="player-profile-menu-link"
										key={item.to}
										onClick={() => setIsOpen(false)}
										to={item.to}
									>
										<span className="player-profile-menu-icon">
											<Icon className="size-4" />
										</span>
										<span className="min-w-0 flex-1 truncate">{item.label}</span>
										<ChevronRight className="size-4 text-muted-foreground" />
									</Link>
								);
							})}
						</nav>

						<div className="player-profile-menu-footer">
							<ConfirmActionButton
								cancelLabel={t("playerLayout.stay")}
								className="player-profile-menu-sign-out"
								confirmLabel={t("playerLayout.signOut")}
								description={t("playerLayout.signOutDescription")}
								onConfirm={onSignOut}
								title={t("playerLayout.signOut")}
								variant="outline"
							>
								<LogOut className="size-4" />
								{t("playerLayout.signOut")}
							</ConfirmActionButton>
						</div>
					</motion.div>
				) : null}
			</AnimatePresence>
		</div>
	);
}
