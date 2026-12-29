import { Component, type ReactNode } from "react";
import {
	isRecoverableStaleBuildError,
	reloadForFreshBuild,
} from "./stale-build-recovery";

type AppErrorBoundaryState = {
	error: Error | null;
};

export class AppErrorBoundary extends Component<
	{ children: ReactNode },
	AppErrorBoundaryState
> {
	state: AppErrorBoundaryState = { error: null };

	static getDerivedStateFromError(error: Error) {
		return { error };
	}

	componentDidCatch(error: Error) {
		if (isRecoverableStaleBuildError(error)) {
			reloadForFreshBuild();
		}
	}

	render() {
		if (!this.state.error) {
			return this.props.children;
		}

		const canRecover = isRecoverableStaleBuildError(this.state.error);

		return (
			<div className="grid min-h-screen place-items-center bg-background px-5 text-foreground">
				<div className="premium-card w-full max-w-md p-6 text-center">
					<h1 className="mt-2 text-2xl font-bold">
						{canRecover ? "App update ရှိနေပါတယ်" : "Something went wrong"}
					</h1>
					<p className="mt-2 text-sm text-muted-foreground">
						{canRecover
							? "Version အသစ်ကိုတင်ဖို့ page ကိုတစ်ကြိမ် refresh လုပ်ပါ။"
							: "Please refresh the page and try again."}
					</p>
					<button
						className="mt-5 inline-flex min-h-11 w-full items-center justify-center rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground"
						onClick={() => {
							if (!reloadForFreshBuild({ force: true })) {
								window.location.reload();
							}
						}}
						type="button"
					>
						Refresh
					</button>
				</div>
			</div>
		);
	}
}
