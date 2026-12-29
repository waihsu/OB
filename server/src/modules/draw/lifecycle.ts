import { syncThaiStockDraws } from "../thai-stock/service";
import { closeExpiredOpenDraws } from "./service";

/**
 * The scheduled market lifecycle. Each underlying command is idempotent, so
 * Cloudflare Cron's at-least-once delivery cannot double-close a draw. Settlement
 * is deliberately operator-driven while the product is in controlled release.
 * Keep this orchestration out of HTTP GET handlers.
 */
export const runScheduledDrawLifecycle = async (now = new Date()) => {
	const closedDraws = await closeExpiredOpenDraws(now);
	const thaiStockSync = await syncThaiStockDraws();

	return {
		closedDraws,
		settlements: [] as Array<{ id: string; settled: boolean }>,
		thaiStockSync,
	};
};
