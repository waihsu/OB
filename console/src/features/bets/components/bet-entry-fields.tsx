import type { Draw } from "@/entities/operations/types";
import { formatDateTime } from "../utils/bet-formatters";

export function BetEntryFields({
	amount,
	canOperate,
	drawId,
	isPending,
	number,
	odds,
	onAmountChange,
	onDrawChange,
	onNumberChange,
	onOddsChange,
	onUserIdChange,
	openDraws,
	selectedDraw,
	stakeLimits,
	userId,
}: {
	amount: string;
	canOperate: boolean;
	drawId: string;
	isPending: boolean;
	number: string;
	odds: string;
	onAmountChange: (value: string) => void;
	onDrawChange: (value: string) => void;
	onNumberChange: (value: string) => void;
	onOddsChange: (value: string) => void;
	onUserIdChange: (value: string) => void;
	openDraws: Draw[];
	selectedDraw?: Draw;
	stakeLimits?: { defaultOdds: number; maxBet: number; minBet: number };
	userId: string;
}) {
	const numberLength = selectedDraw?.gameType === "three_d" ? 3 : 2;

	return (
		<div className="grid gap-3 p-3 md:grid-cols-2 xl:grid-cols-[minmax(240px,1.3fr)_minmax(220px,1fr)_90px_160px_120px]">
			<label className="space-y-1.5">
				<span className="text-sm font-medium">Open draw</span>
				<select
					className="ops-input"
					disabled={!canOperate || isPending || openDraws.length === 0}
					onChange={(event) => onDrawChange(event.target.value)}
					required
					value={drawId}
				>
					{openDraws.map((draw) => (
						<option key={draw.id} value={draw.id}>
							{draw.gameType === "three_d" ? "3D" : "2D"} . {draw.name} .
							closes {formatDateTime(draw.closeAt)}
						</option>
					))}
				</select>
			</label>

			<label className="space-y-1.5">
				<span className="text-sm font-medium">User ID</span>
				<input
					className="ops-input"
					disabled={!canOperate || isPending}
					onChange={(event) => onUserIdChange(event.target.value)}
					placeholder="player user id"
					required
					value={userId}
				/>
			</label>

			<label className="space-y-1.5">
				<span className="text-sm font-medium">Number</span>
				<input
					className="ops-input text-center"
					disabled={!canOperate || isPending}
					inputMode="numeric"
					maxLength={numberLength}
					onChange={(event) =>
						onNumberChange(
							event.target.value.replace(/\D/g, "").slice(0, numberLength),
						)
					}
					placeholder={numberLength === 3 ? "000" : "00"}
					required
					value={number}
				/>
			</label>

			<label className="space-y-1.5">
				<span className="text-sm font-medium">Amount</span>
				<input
					className="ops-input"
					disabled={!canOperate || isPending}
					inputMode="numeric"
					max={stakeLimits?.maxBet}
					min={stakeLimits?.minBet ?? 1}
					onChange={(event) => onAmountChange(event.target.value)}
					required
					step={1}
					type="number"
					value={amount}
				/>
			</label>

			<label className="space-y-1.5">
				<span className="text-sm font-medium">Odds override</span>
				<input
					className="ops-input"
					disabled={!canOperate || isPending}
					inputMode="numeric"
					min={1}
					onChange={(event) => onOddsChange(event.target.value)}
					placeholder={String(stakeLimits?.defaultOdds ?? 80)}
					step={1}
					type="number"
					value={odds}
				/>
			</label>
		</div>
	);
}
