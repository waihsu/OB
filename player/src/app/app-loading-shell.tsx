import { motion, useReducedMotion } from "framer-motion";
import obLogo from "@/assets/logo.webp";

function LoadingLine({ className = "" }: { className?: string }) {
	return <span aria-hidden="true" className={`app-loading-line ${className}`} />;
}

export function AppLoadingShell({ label }: { label: string }) {
	const reduceMotion = useReducedMotion();

	return (
		<div aria-busy="true" className="app-loading-shell" role="status">
			<motion.div
				animate={{ opacity: 1, y: 0 }}
				className="app-loading-frame"
				initial={reduceMotion ? false : { opacity: 0, y: 10 }}
				transition={reduceMotion ? { duration: 0 } : { duration: 0.28, ease: "easeOut" }}
			>
				<div className="app-loading-topbar">
					<div className="app-loading-brand">
						<div className="app-loading-brand-mark">
							<img alt="" src={obLogo} />
						</div>
						<div>
							<div className="app-loading-brand-name">OB 2D / 3D</div>
							<LoadingLine className="app-loading-brand-subline" />
						</div>
					</div>
					<div className="app-loading-controls" aria-hidden="true">
						<LoadingLine />
						<LoadingLine />
						<LoadingLine />
					</div>
				</div>

				<div className="app-loading-nav" aria-hidden="true">
					<LoadingLine />
					<LoadingLine />
					<LoadingLine />
					<LoadingLine />
				</div>

				<div className="app-loading-content">
					<div className="app-loading-primary-card">
						<div className="app-loading-primary-copy">
							<LoadingLine />
							<LoadingLine />
							<LoadingLine />
						</div>
						<div className="app-loading-primary-number">
							<LoadingLine />
						</div>
					</div>
					<div className="app-loading-stat-grid">
						<div><LoadingLine /><LoadingLine /></div>
						<div><LoadingLine /><LoadingLine /></div>
						<div><LoadingLine /><LoadingLine /></div>
					</div>
					<div className="app-loading-list-card">
						<div><LoadingLine /><LoadingLine /></div>
						<div><LoadingLine /><LoadingLine /></div>
						<div><LoadingLine /><LoadingLine /></div>
					</div>
				</div>

				<div className="app-loading-status">
					<span className="app-loading-status-dot" aria-hidden="true" />
					<span>{label}</span>
				</div>
			</motion.div>
		</div>
	);
}
