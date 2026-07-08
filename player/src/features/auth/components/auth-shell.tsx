import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
	AlertTriangle,
	CheckCircle2,
	Loader2,
	MailCheck,
	type LucideIcon,
} from "lucide-react";
import type { ComponentProps, ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import brandBadgeImage from "@/assets/2.webp";
import marketLineImage from "@/assets/3.webp";
import numberFieldImage from "@/assets/4.webp";
import obLogo from "@/assets/logo.webp";
import { LanguageSwitcher } from "@/components/language-switcher";
import { ThemeToggle } from "@/components/theme-toggle";
import { Button } from "@/components/ui/button";

export function AuthShell({
	children,
	description,
	eyebrow,
	metrics,
}: {
	children: ReactNode;
	description: string;
	eyebrow: string;
	metrics?: Array<{ label: string; value: string }>;
}) {
	const { t } = useTranslation();

	return (
		<div className="auth-shell min-h-screen">
			<div className="auth-utility-dock">
				<ThemeToggle />
				<LanguageSwitcher />
			</div>
			<div className="auth-shell-grid mx-auto grid min-h-screen max-w-7xl lg:grid-cols-[minmax(0,1.04fr)_minmax(420px,0.76fr)]">
				<section className="auth-hero flex flex-col border-b border-white/10 px-6 py-10 lg:border-r lg:border-b-0 lg:px-10 lg:py-12">
					<div className="auth-brand-lockup">
						<div className="auth-logo-tile" aria-hidden="true">
							<img alt="" src={obLogo} />
						</div>
						<div className="min-w-0">
							<div className="section-eyebrow">{eyebrow}</div>
							<h1 className="auth-title type-display-sm mt-2 font-semibold">
								OB 2D / 3D
							</h1>
							<p className="auth-description mt-3 max-w-lg text-base font-medium text-muted-foreground">
								{description}
							</p>
						</div>
					</div>

					<div className="auth-hero-body">
						<div className={metrics && metrics.length > 1 ? "auth-metrics-grid" : ""}>
							{(metrics ?? []).map((metric) => (
								<div className="premium-panel px-4 py-5" key={metric.label}>
									<div className="text-sm text-muted-foreground">
										{metric.label}
									</div>
									<div className="type-title numeric mt-2 font-semibold">
										{metric.value}
									</div>
								</div>
							))}
						</div>

						<div className="auth-visual-stack" aria-hidden="true">
							<div className="auth-market-card">
								<img
									alt=""
									className="auth-market-image"
									loading="eager"
									src={marketLineImage}
								/>
								<div className="auth-market-overlay">
									<span className="section-eyebrow">{t("visuals.liveMarket")}</span>
									<strong className="numeric">22 45 77</strong>
								</div>
							</div>
							<div className="auth-brand-card">
								<img alt="" loading="eager" src={obLogo} />
							</div>
							<div className="auth-ticket-card">
								<img alt="" loading="lazy" src={brandBadgeImage} />
							</div>
							<div className="auth-number-card">
								<img alt="" loading="lazy" src={numberFieldImage} />
							</div>
						</div>
					</div>
				</section>

				<main className="auth-form-stage flex items-center justify-center px-5 py-24 sm:px-6 lg:px-10">
					{children}
				</main>
			</div>
		</div>
	);
}

export function AuthCard({
	children,
	description,
	title,
}: {
	children: ReactNode;
	description: string;
	title: string;
}) {
	return (
		<div className="auth-card premium-card w-full max-w-[27rem] p-5 sm:p-6">
			<div className="auth-card-header">
				<h1 className="type-title font-semibold">{title}</h1>
				<p className="mt-2 text-sm text-muted-foreground">{description}</p>
			</div>
			{children}
		</div>
	);
}

export function AuthField({
	children,
	label,
}: {
	children: ReactNode;
	label: string;
}) {
	return (
		<label className="auth-field block space-y-2">
			<span className="auth-field-label text-sm font-medium">{label}</span>
			{children}
		</label>
	);
}

export function AuthAlert({
	children,
	tone = "error",
}: {
	children: ReactNode;
	tone?: "error" | "info" | "success";
}) {
	const reduceMotion = useReducedMotion();
	const Icon =
		tone === "success" ? CheckCircle2 : tone === "info" ? MailCheck : AlertTriangle;
	const toneClass =
		tone === "success"
			? "auth-alert-success"
			: tone === "info"
				? "auth-alert-info"
				: "auth-alert-error";

	return (
		<motion.div
			animate={{ opacity: 1, x: 0, y: 0 }}
			className={`auth-alert flex items-center gap-2 rounded-lg border px-3 py-2 text-sm ${toneClass}`}
			initial={reduceMotion ? false : { opacity: 0, x: tone === "error" ? -6 : 0, y: 4 }}
			transition={
				reduceMotion
					? { duration: 0 }
					: { damping: 24, stiffness: 360, type: "spring" }
			}
		>
			<Icon className="size-4 shrink-0" />
			<span>{children}</span>
		</motion.div>
	);
}

export function AuthSubmitButton({
	children,
	icon: Icon,
	isLoading,
	isSuccess,
	...props
}: ComponentProps<typeof Button> & {
	icon: LucideIcon;
	isLoading?: boolean;
	isSuccess?: boolean;
}) {
	const reduceMotion = useReducedMotion();

	return (
		<Button {...props}>
			<AnimatePresence initial={false} mode="wait">
				<motion.span
					animate={{ opacity: 1, scale: 1 }}
					exit={{ opacity: 0, scale: 0.82 }}
					initial={{ opacity: 0, scale: 0.82 }}
					key={isLoading ? "loading" : isSuccess ? "success" : "ready"}
					transition={{ duration: reduceMotion ? 0 : 0.16 }}
				>
					{isLoading ? (
						<Loader2 className="size-4 animate-spin" />
					) : isSuccess ? (
						<CheckCircle2 className="size-4" />
					) : (
						<Icon className="size-4" />
					)}
				</motion.span>
			</AnimatePresence>
			<span>{children}</span>
		</Button>
	);
}

export function AuthFooterLinks() {
	const { t } = useTranslation();

	return (
		<div className="auth-footer-links flex justify-center gap-4 text-xs text-muted-foreground">
			<Link className="underline" to="/terms">
				{t("auth.footer.terms")}
			</Link>
			<Link className="underline" to="/privacy">
				{t("auth.footer.privacy")}
			</Link>
		</div>
	);
}

export function PasswordRequirementList({ password }: { password: string }) {
	const reduceMotion = useReducedMotion();
	const { t } = useTranslation();
	const requirements = [
		{ label: t("passwordRequirements.minLength"), met: password.length >= 8 },
		{ label: t("passwordRequirements.hasNumber"), met: /\d/.test(password) },
		{ label: t("passwordRequirements.hasLetter"), met: /[a-z]/i.test(password) },
	];

	return (
		<div className="auth-requirements-card grid gap-2 rounded-lg border p-3 text-xs">
			{requirements.map((requirement) => (
				<div
					className={[
						"flex items-center gap-2 transition-colors",
						requirement.met ? "auth-requirement-met" : "text-muted-foreground",
					].join(" ")}
					key={requirement.label}
				>
					<motion.span
						animate={{
							backgroundColor: requirement.met ? "#22c55e" : "rgba(255,255,255,0.08)",
							color: requirement.met ? "#04110a" : "#94a3b8",
							scale: requirement.met || reduceMotion ? 1 : 0.96,
						}}
						className="inline-flex size-5 items-center justify-center rounded-full"
						transition={
							reduceMotion
								? { duration: 0 }
								: { damping: 22, stiffness: 320, type: "spring" }
						}
					>
						<CheckCircle2 className="size-3.5" />
					</motion.span>
					<span>{requirement.label}</span>
				</div>
			))}
		</div>
	);
}
