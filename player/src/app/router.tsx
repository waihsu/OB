import { createRouter } from "@tanstack/react-router";
import { routeTree } from "@/routeTree.gen";
import { RouterErrorComponent } from "./router-error-component";
import {
	isRecoverableStaleBuildError,
	reloadForFreshBuild,
} from "./stale-build-recovery";

export const router = createRouter({
	routeTree,
	defaultErrorComponent: RouterErrorComponent,
	defaultOnCatch: (error) => {
		if (isRecoverableStaleBuildError(error)) {
			reloadForFreshBuild();
		}
	},
});

declare module "@tanstack/react-router" {
	interface Register {
		router: typeof router;
	}
}
