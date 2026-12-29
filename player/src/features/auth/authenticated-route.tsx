import { Navigate, useRouterState } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { operationsApi } from "@/entities/operations/api";
import { ApiError } from "@/shared/api/http";
import { queryKeys } from "@/shared/api/query-keys";
import { usePlayerEventStream } from "@/shared/realtime/use-player-event-stream";
import { PlayerLayout } from "@/app/layouts/player-layout";
import { AppLoadingShell } from "@/app/app-loading-shell";

export function AuthenticatedRoute({
	children,
	title,
	titleKey,
}: {
	children: ReactNode;
	title?: string;
	titleKey?: string;
}) {
	const pathname = useRouterState({ select: (state) => state.location.pathname });
	const { t } = useTranslation();
	const player = useQuery({
		queryFn: operationsApi.getMe,
		queryKey: queryKeys.me(),
		retry: false,
	});

	usePlayerEventStream(Boolean(player.data));

	if (player.isPending) {
		return <AppLoadingShell label={t("auth.loadingAccount")} />;
	}

	if (player.data && !player.data.emailVerified) {
		return (
			<Navigate
				search={{
					email: player.data.email,
					error: undefined,
					redirect: pathname,
					status: undefined,
				}}
				to="/verify-email"
			/>
		);
	}

	if (player.error instanceof ApiError && (player.error.status === 401 || player.error.status === 403)) {
		return <Navigate search={{ redirect: pathname }} to="/login" />;
	}

	if (player.isError || !player.data) {
		return (
			<div className="flex min-h-screen items-center justify-center bg-background px-4">
				<div className="premium-system-card max-w-sm p-5 text-center">
					<div className="type-title-sm font-semibold text-foreground">
						{t("auth.accountLoadFailed")}
					</div>
					<p className="mt-2 text-sm text-muted-foreground">
						{t("auth.accountLoadFailedDescription")}
					</p>
					<Button
						className="mt-4"
						onClick={() => void player.refetch()}
						type="button"
					>
						{t("auth.retry")}
					</Button>
				</div>
			</div>
		);
	}

	return (
		<PlayerLayout player={player.data} title={titleKey ? t(titleKey) : title}>
			{children}
		</PlayerLayout>
	);
}
