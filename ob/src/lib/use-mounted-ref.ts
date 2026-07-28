import { useEffect, useRef } from "react";

/** Prevent async event handlers from updating a screen after navigation unmounts it. */
export const useMountedRef = () => {
	const mountedRef = useRef(false);

	useEffect(() => {
		mountedRef.current = true;
		return () => {
			mountedRef.current = false;
		};
	}, []);

	return mountedRef;
};
