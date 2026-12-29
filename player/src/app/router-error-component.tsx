import { useEffect } from "react";
import type { ErrorComponentProps } from "@tanstack/react-router";
import {
	isRecoverableStaleBuildError,
	reloadForFreshBuild,
} from "./stale-build-recovery";

export function RouterErrorComponent({
	error,
	reset,
}: ErrorComponentProps<Error>) {
	const canRecover = isRecoverableStaleBuildError(error);

	useEffect(() => {
		if (canRecover) {
			reloadForFreshBuild();
		}
	}, [canRecover]);

	const handleRefresh = () => {
		if (!reloadForFreshBuild({ force: true })) {
			window.location.reload();
		}
	};

	return (
		<div className="grid min-h-screen place-items-center bg-background px-5 text-foreground">
			<div className="premium-card w-full max-w-md p-6 text-center">
				<h1 className="mt-2 text-2xl font-bold">
					{canRecover ? "App update ရှိနေပါတယ်" : "Something went wrong"}
				</h1>
				<p className="mt-2 text-sm text-muted-foreground">
					{canRecover
						? "Version အသစ်ကိုတင်ဖို့ page ကိုတစ်ကြိမ် refresh လုပ်နေပါတယ်။"
						: "Please refresh the page and try again."}
				</p>
				<div className="mt-5 grid gap-2">
					<button
						className="inline-flex min-h-11 w-full items-center justify-center rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground"
						onClick={handleRefresh}
						type="button"
					>
						Refresh
					</button>
					{canRecover ? null : (
						<button
							className="inline-flex min-h-11 w-full items-center justify-center rounded-lg border border-border bg-card px-4 text-sm font-semibold text-foreground"
							onClick={reset}
							type="button"
						>
							Try again
						</button>
					)}
				</div>
			</div>
		</div>
	);
}
