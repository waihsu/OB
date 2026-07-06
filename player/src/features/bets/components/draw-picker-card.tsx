import { CalendarClock, RefreshCcw } from "lucide-react";
import { useTranslation } from "react-i18next";
import { EmptyState, SegmentedControl } from "@/components/premium";
import { Button } from "@/components/ui/button";
import type { Draw, DrawGameType } from "@/entities/operations/types";
import { DrawPickerSkeleton } from "./skeletons";
import { StatusBadge } from "./status-badge";
import { formatAmount, formatDateTime, getResultTime } from "../utils/bet-formatters";

const formatDrawSelectLabel = (draw: Draw, closesLabel: string) => {
	const gameType = draw.gameType === "three_d" ? "3D" : "2D";
	const drawTime = new Intl.DateTimeFormat("en", {
		hour: "2-digit",
		minute: "2-digit",
	}).format(new Date(draw.openAt));
	const closeTime = new Intl.DateTimeFormat("en", {
		hour: "2-digit",
		minute: "2-digit",
	}).format(new Date(draw.closeAt));

	return `${gameType} · ${drawTime} · ${closesLabel} ${closeTime}`;
};

export function DrawPickerCard({
	isBusy,
	limits,
	onRefresh,
	onSelectedGameTypeChange,
	onSelectedDrawChange,
	openDraws,
	openDrawCounts,
	selectedDraw,
	selectedDrawId,
	selectedGameType,
}: {
	isBusy: boolean;
	limits?: { maxBet: number; minBet: number };
	onRefresh: () => void;
	onSelectedGameTypeChange: (gameType: DrawGameType) => void;
	onSelectedDrawChange: (drawId: string) => void;
	openDraws: Draw[];
	openDrawCounts: Record<DrawGameType, number>;
	selectedDraw?: Draw;
	selectedDrawId: string;
	selectedGameType: DrawGameType;
}) {
	const { t } = useTranslation();

	return (
		<>
			<div className="grid gap-3 md:grid-cols-[minmax(0,1fr)_180px]">
				<div className="min-w-0 space-y-3">
					<SegmentedControl
						layoutId="bet-game-type-active"
						onChange={onSelectedGameTypeChange}
						options={(["two_d", "three_d"] as const).map((gameType) => ({
							badge: <span className="numeric">{openDrawCounts[gameType]}</span>,
							label: gameType === "three_d" ? "3D" : "2D",
							value: gameType,
						}))}
						value={selectedGameType}
					/>

					<label className="block min-w-0 space-y-2">
						<span className="text-sm font-medium">
							{selectedGameType === "three_d"
								? t("bets.drawPicker.openDraw3d")
								: t("bets.drawPicker.openDraw2d")}
						</span>
						<select
							className="input-premium min-w-0 truncate"
							disabled={openDraws.length === 0 || isBusy}
							onChange={(event) => onSelectedDrawChange(event.target.value)}
							value={selectedDrawId}
						>
							<option value="">
								{openDraws.length === 0
									? t("bets.drawPicker.noDraw")
									: t("bets.drawPicker.selectDraw")}
							</option>
							{openDraws.map((draw) => (
								<option key={draw.id} value={draw.id}>
									{formatDrawSelectLabel(draw, t("bets.drawPicker.closesLower"))}
								</option>
							))}
						</select>
					</label>
				</div>
				<Button
					aria-busy={isBusy}
					className="self-end"
					disabled={isBusy}
					onClick={onRefresh}
					type="button"
					variant="outline"
				>
					<RefreshCcw className={["size-4", isBusy ? "animate-spin" : ""].join(" ")} />
					<span>{t("bets.actions.refresh")}</span>
				</Button>
			</div>
			{isBusy && !selectedDraw ? (
				<DrawPickerSkeleton />
			) : selectedDraw ? (
				<div className="premium-panel mt-4 p-3 sm:p-4">
					<div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
						<div>
							<div className="flex flex-wrap items-center gap-2">
								<span className="draw-game-badge">
									{selectedDraw.gameType === "three_d" ? "3D" : "2D"}
								</span>
								<span className="font-semibold">{selectedDraw.name}</span>
							</div>
							<div className="mt-2 grid gap-2 text-sm text-muted-foreground md:grid-cols-3">
								<div className="draw-info-card">
									<span className="block text-xs">{t("bets.drawPicker.range")}</span>
									<strong className="numeric mt-1 block text-foreground">
										{selectedDraw.gameType === "three_d" ? "000-999" : "00-99"}
									</strong>
								</div>
								<div className="draw-info-card">
									<span className="block text-xs">{t("bets.drawPicker.closes")}</span>
									<strong className="mt-1 block text-foreground">
										{formatDateTime(selectedDraw.closeAt)}
									</strong>
								</div>
								<div className="draw-info-card">
									<span className="block text-xs">{t("bets.drawPicker.result")}</span>
									<strong className="mt-1 block text-foreground">
										{formatDateTime(getResultTime(selectedDraw))}
									</strong>
								</div>
							</div>
						</div>
						<div className="flex flex-wrap items-center gap-2">
							<StatusBadge closeAt={selectedDraw.closeAt} status={selectedDraw.status} />
							<span className="text-sm text-muted-foreground">
								{t("bets.drawPicker.min")} {formatAmount(limits?.minBet)} /{" "}
								{t("bets.drawPicker.max")} {formatAmount(limits?.maxBet)}
							</span>
						</div>
					</div>
				</div>
			) : (
				<EmptyState
					className="mt-4"
					description={t("bets.drawPicker.noOpenDrawDescription")}
					icon={CalendarClock}
					title={t("bets.drawPicker.noOpenDraw")}
				/>
			)}
		</>
	);
}
