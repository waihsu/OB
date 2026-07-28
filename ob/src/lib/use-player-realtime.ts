import { useFocusEffect } from "expo-router";
import { useCallback, useMemo, useRef } from "react";
import {
	subscribePlayerRealtime,
	type PlayerRealtimeResource,
} from "./realtime";

export const usePlayerRealtimeResources = (
	resources: readonly PlayerRealtimeResource[],
	onUpdate: () => void,
) => {
	const refreshTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
	const resourceKey = resources.join("|");
	const resourceSet = useMemo(
		() => new Set(resourceKey.split("|") as PlayerRealtimeResource[]),
		[resourceKey],
	);

	useFocusEffect(useCallback(() => {
		const scheduleRefresh = () => {
			if (refreshTimer.current) return;
			refreshTimer.current = setTimeout(() => {
				refreshTimer.current = null;
				onUpdate();
			}, 400);
		};

		const unsubscribe = subscribePlayerRealtime((event) => {
			if (event.resources.some((resource) => resourceSet.has(resource))) scheduleRefresh();
		});

		return () => {
			unsubscribe();
			if (refreshTimer.current) clearTimeout(refreshTimer.current);
			refreshTimer.current = null;
		};
	}, [onUpdate, resourceSet]));
};
