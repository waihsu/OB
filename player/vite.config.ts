import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import path from "node:path";
import { tanstackRouter } from "@tanstack/router-plugin/vite";

const disableCloudflareRocketLoader = () => ({
	name: "disable-cloudflare-rocket-loader",
	transformIndexHtml(html: string) {
		return html.replaceAll(
			"<script type=\"module\"",
			"<script data-cfasync=\"false\" type=\"module\"",
		);
	},
});

export default defineConfig({
	build: {
		rollupOptions: {
			output: {
				manualChunks(id) {
					if (!id.includes("/node_modules/")) return;
					if (
						/\/node_modules\/(react|react-dom|scheduler)\//.test(id) ||
						id.includes("/node_modules/i18next/") ||
						id.includes("/node_modules/i18next-browser-languagedetector/") ||
						id.includes("/node_modules/react-i18next/")
					) {
						return "runtime-vendor";
					}
					if (id.includes("/node_modules/@tanstack/")) {
						return "tanstack-vendor";
					}
					if (id.includes("/node_modules/tailwind-merge/")) {
						return "style-utils-vendor";
					}
				},
			},
		},
	},
	plugins: [
		// Please make sure that '@tanstack/router-plugin' is passed before '@vitejs/plugin-react'
		tanstackRouter({
			target: "react",
			autoCodeSplitting: true,
		}),
		react(),
		tailwindcss(),
		disableCloudflareRocketLoader(),
	],
	resolve: {
		alias: {
			"@": path.resolve(__dirname, "./src"),
		},
	},
});
