import { mkdir, stat } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";

const args = process.argv.slice(2);
const optionValue = (name, fallback) => {
	const index = args.indexOf(name);
	return index >= 0 ? args[index + 1] ?? fallback : fallback;
};
const baseUrl = optionValue("--base-url", "http://localhost:5173");
const outputDir = path.resolve(
	optionValue("--output", fileURLToPath(new URL("../screenshots/baseline", import.meta.url))),
);
const dashboardShouldFail = args.includes("--dashboard-error");
const viewports = [320, 390, 768, 1024, 1280, 1440].map((width) => ({
	height: width < 500 ? 844 : 900,
	width,
}));
const languages = ["my", "en"];
const routes = [
	{ path: "/", name: "home", authenticated: true },
	{ path: "/bet", name: "bet", authenticated: true },
	{ path: "/bets", name: "tickets", authenticated: true },
	{ path: "/wallet", name: "wallet", authenticated: true },
	{ path: "/draws", name: "results", authenticated: true },
	{ path: "/support", name: "support", authenticated: true },
	{ path: "/profile", name: "profile", authenticated: true },
	{ path: "/profile/details", name: "profile-details", authenticated: true },
	{ path: "/profile/security", name: "profile-security", authenticated: true },
	{ path: "/about", name: "about", authenticated: true },
	{ path: "/login", name: "login" },
	{ path: "/signup", name: "signup" },
	{ path: "/forgot-password", name: "forgot-password" },
	{ path: "/reset-password?token=baseline-token", name: "reset-password" },
	{ path: "/verify-email?email=player%40example.com", name: "verify-email" },
	{ path: "/terms", name: "terms" },
	{ path: "/privacy", name: "privacy" },
];
const routeStart = Number(optionValue("--start", 0));
const routeEnd = Number(optionValue("--end", routes.length));
const refreshExisting = args.includes("--refresh");

