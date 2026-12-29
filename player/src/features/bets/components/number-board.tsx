import { motion, useReducedMotion } from "framer-motion";
import { Plus, Shuffle, X } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { ChipSelector } from "@/components/premium";
import { Button } from "@/components/ui/button";
import type { DrawGameType } from "@/entities/operations/types";
import { TwoDKeypadEntry } from "./two-d-keypad-entry";
import { numberGrid } from "../utils/number-grid";

const twoDNumberRows = Array.from({ length: 10 }, (_, row) =>
	numberGrid.slice(row * 10, row * 10 + 10),
);

export function NumberBoard({
	gameType,
	isEnabled,
	recentNumbers,
	selectedNumbers,
	onAddNumbers,
	onClearNumbers,
	onToggleNumber,
}: {
	gameType: DrawGameType;
	isEnabled: boolean;
	recentNumbers: string[];
	selectedNumbers: string[];
	onAddNumbers: (numbers: string[]) => number;
	onClearNumbers: () => void;
	onToggleNumber: (value: string) => void;
}) {
	const { t } = useTranslation();
	const reduceMotion = useReducedMotion();
	const [manualNumber, setManualNumber] = useState("");
	const [showTwoDGrid, setShowTwoDGrid] = useState(false);
	const numberLength = gameType === "three_d" ? 3 : 2;
	const favoriteNumbers =
		gameType === "three_d" ? ["007", "111", "222", "777"] : ["07", "11", "22", "77"];
	const suggestedNumbers =
		gameType === "three_d" ? ["009", "018", "027", "036"] : ["09", "18", "27", "36"];
	const quickNumbers = [...favoriteNumbers, ...recentNumbers, ...suggestedNumbers]
		.filter((value) => value.length === numberLength)
		.filter((value, index, values) => values.indexOf(value) === index)
		.slice(0, 12);
	const normalizedManualNumber = manualNumber.padStart(numberLength, "0");
	const canAddManualNumber = manualNumber.length > 0 && manualNumber.length <= numberLength;
	const addManualNumber = () => {
		if (!canAddManualNumber) {
			return;
		}

		if (!selectedNumbers.includes(normalizedManualNumber)) {
			onToggleNumber(normalizedManualNumber);
		}
		setManualNumber("");
	};
	const pickRandomNumber = () => {
		const upperLimit = gameType === "three_d" ? 1000 : 100;
		const randomNumber = Math.floor(Math.random() * upperLimit)
			.toString()
			.padStart(numberLength, "0");

		if (!selectedNumbers.includes(randomNumber)) {
			onToggleNumber(randomNumber);
		}
	};

	return (
		<div className="ob-number-workbench mt-5 space-y-3">
			<div className="ob-number-workbench-header flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
				<div>
					<div className="text-sm font-semibold">
						{gameType === "three_d"
							? t("bets.board.ticketEntry3d")
							: t("bets.board.numberBoard2d")}
					</div>
					<div className="text-xs text-muted-foreground">
						{gameType === "three_d"
							? t("bets.board.manual3dDescription")
							: t("bets.board.tapGridDescription")}
					</div>
				</div>
				<div className="flex flex-wrap items-center gap-2">
					<div className="subtle-count-chip min-h-[38px] rounded-lg px-3 text-sm">
						<span className="text-foreground">
							{t("bets.board.selectedCount", { count: selectedNumbers.length })}
						</span>
					</div>
					<button
						className="board-action-button"
						disabled={!isEnabled}
						onClick={pickRandomNumber}
						type="button"
					>
						<Shuffle className="size-3.5" />
						{t("bets.actions.random")}
					</button>
					<button
						className="board-action-button"
						disabled={selectedNumbers.length === 0}
						onClick={onClearNumbers}
						type="button"
					>
						<X className="size-3.5" />
						{t("bets.actions.clear")}
					</button>
				</div>
			</div>
			{!isEnabled ? (
				<div className="bet-builder-disabled">
					<div className="font-semibold text-foreground">
						{t("bets.board.openDrawRequired")}
					</div>
					<div className="mt-1 text-sm text-muted-foreground">
						{t("bets.board.openDrawRequiredDescription")}
					</div>
				</div>
			) : null}
			{isEnabled && gameType === "three_d" ? (
				<div className="number-entry-panel grid gap-3 p-3 sm:grid-cols-[minmax(0,1fr)_auto]">
					<label className="space-y-1.5">
						<span className="text-xs font-medium text-muted-foreground">
							{t("bets.board.add3dLabel")}
						</span>
						<input
							className="input-premium h-14 text-center font-mono text-2xl font-semibold"
							inputMode="numeric"
							maxLength={3}
							onChange={(event) =>
								setManualNumber(event.target.value.replace(/\D/g, "").slice(0, 3))
							}
							onKeyDown={(event) => {
								if (event.key === "Enter") {
									event.preventDefault();
									addManualNumber();
								}
							}}
							placeholder="000"
							value={manualNumber}
						/>
					</label>
					<Button
						className="h-14 self-end"
						disabled={!canAddManualNumber}
						onClick={addManualNumber}
						type="button"
					>
						<Plus className="size-4" />
						<span>{t("bets.actions.add")}</span>
					</Button>
				</div>
			) : null}
			{isEnabled && gameType === "two_d" ? (
				<TwoDKeypadEntry
					onAddNumbers={onAddNumbers}
					onBrowseToggle={() => setShowTwoDGrid((current) => !current)}
					showBrowseGrid={showTwoDGrid}
				/>
			) : null}
			{isEnabled ? (
				<ChipSelector
					onToggle={onToggleNumber}
					options={quickNumbers.map((value) => ({ label: value, value }))}
					selectedValues={selectedNumbers}
				/>
			) : null}
			{isEnabled && gameType === "two_d" && showTwoDGrid ? (
				<div className="space-y-1.5 min-[380px]:space-y-2">
					{twoDNumberRows.map((row) => (
						<div
							className="grid grid-cols-5 gap-1.5 min-[380px]:gap-2 sm:grid-cols-10"
							key={row[0]}
						>
							{row.map((value) => {
								const selected = selectedNumbers.includes(value);
								return (
									<motion.button
										aria-label={t("bets.board.selectNumber", { number: value })}
										aria-pressed={selected}
										className={[
											"number-tile focus-visible:ring-[3px] focus-visible:ring-ring/40",
											selected ? "number-tile-selected" : "",
										].join(" ")}
										key={value}
										onClick={() => onToggleNumber(value)}
										type="button"
										whileTap={reduceMotion ? undefined : { scale: 0.92 }}
									>
										{value}
									</motion.button>
								);
							})}
						</div>
					))}
				</div>
			) : null}
		</div>
	);
}
