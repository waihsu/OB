import { auth } from "./auth";
import { bets } from "./bets";
import { common } from "./common";
import { home } from "./home";
import { layout } from "./layout";

export const en = {
	...common,
	...auth,
	...bets,
	...home,
	...layout,
} as const;