const now = new Date();
const iso = (offsetMs) => new Date(now.getTime() + offsetMs).toISOString();
const todayAt = (hour, minute = 0) => {
	const value = new Date();
	value.setUTCHours(hour - 6, minute, 0, 0);
	return value.toISOString();
};
const player = {
	email: "player@example.com",
	emailVerified: true,
	name: "မောင်မောင်",
	userId: "baseline-player",
	walletBalance: 125000,
};
const draws = [
	{
		id: "baseline-two-d-open",
		name: "Thai SET 12:01 PM",
		gameType: "two_d",
		status: "open",
		openAt: iso(-60 * 60 * 1000),
		closeAt: iso(4 * 60 * 60 * 1000),
		result: null,
		resultProposedAt: null,
		resultConfirmedAt: null,
		resultProposedByUserId: null,
		resultConfirmedByUserId: null,
		settledAt: null,
		createdAt: iso(-24 * 60 * 60 * 1000),
		updatedAt: now.toISOString(),
		createdByUserId: null,
	},
	{
		id: "baseline-three-d-open",
		name: "3D December Draw",
		gameType: "three_d",
		status: "open",
		openAt: iso(-60 * 60 * 1000),
		closeAt: iso(8 * 60 * 60 * 1000),
		result: null,
		resultProposedAt: null,
		resultConfirmedAt: null,
		resultProposedByUserId: null,
		resultConfirmedByUserId: null,
		settledAt: null,
		createdAt: iso(-24 * 60 * 60 * 1000),
		updatedAt: now.toISOString(),
		createdByUserId: null,
	},
	{
		id: "baseline-two-d-result",
		name: "Thai SET Morning",
		gameType: "two_d",
		status: "settled",
		openAt: todayAt(9),
		closeAt: todayAt(12),
		result: "42",
		resultProposedAt: todayAt(12, 1),
		resultConfirmedAt: todayAt(12, 4),
		resultProposedByUserId: null,
		resultConfirmedByUserId: null,
		settledAt: todayAt(12, 5),
		createdAt: todayAt(8),
		updatedAt: todayAt(12, 5),
		createdByUserId: null,
	},
];
const bet = (id, number, status, drawId, createdAt = iso(-2 * 60 * 60 * 1000)) => ({
	id,
	userId: player.userId,
	drawId,
	number,
	amount: 1000,
	odds: 90,
	payout: status === "won" ? 90000 : 0,
	status,
	createdAt,
	updatedAt: createdAt,
	cancelledAt: null,
	cancelledByUserId: null,
	placedByUserId: player.userId,
});
const bets = [
	bet("baseline-bet-1", "27", "pending", draws[0].id),
	bet("baseline-bet-2", "64", "pending", draws[0].id),
	bet("baseline-bet-3", "42", "won", draws[2].id, todayAt(12, 10)),
];
const live = {
	live: { set: "1,432.78", time: "12:01:00", twod: "27", value: "1,432.78" },
	result: [{ open_time: "12:01:00", set: "1,432.78", twod: "27", value: "1,432.78" }],
};
const security = {
	email: player.email,
	emailVerified: true,
	hasPassword: true,
	linkedProviders: [],
	updatedAt: iso(-30 * 24 * 60 * 60 * 1000),
};
const sessions = [
	{
		id: "baseline-session-current",
		createdAt: iso(-3 * 24 * 60 * 60 * 1000),
		updatedAt: now.toISOString(),
		expiresAt: iso(7 * 24 * 60 * 60 * 1000),
		ipAddress: "192.0.2.10",
		userAgent: "Chrome on Windows",
		isCurrent: true,
	},
];
const walletRequests = [
	{
		id: "baseline-wallet-request",
		userId: player.userId,
		type: "deposit",
		amount: 25000,
		status: "pending",
		paymentMethod: "kpay",
		paymentAccountId: "baseline-payment-account",
		paymentAccountName: "OB Shop",
		paymentPhone: "09 123 456 789",
		paymentProofUrl: null,
		paymentReference: "KP-20261230-01",
		senderAccountName: "Maung Maung",
		senderPhone: "09 987 654 321",
		note: null,
		reviewNote: null,
		reviewedAt: null,
		reviewedByUserId: null,
		createdAt: iso(-45 * 60 * 1000),
		updatedAt: iso(-45 * 60 * 1000),
	},
];
const ledger = [
	{
		id: "baseline-ledger-entry",
		userId: player.userId,
		type: "bet_placed",
		amount: -1000,
		balanceAfter: 125000,
		referenceType: "bet",
		referenceId: bets[0].id,
		note: null,
		createdAt: iso(-2 * 60 * 60 * 1000),
		createdByUserId: player.userId,
	},
];
const supportChat = {
	thread: {
		id: "baseline-support-thread",
		playerUserId: player.userId,
		status: "open",
		subject: "Account support",
		createdAt: iso(-3 * 60 * 60 * 1000),
		updatedAt: iso(-20 * 60 * 1000),
		lastMessageAt: iso(-20 * 60 * 1000),
	},
	messages: [
		{
			id: "baseline-support-message",
			threadId: "baseline-support-thread",
			senderKind: "admin",
		senderUserId: null,
		senderName: "OB Support",
		body: "မင်္ဂလာပါ။ ဘာကူညီပေးရမလဲ။",
		createdAt: iso(-20 * 60 * 1000),
		},
	],
};
const envelope = (data) => ({ ok: true, data });
const responseHeaders = {
	"access-control-allow-credentials": "true",
	"access-control-allow-origin": baseUrl,
	"content-type": "application/json",
};

function mockApi(url) {
	const { pathname } = new URL(url);
	if (pathname.endsWith("/api/player/auth/get-session")) return null;
	if (pathname === "/player/me") return player;
	if (pathname === "/player/dashboard") {
		return {
			player,
			draws,
			pendingBets: bets.filter((item) => item.status === "pending"),
			recentBets: bets,
			summary: { pendingStake: 2000, potentialPayout: 180000, todayTicketCount: 3, wonTicketCount: 1 },
			thaiStockLive: live,
		};
	}
	if (pathname === "/player/thai-stock/live") return live;
	if (pathname === "/player/draws") return draws;
	if (pathname === "/player/bets") return bets;
	if (pathname === "/player/bet-limits/active/two_d") {
		return { id: null, gameType: "two_d", isActive: true, minBet: 100, maxBet: 100000, perNumberCap: 50000, defaultOdds: 90, createdAt: null, updatedAt: null };
	}
	if (pathname === "/player/bet-limits/active/three_d") {
		return { id: null, gameType: "three_d", isActive: true, minBet: 100, maxBet: 100000, perNumberCap: 50000, defaultOdds: 900, createdAt: null, updatedAt: null };
	}
	if (pathname === "/player/bet-limits/numbers/batch") return [];
	if (pathname.startsWith("/player/bet-limits/numbers/")) {
		return { id: null, number: pathname.split("/").at(-1), isActive: true, isBlocked: false, pendingStake: 0, remainingStake: 50000, createdAt: null, updatedAt: null };
	}
	if (pathname === "/player/wallet-requests") return walletRequests;
	if (pathname === "/player/ledger") return ledger;
	if (pathname === "/player/wallet-limits") {
		return { depositMin: 1000, depositMax: 1000000, depositDailyMax: 5000000, withdrawalMin: 1000, withdrawalMax: 1000000, withdrawalDailyMax: 5000000, betCancelFeePercent: 0 };
	}
	if (pathname === "/player/payment-accounts") {
		return { accounts: [
			{ id: "baseline-payment-account", method: "kpay", label: "KBZPay", accountName: "OB Shop", phone: "09 123 456 789", instructions: "ထည့်သွင်းငွေကို အကောင့်သို့ လွှဲပါ။", enabled: true },
			{ id: "baseline-wave-account", method: "wavepay", label: "WavePay", accountName: "OB Shop", phone: "09 123 456 789", instructions: "ငွေလွှဲပြီး အထောက်အထားတင်ပါ။", enabled: true },
		] };
	}
	if (pathname === "/player/me/security") return security;
	if (pathname === "/player/me/sessions") return sessions;
	if (pathname === "/player/support-chat") return supportChat;
	return {};
}

