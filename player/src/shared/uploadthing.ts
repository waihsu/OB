import { generateReactHelpers } from "@uploadthing/react";
import type { WalletProofFileRouter } from "server";
import { API_BASE_URL } from "@/shared/api/config";

const apiOrigin = new URL(API_BASE_URL).origin;

export const { useUploadThing } = generateReactHelpers<WalletProofFileRouter>({
	fetch: (input, init) => {
		const requestUrl =
			typeof input === "string" || input instanceof URL ? input : input.url;
		const requestOrigin = new URL(requestUrl, window.location.origin).origin;

		return fetch(input, {
			...init,
			credentials: requestOrigin === apiOrigin ? "include" : "omit",
		});
	},
	url: `${API_BASE_URL}/api/uploadthing`,
});
