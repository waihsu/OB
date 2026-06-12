import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import path from "node:path";
import { tanstackRouter } from "@tanstack/router-plugin/vite";

// const disableCloudflareRocketLoader = () => ({
// 	name: "disable-cloudflare-rocket-loader",
// 	transformIndexHtml(html: string) {
// 		return html.replaceAll(
// 			"<script type=\"module\"",
// 			"<script data-cfasync=\"false\" type=\"module\"",
// 		);
// 	},
// });

export default defineConfig({
	plugins: [
		// Please make sure that '@tanstack/router-plugin' is passed before '@vitejs/plugin-react'
		tanstackRouter({
			target: "react",
			autoCodeSplitting: true,
		}),
		react(),
		tailwindcss(),
		// disableCloudflareRocketLoader(),
	],
	resolve: {
		alias: {
			"@": path.resolve(__dirname, "./src"),
		},
	},
});
