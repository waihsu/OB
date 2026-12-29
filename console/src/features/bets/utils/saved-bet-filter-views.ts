import type { SavedBetFilterView } from "../types";

const SAVED_BET_FILTER_VIEWS_KEY = "ob.bets-filter-views";

export const loadSavedBetFilterViews = (): SavedBetFilterView[] => {
	if (typeof window === "undefined") {
		return [];
	}

	try {
		const raw = window.localStorage.getItem(SAVED_BET_FILTER_VIEWS_KEY);
		return raw ? (JSON.parse(raw) as SavedBetFilterView[]) : [];
	} catch {
		return [];
	}
};

export const saveBetFilterViews = (views: SavedBetFilterView[]) => {
	if (typeof window === "undefined") {
		return;
	}

	try {
		window.localStorage.setItem(
			SAVED_BET_FILTER_VIEWS_KEY,
			JSON.stringify(views),
		);
	} catch {
		// localStorage can be unavailable in private or restricted contexts.
	}
};
