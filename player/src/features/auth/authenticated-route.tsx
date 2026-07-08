import { Navigate, useRouterState } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Loader2 } from "lucide-react";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { authClient } from "@/entities/auth/auth-client";
import { operationsApi } from "@/entities/operations/api";
import { ApiError } from "@/shared/api/http";
import { queryKeys } from "@/shared/api/query-keys";
import { usePlayerEventStream } from "@/shared/realtime/use-player-event-stream";
import { PlayerLayout } from "@/app/layouts/player-layout";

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
	const session = authClient.useSession();
	const { t } = useTranslation();
	const player = useQuery({
		enabled: Boolean(session.data?.user?.emailVerified),
		queryFn: operationsApi.getMe,
		queryKey: queryKeys.me(),
		retry: false,
	});

	usePlayerEventStream(Boolean(session.data?.user && player.data));

	if (
		session.isPending ||
		(session.data?.user?.emailVerified && player.isPending)
	) {
		return (
			<div className="flex min-h-screen items-center justify-center bg-background">
				<div className="flex items-center gap-3 text-sm text-muted-foreground">
					<Loader2 className="size-4 animate-spin" />
					<span>{t("auth.loadingAccount")}</span>
				</div>
			</div>
		);
	}

	if (!session.data?.user) {
		return <Navigate search={{ redirect: pathname }} to="/login" />;
	}

	if (!session.data.user.emailVerified) {
		return (
			<Navigate
				search={{
					email: session.data.user.email,
					error: undefined,
					redirect: pathname,
					status: undefined,
				}}
				to="/verify-email"
			/>
		);
	}

	if (
		player.isError &&
		player.error instanceof ApiError &&
		(player.error.status === 401 || player.error.status === 403)
	) {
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
