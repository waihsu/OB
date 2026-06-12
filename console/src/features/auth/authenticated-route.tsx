import { Navigate, useRouterState } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Loader2, ShieldAlert } from "lucide-react";
import type { ReactNode } from "react";
import { authClient } from "@/entities/auth/auth-client";
import { operationsApi } from "@/entities/operations/api";
import { queryKeys } from "@/shared/api/query-keys";
import { useAdminEventStream } from "@/shared/realtime/use-admin-event-stream";
import { AdminLayout } from "@/app/layouts/admin-layout";

export function AuthenticatedRoute({
	children,
	title,
}: {
	children: ReactNode;
	title?: string;
}) {
	const pathname = useRouterState({ select: (state) => state.location.pathname });
	const session = authClient.useSession();
	const profile = useQuery({
		enabled: Boolean(session.data?.user),
		queryFn: operationsApi.getMe,
		queryKey: queryKeys.me(),
		retry: false,
	});

	useAdminEventStream(Boolean(session.data?.user && profile.data));

	if (session.isPending || (session.data?.user && profile.isPending)) {
		return (
			<div className="flex min-h-screen items-center justify-center bg-background">
				<div className="flex items-center gap-3 text-sm text-muted-foreground">
					<Loader2 className="size-4 animate-spin" />
					<span>Loading session</span>
				</div>
			</div>
		);
	}

	if (!session.data?.user) {
		return <Navigate search={{ redirect: pathname }} to="/login" />;
	}

	if (profile.isError) {
		return (
			<div className="flex min-h-screen items-center justify-center bg-background px-4">
				<div className="w-full max-w-md rounded-md border bg-card p-5">
					<div className="flex items-center gap-3">
						<div className="flex size-10 items-center justify-center rounded-md bg-destructive/10 text-destructive">
							<ShieldAlert className="size-5" />
						</div>
						<div>
							<h1 className="font-semibold">Admin access required</h1>
							<p className="mt-1 text-sm text-muted-foreground">
								Your account needs an active admin profile before it can use the
								console.
							</p>
						</div>
					</div>
				</div>
			</div>
		);
	}

	return (
		<AdminLayout profile={profile.data} title={title} user={session.data.user}>
			{children}
		</AdminLayout>
	);
}
