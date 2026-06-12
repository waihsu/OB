import type { Hono } from "hono";
import { UTApi } from "uploadthing/server";
import { badRequest } from "../../lib/errors";
import { ok } from "../../http/response";
import { requirePlayerSession } from "../player/middleware";
import { uploadThingHandler } from "./uploadthing";

const maxProofSize = 4 * 1024 * 1024;
const allowedProofTypes = new Set(["image/jpeg", "image/png", "image/webp"]);
const utapi = new UTApi();

export const registerUploadRoutes = (app: Hono) => {
	app.on(["GET", "POST"], "/api/uploadthing", async (c) => {
		return uploadThingHandler(c.req.raw);
	});

	app.post("/player/wallet-proof", requirePlayerSession, async (c) => {
		const formData = await c.req.raw.formData();
		const file = formData.get("file");

		if (!(file instanceof File)) {
			throw badRequest("Screenshot file is required.");
		}

		if (!allowedProofTypes.has(file.type)) {
			throw badRequest("Screenshot must be a PNG, JPG, or WebP image.");
		}

		if (file.size > maxProofSize) {
			throw badRequest("Screenshot must be 4MB or smaller.");
		}

		const result = await utapi.uploadFiles(file);

		if (result.error || !result.data) {
			throw badRequest(result.error?.message ?? "Screenshot upload failed.");
		}

		return ok(c, {
			key: result.data.key,
			name: result.data.name,
			url: result.data.ufsUrl ?? result.data.url,
		});
	});
};
