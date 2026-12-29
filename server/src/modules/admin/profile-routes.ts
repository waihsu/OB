import type { Hono } from "hono";
import { z } from "zod";
import { ok } from "../../http/response";
import { paginationQuerySchema, parseJson, parseQuery } from "../../lib/validation";
import { requirePermission } from "./middleware";
import { getActor } from "./utils";
import {
	createUser,
	getCurrentProfile,
	getUserById,
	listProfiles,
	listUsers,
	verifyUserEmail,
	upsertProfile,
} from "./profile-service";

const profileUpsertSchema = z.object({
	role: z.enum(["admin", "operator", "viewer"]),
	status: z.enum(["active", "inactive", "suspended"]),
});

const userCreateSchema = z.object({
	email: z.email().transform((email) => email.trim().toLowerCase()),
	emailVerified: z.boolean().optional().default(false),
	name: z.string().trim().min(1).max(120),
	password: z.string().min(8).max(120),
});

const profileQuerySchema = paginationQuerySchema.extend({
	role: z.enum(["admin", "operator", "viewer"]).optional(),
	search: z.string().optional(),
	status: z.enum(["active", "inactive", "suspended"]).optional(),
});

export const registerProfileRoutes = (app: Hono) => {
	app.get("/admin/me", requirePermission("profile.read"), async (c) => {
		const actor = getActor(c);

		return ok(c, await getCurrentProfile(actor.userId));
	});

	app.get("/admin/profiles", requirePermission("profile.write"), async (c) => {
		const query = parseQuery(c, profileQuerySchema);
		return ok(c, await listProfiles(query));
	});

	app.get("/admin/users", requirePermission("profile.write"), async (c) => {
		const query = parseQuery(c, profileQuerySchema);
		return ok(c, await listUsers(query));
	});

	app.get("/admin/users/:userId", requirePermission("profile.write"), async (c) => {
		return ok(c, await getUserById(c.req.param("userId")));
	});

	app.post("/admin/users/:userId/verify-email", requirePermission("profile.write"), async (c) => {
		const actor = getActor(c);
		return ok(
			c,
			await verifyUserEmail(c.req.param("userId"), {
				actorUserId: actor.userId,
				ipAddress: c.req.header("x-forwarded-for"),
				userAgent: c.req.header("user-agent"),
			}),
		);
	});

	app.post("/admin/users", requirePermission("profile.write"), async (c) => {
		const actor = getActor(c);
		const body = await parseJson(c, userCreateSchema);
		const createdUser = await createUser(body, {
			actorUserId: actor.userId,
			ipAddress: c.req.header("x-forwarded-for"),
			userAgent: c.req.header("user-agent"),
		});

		return ok(c, createdUser, 201);
	});

	app.put("/admin/profiles/:userId", requirePermission("profile.write"), async (c) => {
		const actor = getActor(c);
		const body = await parseJson(c, profileUpsertSchema);
		const profile = await upsertProfile(
			{
				role: body.role,
				status: body.status,
				userId: c.req.param("userId"),
			},
			{
				actorUserId: actor.userId,
				ipAddress: c.req.header("x-forwarded-for"),
				userAgent: c.req.header("user-agent"),
			},
		);

		return ok(c, profile);
	});
};
