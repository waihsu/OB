import { CalendarClock, RefreshCcw } from "lucide-react";
import { useTranslation } from "react-i18next";
import { SegmentedControl } from "@/components/premium";
import { Button } from "@/components/ui/button";
import type { Draw, DrawGameType } from "@/entities/operations/types";
import { DrawPickerSkeleton } from "./skeletons";
import { StatusBadge } from "./status-badge";
import { formatAmount, formatDateTime, getLocaleTag, getResultTime } from "../utils/bet-formatters";

const formatDrawSelectLabel = (draw: Draw, closesLabel: string, locale: string) => {
	const gameType = draw.gameType === "three_d" ? "3D" : "2D";
	const drawTime = new Intl.DateTimeFormat(locale, {
		hour: "2-digit",
		minute: "2-digit",
		timeZone: "Asia/Yangon",
	}).format(new Date(draw.openAt));
	const closeTime = new Intl.DateTimeFormat(locale, {
		hour: "2-digit",
		minute: "2-digit",
		timeZone: "Asia/Yangon",
	}).format(new Date(draw.closeAt));

	return `${gameType} · ${drawTime} · ${closesLabel} ${closeTime}`;
};

export function DrawPickerCard({
	isBusy,
	isLoadError,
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
	isLoadError: boolean;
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
	const { i18n, t } = useTranslation();
	const locale = getLocaleTag(i18n.resolvedLanguage ?? i18n.language);

	return (
		<>
			<div className="ob-draw-picker-toolbar grid gap-3 md:grid-cols-[minmax(0,1fr)_auto]">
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
									? isLoadError
										? t("bets.drawPicker.loadError")
										: t("bets.drawPicker.noDraw")
									: t("bets.drawPicker.selectDraw")}
							</option>
							{openDraws.map((draw) => (
								<option key={draw.id} value={draw.id}>
									{formatDrawSelectLabel(draw, t("bets.drawPicker.closesLower"), locale)}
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
				<div className="ob-draw-summary mt-3">
					<div className="ob-draw-summary-heading">
						<div className="ob-draw-selected-title">
							<span className="ob-draw-game-badge shrink-0">
								{selectedDraw.gameType === "three_d" ? "3D" : "2D"}
							</span>
							<div className="min-w-0">
								<div className="ob-draw-selected-label">{t("bets.drawPicker.selected")}</div>
								<h2 className="ob-draw-selected-name">{selectedDraw.name}</h2>
							</div>
						</div>
						<StatusBadge closeAt={selectedDraw.closeAt} status={selectedDraw.status} />
					</div>
					<dl className="ob-draw-info-grid">
						<div className="ob-draw-info-card">
							<dt>{t("bets.drawPicker.range")}</dt>
							<dd className="numeric">
								{selectedDraw.gameType === "three_d" ? "000–999" : "00–99"}
							</dd>
						</div>
						<div className="ob-draw-info-card">
							<dt>{t("bets.drawPicker.closes")}</dt>
							<dd>{formatDateTime(selectedDraw.closeAt, i18n.resolvedLanguage ?? i18n.language)}</dd>
						</div>
						<div className="ob-draw-info-card">
							<dt>{t("bets.drawPicker.resultTime")}</dt>
							<dd>{formatDateTime(getResultTime(selectedDraw), i18n.resolvedLanguage ?? i18n.language)}</dd>
						</div>
					</dl>
					<div className="ob-draw-limit-strip">
						<span>{t("bets.drawPicker.betRange")}</span>
						<strong className="numeric">
							{formatAmount(limits?.minBet)} – {formatAmount(limits?.maxBet)}
						</strong>
					</div>
				</div>
			) : (
				<div className="draw-picker-compact-empty mt-3">
					<div className="draw-picker-compact-empty-icon">
						<CalendarClock className="size-5" />
					</div>
					<div className="min-w-0">
						<div className="font-semibold text-foreground">
							{isLoadError
								? t("bets.drawPicker.loadError")
								: t("bets.drawPicker.noOpenDraw")}
						</div>
						<div className="mt-0.5 text-sm text-muted-foreground">
							{isLoadError
								? t("bets.drawPicker.loadErrorDescription")
								: t("bets.drawPicker.noOpenDrawDescription")}
						</div>
					</div>
				</div>
			)}
		</>
	);
}