await mkdir(outputDir, { recursive: true });
const browser = await chromium.launch({ channel: "chrome", headless: true });
try {
	for (const route of routes.slice(routeStart, routeEnd)) {
		for (const language of languages) {
			for (const viewport of viewports) {
				const prefix = path.join(outputDir, `${route.name}-${language}-${viewport.width}`);
				const viewportPath = `${prefix}-viewport.png`;
				const fullPath = `${prefix}-full.png`;
				const screenshotIsComplete = async (filePath) =>
					await stat(filePath).then((file) => file.size >= 5000, () => false);
				if (
					!refreshExisting &&
					(await screenshotIsComplete(viewportPath)) &&
					(await screenshotIsComplete(fullPath))
				) {
					continue;
				}
				const context = await browser.newContext({ viewport });
				await context.addInitScript(({ language }) => {
					localStorage.setItem("ob-player-language", language);
					localStorage.setItem("ob-player-theme", "dark");
				}, { language });
				await context.route("**/*", async (requestRoute) => {
					const request = requestRoute.request();
					if (request.method() === "OPTIONS") {
						await requestRoute.fulfill({ status: 204, headers: responseHeaders });
						return;
					}
					const url = request.url();
					if (new URL(url).port !== "3000") {
						await requestRoute.continue();
						return;
					}
					if (dashboardShouldFail && new URL(url).pathname === "/player/dashboard") {
						await requestRoute.fulfill({
							status: 503,
							headers: responseHeaders,
							body: JSON.stringify({
								ok: false,
								error: { code: "FEED_UNAVAILABLE", message: "Dashboard feed unavailable" },
							}),
						});
						return;
					}
					const data = mockApi(url);
					await requestRoute.fulfill({
						status: 200,
						headers: responseHeaders,
						body: JSON.stringify(url.includes("/api/player/auth/") ? data : envelope(data)),
					});
				});
				const page = await context.newPage();
				await page.goto(`${baseUrl}${route.path}`, { waitUntil: "domcontentloaded" });
				await page.locator(route.authenticated ? ".player-app-shell" : route.name === "terms" || route.name === "privacy" ? "main" : ".auth-shell").waitFor({ state: "visible", timeout: 15000 });
				if (route.name === "home") {
					await page.locator(".ob-home-page-heading, .home-dashboard-error").waitFor({ state: "visible", timeout: 15000 });
				}
				await page.evaluate(() => document.fonts.ready);
				await page.waitForTimeout(100);
				await page.screenshot({ path: viewportPath, animations: "disabled" });
				const scrollHeight = await page.evaluate(() => document.documentElement.scrollHeight);
				for (let y = 0; y < scrollHeight; y += Math.max(viewport.height * 0.75, 300)) {
					await page.evaluate((top) => window.scrollTo(0, top), y);
					await page.waitForTimeout(90);
				}
				await page.waitForTimeout(350);
				await page.evaluate(() => window.scrollTo(0, 0));
				await page.waitForTimeout(100);
				await page.screenshot({ path: fullPath, fullPage: true, animations: "disabled" });
				await context.close();
				console.log(`captured ${route.name} ${language} ${viewport.width}`);
			}
		}
	}
} finally {
	await browser.close();
}
