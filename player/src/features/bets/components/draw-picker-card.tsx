import { AlertTriangle, CalendarClock, RefreshCcw } from "lucide-react";
import { useTranslation } from "react-i18next";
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
					<div className="bet-game-switch" role="tablist" aria-label={t("bets.drawPicker.gameType")}>
						{(["two_d", "three_d"] as const).map((gameType) => {
							const isSelected = selectedGameType === gameType;
							const count = openDrawCounts[gameType];

							return (
								<button
									aria-selected={isSelected}
									aria-pressed={isSelected}
									className={[
										"bet-game-switch-button",
										isSelected ? "bet-game-switch-button-active" : "",
									].join(" ")}
									key={gameType}
									onClick={() => onSelectedGameTypeChange(gameType)}
									role="tab"
									type="button"
								>
									<span>{gameType === "three_d" ? "3D" : "2D"}</span>
									<strong className="numeric">{count}</strong>
								</button>
							);
						})}
					</div>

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
								<span className="rounded-lg border border-white/10 bg-white/7 px-2 py-1 text-xs font-semibold text-white/82">
									{selectedDraw.gameType === "three_d" ? "3D" : "2D"}
								</span>
								<span className="font-semibold">{selectedDraw.name}</span>
							</div>
							<div className="mt-2 grid gap-2 text-sm text-muted-foreground md:grid-cols-3">
								<div className="rounded-lg border border-white/10 bg-white/5 px-3 py-2">
									<span className="block text-xs">{t("bets.drawPicker.range")}</span>
									<strong className="numeric mt-1 block text-foreground">
										{selectedDraw.gameType === "three_d" ? "000-999" : "00-99"}
									</strong>
								</div>
								<div className="rounded-lg border border-white/10 bg-white/5 px-3 py-2">
									<span className="block text-xs">{t("bets.drawPicker.closes")}</span>
									<strong className="mt-1 block text-foreground">
										{formatDateTime(selectedDraw.closeAt)}
									</strong>
								</div>
								<div className="rounded-lg border border-white/10 bg-white/5 px-3 py-2">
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
				<div className="mt-4 rounded-lg border border-amber-300/25 bg-amber-300/10 p-4 text-sm text-amber-100">
					<div className="flex gap-3">
						<div className="flex size-10 shrink-0 items-center justify-center rounded-lg border border-amber-300/20 bg-amber-300/10">
							<AlertTriangle className="size-5" />
						</div>
						<div>
							<div className="font-semibold">{t("bets.drawPicker.noOpenDraw")}</div>
							<div className="mt-1 text-amber-100/78">
								{t("bets.drawPicker.noOpenDrawDescription")}
							</div>
						</div>
						<CalendarClock className="ml-auto hidden size-5 text-amber-100/60 sm:block" />
					</div>
				</div>
			)}
		</>
	);
}
