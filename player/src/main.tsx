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
import "@fontsource/noto-sans-myanmar/400.css";
import "@fontsource/noto-sans-myanmar/myanmar-400.css";
import "@fontsource/noto-sans-myanmar/500.css";
import "@fontsource/noto-sans-myanmar/myanmar-500.css";
import "@fontsource/noto-sans-myanmar/600.css";
import "@fontsource/noto-sans-myanmar/myanmar-600.css";
import "@fontsource/noto-sans-myanmar/700.css";
import "@fontsource/noto-sans-myanmar/myanmar-700.css";
import "@fontsource/space-grotesk/400.css";
import "@fontsource/space-grotesk/500.css";
import "@fontsource/space-grotesk/600.css";
import "@fontsource/space-grotesk/700.css";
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
