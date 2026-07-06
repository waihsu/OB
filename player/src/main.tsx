import { StrictMode } from "react";
import ReactDOM from "react-dom/client";
import { AppProviders } from "./app/providers";
import { applyInitialTheme } from "./app/theme";
import "./i18n";
import "./index.css";

const staleAssetReloadKey = "ob-player-stale-asset-reload";

window.addEventListener("vite:preloadError", (event) => {
	event.preventDefault();

	if (sessionStorage.getItem(staleAssetReloadKey) === "1") {
		return;
	}

	sessionStorage.setItem(staleAssetReloadKey, "1");
	window.location.reload();
});

window.addEventListener("load", () => {
	sessionStorage.removeItem(staleAssetReloadKey);
});

const rootElement = document.getElementById("root");

applyInitialTheme();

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
