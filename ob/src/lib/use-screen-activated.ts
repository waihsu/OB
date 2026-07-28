import { useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";

/**
 * Native tabs can mount inactive screens ahead of time. Delay their first
 * query until the player actually visits the screen, then let React Query
 * keep the cached data fresh normally.
 */
export const useScreenActivated = () => {
	const [hasBeenFocused, setHasBeenFocused] = useState(false);

	useFocusEffect(useCallback(() => {
		setHasBeenFocused(true);
	}, []));

	return hasBeenFocused;
};
