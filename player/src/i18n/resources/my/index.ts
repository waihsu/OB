import { auth } from "./auth";
import { about } from "./about";
import { bets } from "./bets";
import { common } from "./common";
import { draws } from "./draws";
import { home } from "./home";
import { legal } from "./legal";
import { layout } from "./layout";
import { profile } from "./profile";
import { support } from "./support";
import { wallet } from "./wallet";

export const my = {
	...common,
	...auth,
	...about,
	...bets,
	...draws,
	...home,
	...legal,
	...layout,
	...profile,
	...support,
	...wallet,
} as const;
