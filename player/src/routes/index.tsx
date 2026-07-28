import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { AppLoadingShell } from "@/app/app-loading-shell";
import { AuthenticatedRoute } from "@/features/auth/authenticated-route";
import { GuestHomePage } from "@/features/guest/guest-home-page";
import { HomePage } from "@/features/home/home-page";
import { operationsApi } from "@/entities/operations/api";
import { ApiError } from "@/shared/api/http";
import { queryKeys } from "@/shared/api/query-keys";

export const Route = createFileRoute("/")({
	component: Index,
});

function Index() {
	const player = useQuery({ queryFn: operationsApi.getMe, queryKey: queryKeys.me(), retry: false });

	if (player.isPending) return <AppLoadingShell label="Loading market…" />;
	if (player.error instanceof ApiError && (player.error.status === 401 || player.error.status === 403)) return <GuestHomePage />;
	if (player.isError || !player.data) return <GuestHomePage />;

	return (
		<AuthenticatedRoute titleKey="pageTitles.home">
			<HomePage />
		</AuthenticatedRoute>
	);
}
