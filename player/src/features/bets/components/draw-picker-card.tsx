import { CalendarClock, RefreshCcw } from "lucide-react";
import { useTranslation } from "react-i18next";
import { SegmentedControl } from "@/components/premium";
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
		timeZone: "Asia/Yangon",
	}).format(new Date(draw.openAt));
	const closeTime = new Intl.DateTimeFormat("en", {
		hour: "2-digit",
		minute: "2-digit",
		timeZone: "Asia/Yangon",
	}).format(new Date(draw.closeAt));

	return `${gameType} · ${drawTime} · ${closesLabel} ${closeTime}`;
};

export function DrawPickerCard({
	isBusy,
	isLoading,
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
	isLoading: boolean;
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
			<div className="bet-draw-picker-toolbar grid gap-3 md:grid-cols-[minmax(0,1fr)_auto]">
				<div className="min-w-0 space-y-2.5">
					<SegmentedControl
						className="max-w-3xl"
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
							disabled={openDraws.length === 0 || isBusy || isLoading}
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
				aria-busy={isBusy || isLoading}
					className="h-11 self-end md:min-w-40"
				disabled={isBusy || isLoading}
					onClick={onRefresh}
					type="button"
					variant="outline"
				>
					<RefreshCcw className={["size-4", isBusy || isLoading ? "animate-spin" : ""].join(" ")} />
					<span>{t("bets.actions.refresh")}</span>
				</Button>
			</div>
			{isLoading && !selectedDraw ? (
				<DrawPickerSkeleton />
			) : selectedDraw ? (
				<div className="premium-panel bet-draw-summary bet-draw-summary-product mt-3 p-3">
					<div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
						<div className="min-w-0">
							<div className="flex min-w-0 flex-wrap items-center gap-2">
								<span className="draw-game-badge shrink-0">
									{selectedDraw.gameType === "three_d" ? "3D" : "2D"}
								</span>
								<span className="truncate font-semibold">{selectedDraw.name}</span>
							</div>
						</div>
						<div className="grid min-w-0 flex-1 gap-2 sm:grid-cols-3 xl:max-w-2xl">
							<div className="draw-info-card draw-info-card-compact">
								<span>{t("bets.drawPicker.range")}</span>
								<strong className="numeric">
									{selectedDraw.gameType === "three_d" ? "000-999" : "00-99"}
								</strong>
							</div>
							<div className="draw-info-card draw-info-card-compact">
								<span>{t("bets.drawPicker.closes")}</span>
								<strong>{formatDateTime(selectedDraw.closeAt)}</strong>
							</div>
							<div className="draw-info-card draw-info-card-compact">
								<span>{t("bets.drawPicker.result")}</span>
								<strong>{formatDateTime(getResultTime(selectedDraw))}</strong>
							</div>
						</div>
						<div className="bet-draw-limit-strip flex shrink-0 flex-wrap items-center gap-2">
							<StatusBadge closeAt={selectedDraw.closeAt} status={selectedDraw.status} />
							<span className="text-sm text-muted-foreground">
								{t("bets.drawPicker.min")} {formatAmount(limits?.minBet)} /{" "}
								{t("bets.drawPicker.max")} {formatAmount(limits?.maxBet)}
							</span>
						</div>
					</div>
				</div>
			) : (
				<div className="draw-picker-compact-empty mt-3">
					<div className="draw-picker-compact-empty-icon">
						<CalendarClock className="size-5" />
					</div>
					<div className="min-w-0">
						<div className="font-semibold text-foreground">
							{t("bets.drawPicker.noOpenDraw")}
						</div>
						<div className="mt-0.5 text-sm text-muted-foreground">
							{t("bets.drawPicker.noOpenDrawDescription")}
						</div>
					</div>
				</div>
			)}
		</>
	);
}
