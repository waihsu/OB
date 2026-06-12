import {
	createRouteHandler,
	createUploadthing,
	type FileRouter,
	UploadThingError,
} from "uploadthing/server";
import { getSessionFromHeaders, playerAuthScope } from "../auth/session";

const f = createUploadthing();

export const uploadRouter = {
	walletProofUploader: f({
		image: {
			maxFileCount: 1,
			maxFileSize: "4MB",
		},
	}, {
		awaitServerData: false,
	})
		.middleware(async ({ req }) => {
			const session = await getSessionFromHeaders(req.headers, playerAuthScope);

			if (!session?.user?.id) {
				throw new UploadThingError({
					code: "FORBIDDEN",
					message: "Authentication required",
				});
			}

			return {
				userId: session.user.id,
			};
		})
		.onUploadComplete(({ file, metadata }) => {
			return {
				key: file.key,
				name: file.name,
				uploadedByUserId: metadata.userId,
				url: file.ufsUrl,
			};
		}),
} satisfies FileRouter;

export type WalletProofFileRouter = typeof uploadRouter;

export const uploadThingHandler = createRouteHandler({
	router: uploadRouter,
	config: {
		callbackUrl: process.env.UPLOADTHING_CALLBACK_URL,
	},
});
