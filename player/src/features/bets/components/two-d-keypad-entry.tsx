import { ChevronDown, Delete, Grid3X3, Plus, RotateCcw } from "lucide-react";
import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import {
	expandTwoDPattern,
	MAX_BET_NUMBERS_PER_BATCH,
	TWO_D_PATTERNS,
	type TwoDPatternKind,
	type TwoDPatternResult,
} from "shared";
import { Button } from "@/components/ui/button";

const keypadDigits = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "0"];
const primaryPatternKinds: TwoDPatternKind[] = [
	"direct",
	"reverse",
	"front",
	"back",
	"double",
	"brake",
	"round",
	"evenEven",
	"oddOdd",
	"oddEven",
	"evenOdd",
];

const patternByKind = new Map(
	TWO_D_PATTERNS.map((pattern) => [pattern.kind, pattern]),
);

export function TwoDKeypadEntry({
	onAddNumbers,
	onBrowseToggle,
	showBrowseGrid,
}: {
	onAddNumbers: (numbers: string[]) => number;
	onBrowseToggle: () => void;
	showBrowseGrid: boolean;
}) {
	const { t } = useTranslation();
	const [buffer, setBuffer] = useState("");
	const [preview, setPreview] = useState<{
		kind: TwoDPatternKind;
		numbers: string[];
	}>({ kind: "direct", numbers: [] });
	const [error, setError] = useState<string | null>(null);

	const displayValue = buffer.length > 0 ? buffer : "--";
	const hasPreview = preview.numbers.length > 0;
	const visiblePreviewNumbers = preview.numbers.slice(0, 24);
	const hiddenPreviewCount = Math.max(0, preview.numbers.length - visiblePreviewNumbers.length);

	const patternButtons = useMemo(
		() =>
			primaryPatternKinds.map((kind) => ({
				kind,
				label: t(`bets.patternEntry.patterns.${kind}`),
				mode: patternByKind.get(kind)?.inputMode ?? "none",
			})),
		[t],
	);

	const pushDigit = (digit: string) => {
		setError(null);
		setBuffer((current) =>
			current.length >= 2 ? digit : `${current}${digit}`,
		);
	};

	const backspace = () => {
		setError(null);
		setBuffer((current) => current.slice(0, -1));
	};

	const clear = () => {
		setBuffer("");
		setError(null);
		setPreview((current) => ({ ...current, numbers: [] }));
	};

	const resolvePatternInput = (kind: TwoDPatternKind) => {
		const mode = patternByKind.get(kind)?.inputMode ?? "none";

		if (mode === "none") {
			return "";
		}

		return buffer;
	};

	const getPatternError = (result: TwoDPatternResult) => {
		if (result.ok) {
			return null;
		}

		return t(`bets.patternEntry.errors.${result.error}`);
	};

	const applyPattern = (kind: TwoDPatternKind) => {
		const input = resolvePatternInput(kind);
		const mode = patternByKind.get(kind)?.inputMode ?? "none";
		const result = expandTwoDPattern(kind, input);
		const message = getPatternError(result);

		if (!result.ok) {
			setError(message);
			setPreview({ kind, numbers: [] });
			return;
		}

		setError(null);
		if (mode === "none") {
			setBuffer("");
		}
		setPreview({ kind, numbers: result.numbers });
	};

	const addPreviewNumbers = () => {
		if (preview.numbers.length === 0) {
			setError(t("bets.patternEntry.errors.previewRequired"));
			return;
		}

		onAddNumbers(preview.numbers);
		setPreview((current) => ({ ...current, numbers: [] }));
	};

	return (
		<div className="two-d-entry-shell">
			<div className="two-d-betting-pad">
				<div className="two-d-entry-display">
					<div>
						<div className="text-xs font-semibold uppercase tracking-[0.12em] text-muted-foreground">
							{t("bets.patternEntry.current")}
						</div>
						<div className="numeric mt-1 text-4xl font-black text-foreground">
							{displayValue}
						</div>
					</div>
					<div className="text-right">
						<div className="text-xs font-semibold uppercase tracking-[0.12em] text-muted-foreground">
							{hasPreview
								? t(`bets.patternEntry.patterns.${preview.kind}`)
								: t("bets.patternEntry.chooseMethod")}
						</div>
						<div className="mt-1 text-sm font-semibold text-[var(--premium-text)]">
							{hasPreview
								? t("bets.patternEntry.previewCount", { count: preview.numbers.length })
								: t("bets.patternEntry.waiting")}
						</div>
					</div>
				</div>

				<div className="two-d-method-grid" aria-label={t("bets.patternEntry.method")}>
					{patternButtons.map((item) => {
						const active = hasPreview && preview.kind === item.kind;

						return (
							<button
								aria-pressed={active}
								className={[
									"two-d-method-key",
									active ? "two-d-method-key-active" : "",
								].join(" ")}
								key={item.kind}
								onClick={() => applyPattern(item.kind)}
								type="button"
							>
								<span>{item.label}</span>
								<small>
									{item.mode === "none"
										? t("bets.patternEntry.noInput")
										: item.mode === "oneDigit"
											? t("bets.patternEntry.oneDigit")
											: t("bets.patternEntry.twoDigits")}
								</small>
							</button>
						);
					})}
				</div>

				<div className="two-d-keypad-grid">
					{keypadDigits.map((digit) => (
						<button
							className="two-d-keypad-key numeric"
							key={digit}
							onClick={() => pushDigit(digit)}
							type="button"
						>
							{digit}
						</button>
					))}
					<button
						aria-label={t("bets.patternEntry.backspace")}
						className="two-d-keypad-key"
						onClick={backspace}
						type="button"
					>
						<Delete className="size-4" />
					</button>
					<button
						aria-label={t("bets.actions.clear")}
						className="two-d-keypad-key"
						onClick={clear}
						type="button"
					>
						<RotateCcw className="size-4" />
					</button>
				</div>
			</div>

			<div className="two-d-preview-panel">
				<div className="flex flex-wrap items-center justify-between gap-2">
					<div>
						<div className="text-sm font-semibold">{t("bets.patternEntry.preview")}</div>
						<div className="text-xs text-muted-foreground">
							{t("bets.patternEntry.maxNumbers", {
								count: MAX_BET_NUMBERS_PER_BATCH,
							})}
						</div>
					</div>
				</div>

				{error ? (
					<div className="mt-3 rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">
						{error}
					</div>
				) : null}

				<div className="mt-3 min-h-20 rounded-lg border border-dashed border-border/70 p-2">
					{visiblePreviewNumbers.length > 0 ? (
						<div className="flex flex-wrap gap-1.5">
							{visiblePreviewNumbers.map((number) => (
								<span className="two-d-preview-chip numeric" key={number}>
									{number}
								</span>
							))}
							{hiddenPreviewCount > 0 ? (
								<span className="two-d-preview-chip">
									{t("bets.patternEntry.more", { count: hiddenPreviewCount })}
								</span>
							) : null}
						</div>
					) : (
						<div className="flex h-full min-h-16 items-center justify-center text-center text-sm text-muted-foreground">
							{t("bets.patternEntry.emptyPreview")}
						</div>
					)}
				</div>

				<div className="mt-3 flex justify-end">
					<Button
						disabled={preview.numbers.length === 0}
						onClick={addPreviewNumbers}
						type="button"
					>
						<Plus className="size-4" />
						<span>{t("bets.patternEntry.addToSlip")}</span>
					</Button>
				</div>

				<button
					className="two-d-browse-toggle"
					onClick={onBrowseToggle}
					type="button"
				>
					<Grid3X3 className="size-4" />
					<span>{t("bets.patternEntry.browseAll")}</span>
					<ChevronDown
						className={[
							"size-4 transition-transform",
							showBrowseGrid ? "rotate-180" : "",
						].join(" ")}
					/>
				</button>
			</div>
		</div>
	);
}
