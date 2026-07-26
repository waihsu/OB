import { syncThaiStockDraws } from "../thai-stock/service";
import { autoSettleResultedDraws, closeExpiredOpenDraws } from "./service";

/**
 * The scheduled market lifecycle. Each underlying command is idempotent, so
 * Cloudflare Cron's at-least-once delivery cannot double-close or double-settle
 * a draw. Keep this orchestration out of HTTP GET handlers.
 */
export const runScheduledDrawLifecycle = async (now = new Date()) => {
	const closedDraws = await closeExpiredOpenDraws(now);
	const thaiStockSync = await syncThaiStockDraws();
	const settlements = await autoSettleResultedDraws();

	return {
		closedDraws,
		settlements,
		thaiStockSync,
	};
};
