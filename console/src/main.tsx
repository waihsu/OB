import { StrictMode } from "react";
import ReactDOM from "react-dom/client";
import { AppProviders } from "./app/providers";
import "./index.css";

// Enable compact density for operator-heavy UI
if (typeof document !== "undefined") {
	document.documentElement.setAttribute("data-density", "compact");
}

const rootElement = document.getElementById("root");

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
