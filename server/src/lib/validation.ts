import type { Context } from "hono";
import { z } from "zod";

export const twoDigitNumberSchema = z
	.string()
	.regex(/^\d{2}$/, "Number must be two digits from 00 to 99");

export const threeDigitNumberSchema = z
	.string()
	.regex(/^\d{3}$/, "Number must be three digits from 000 to 999");

export const drawNumberSchema = z
	.string()
	.regex(/^\d{2,3}$/, "Number must be two or three digits");

export const positiveIntSchema = z.number().int().positive();

export const paginationQuerySchema = z.object({
	limit: z.coerce.number().int().min(1).max(100).optional(),
	offset: z.coerce.number().int().min(0).optional(),
});

export type PaginationQuery = z.infer<typeof paginationQuerySchema>;

export const parseJson = async <T extends z.ZodType>(c: Context, schema: T) => {
	const body = await c.req.json().catch(() => undefined);

	return schema.parse(body) as z.infer<T>;
};

export const parseQuery = <T extends z.ZodType>(c: Context, schema: T) => {
	return schema.parse(c.req.query()) as z.infer<T>;
};
