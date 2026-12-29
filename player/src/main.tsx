import { StrictMode } from "react";
import ReactDOM from "react-dom/client";
import { AppProviders } from "./app/providers";
import { applyInitialTheme } from "./app/theme";
import {
	isRecoverableStaleBuildError,
	isStaleAssetLoadTarget,
	reloadForFreshBuild,
	stripStaleBuildRecoveryParam,
} from "./app/stale-build-recovery";
import "./i18n";
import "./index.css";
import "./styles/product-foundation.css";
import "./styles/interface-refresh.css";

window.addEventListener("vite:preloadError", (event) => {
	event.preventDefault();
	reloadForFreshBuild();
});

window.addEventListener("unhandledrejection", (event) => {
	if (isRecoverableStaleBuildError(event.reason)) {
		event.preventDefault();
		reloadForFreshBuild();
	}
});

window.addEventListener(
	"error",
	(event) => {
		if (
			isStaleAssetLoadTarget(event.target) ||
			isRecoverableStaleBuildError(event.error ?? event.message)
		) {
			event.preventDefault();
			reloadForFreshBuild();
		}
	},
	true,
);

window.addEventListener("securitypolicyviolation", (event) => {
	if (event.blockedURI.includes("/assets/")) {
		reloadForFreshBuild();
	}
});

const rootElement = document.getElementById("root");

applyInitialTheme();
stripStaleBuildRecoveryParam();

if (!rootElement) {
	throw new Error(
		"Root element not found. Check if it's in your index.html or if the id is correct.",
	);
}

if (!rootElement.innerHTML) {
	const root = ReactDOM.createRoot(rootElement);
	root.render(
		<StrictMode>
			<AppProviders />
		</StrictMode>,
	);
}
