import type { Bet, DrawStatus } from "@/entities/operations/types";
import { useTranslation } from "react-i18next";
import { statusClass } from "../utils/home-status";

export function StatusBadge({ status }: { status: DrawStatus | Bet["status"] }) {
	const { t } = useTranslation();

	return (
		<span className={`status-pill capitalize ${statusClass[status]}`}>
			{t(`home.status.${status}`)}
		</span>
	);
}
