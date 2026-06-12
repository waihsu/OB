import { and, desc, eq } from "drizzle-orm";
import { db } from "../../database/postgres";
import { betNumberLimits } from "../../database/schema/domain";
import { createId } from "../../lib/ids";
import { writeAuditLog } from "../audit/service";
import { publishPlayerResources } from "../player/events";
import { notFound } from "../../lib/errors";

type RequestMeta = {
    actorUserId: string;
    ipAddress?: string | null;
    userAgent?: string | null;
};

export const getActiveNumberLimit = async (number: string) => {
    const [limit] = await db
        .select()
        .from(betNumberLimits)
        .where(and(eq(betNumberLimits.number, number), eq(betNumberLimits.isActive, true)))
        .orderBy(desc(betNumberLimits.updatedAt))
        .limit(1);

    return (
        limit ?? {
            createdAt: null,
            id: null,
            isActive: true,
            maxBet: null,
            number,
            perNumberCap: null,
            updatedAt: null,
        }
    );
};

export const upsertActiveNumberLimit = async (
    number: string,
    input: { maxBet?: number | null; perNumberCap?: number | null },
    meta: RequestMeta,
) => {
    const result = await db.transaction(async (tx) => {
        // Deactivate any existing active rows for this number
        await tx
            .update(betNumberLimits)
            .set({ isActive: false, updatedAt: new Date() })
            .where(eq(betNumberLimits.number, number));

        const [limit] = await tx
            .insert(betNumberLimits)
            .values({
                id: createId(),
                number,
                maxBet: input.maxBet ?? null,
                perNumberCap: input.perNumberCap ?? null,
                isActive: true,
            })
            .returning();

        if (!limit) {
            throw notFound("Per-number limit could not be saved");
        }

        await writeAuditLog({
            action: "bet.number_limit.update",
            actorUserId: meta.actorUserId,
            entityId: limit.id,
            entityType: "bet_number_limit",
            ipAddress: meta.ipAddress,
            metadata: { number, ...input },
            userAgent: meta.userAgent,
        }, tx);

        return limit;
    });

    publishPlayerResources(["betLimit"]);

    return result;
};
