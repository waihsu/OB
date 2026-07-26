import type { Hono } from "hono";
import { UTApi } from "uploadthing/server";
import { db } from "../../database/postgres";
import { walletProofUploads } from "../../database/schema/domain";
import { badRequest } from "../../lib/errors";
import { logger } from "../../lib/logger";
import { ok } from "../../http/response";
import { requirePlayerSession } from "../player/middleware";
import { getPlayerActor } from "../player/utils";
import { uploadThingHandler } from "./uploadthing";

const maxProofSize = 4 * 1024 * 1024;
const allowedProofTypes = new Set(["image/jpeg", "image/png", "image/webp"]);
const utapi = new UTApi();

const isUploadableFile = (value: unknown): value is File =>
	Boolean(value) &&
	typeof value === "object" &&
	typeof (value as File).arrayBuffer === "function" &&
	typeof (value as File).name === "string" &&
	typeof (value as File).size === "number" &&
	typeof (value as File).type === "string";

export const registerUploadRoutes = (app: Hono) => {
	app.on(["GET", "POST"], "/api/uploadthing", async (c) => {
		return uploadThingHandler(c.req.raw);
	});

	app.post("/player/wallet-proof", requirePlayerSession, async (c) => {
		const actor = getPlayerActor(c);
		const formData = await c.req.raw.formData();
		const file = formData.get("file");

		if (!isUploadableFile(file)) {
			throw badRequest("Screenshot file is required.");
		}

		if (!allowedProofTypes.has(file.type)) {
			throw badRequest("Screenshot must be a PNG, JPG, or WebP image.");
		}

		if (file.size > maxProofSize) {
			throw badRequest("Screenshot must be 4MB or smaller.");
		}

		let result;
		try {
			result = await utapi.uploadFiles(file);
		} catch (error) {
			logger.error("wallet_proof.upload_provider_error", {
				errorMessage: error instanceof Error ? error.message : "Unknown UploadThing failure",
				userId: actor.userId,
			});
			throw badRequest("Screenshot upload could not be completed. Please try again.");
		}

		if (result.error || !result.data) {
			logger.warn("wallet_proof.upload_rejected", {
				errorMessage: result.error?.message ?? "UploadThing returned no file",
				userId: actor.userId,
			});
			throw badRequest(result.error?.message ?? "Screenshot upload failed.");
		}

		const url = result.data.ufsUrl ?? result.data.url;
		await db.insert(walletProofUploads).values({
			key: result.data.key,
			url,
			userId: actor.userId,
		});

		return ok(c, {
			key: result.data.key,
			name: result.data.name,
			url,
		});
	});
};
