import { createFileRoute } from "@tanstack/react-router";
import { AuthenticatedRoute } from "@/features/auth/authenticated-route";
import { DailyReportPage } from "@/features/reports/daily-report-page";

export const Route = createFileRoute("/reports")({
	component: ReportsRoute,
});

function ReportsRoute() {
	return (
		<AuthenticatedRoute title="Reports">
			<DailyReportPage />
		</AuthenticatedRoute>
	);
}
