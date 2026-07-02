import { Plus } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import type { DrawGameType } from "@/entities/operations/types";
import { numberGrid } from "../utils/number-grid";

export function NumberBoard({
	gameType,
	recentNumbers,
	selectedNumbers,
	onToggleNumber,
}: {
	gameType: DrawGameType;
	recentNumbers: string[];
	selectedNumbers: string[];
	onToggleNumber: (value: string) => void;
}) {
	const [manualNumber, setManualNumber] = useState("");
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

	return (
		<div className="mt-5 space-y-2">
			<div className="flex items-center justify-between gap-3">
				<div>
					<div className="text-sm font-semibold">
						{gameType === "three_d" ? "3D ticket entry" : "2D number board"}
					</div>
					<div className="text-xs text-muted-foreground">
						{gameType === "three_d"
							? "Manual entry for 000-999 with quick picks below."
							: "Tap 00-99 numbers from the market grid."}
					</div>
				</div>
				<div className="text-sm font-semibold text-muted-foreground">
					{selectedNumbers.length} selected
				</div>
			</div>
			{gameType === "three_d" ? (
				<div className="number-entry-panel grid gap-2 p-3 sm:grid-cols-[minmax(0,1fr)_auto]">
					<label className="space-y-1.5">
						<span className="text-xs font-medium text-muted-foreground">
							3D number
						</span>
						<input
							className="input-premium h-11 text-center text-lg font-semibold tracking-[0.08em]"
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
						className="h-11 self-end"
						disabled={!canAddManualNumber}
						onClick={addManualNumber}
						type="button"
					>
						<Plus className="size-4" />
						<span>Add</span>
					</Button>
				</div>
			) : null}
			<div className="flex flex-wrap gap-2">
				{quickNumbers.map((value) => (
					<button
						className={[
							"quick-number-chip inline-flex h-9 items-center rounded-lg border px-3 text-sm font-semibold transition",
							selectedNumbers.includes(value)
								? "border-emerald-300 bg-emerald-400 text-slate-950"
								: "border-white/10 bg-white/7 hover:border-emerald-300/80 hover:bg-emerald-400/14 hover:text-emerald-100",
						].join(" ")}
						key={value}
						onClick={() => onToggleNumber(value)}
						type="button"
					>
						{value}
					</button>
				))}
			</div>
			{gameType === "two_d" ? (
				<div className="grid grid-cols-5 gap-1.5 min-[380px]:gap-2 sm:grid-cols-10">
					{numberGrid.map((value) => {
						const selected = selectedNumbers.includes(value);
						return (
							<button
								className={["number-tile", selected ? "number-tile-selected" : ""].join(" ")}
								key={value}
								onClick={() => onToggleNumber(value)}
								type="button"
							>
								{value}
							</button>
						);
					})}
				</div>
			) : null}
		</div>
	);
}
