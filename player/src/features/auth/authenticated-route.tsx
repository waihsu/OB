import { Navigate, useRouterState } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Loader2 } from "lucide-react";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { authClient } from "@/entities/auth/auth-client";
import { operationsApi } from "@/entities/operations/api";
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

	if (player.isError || !player.data) {
		return <Navigate search={{ redirect: pathname }} to="/login" />;
	}

	return (
		<PlayerLayout player={player.data} title={titleKey ? t(titleKey) : title}>
			{children}
		</PlayerLayout>
	);
}
