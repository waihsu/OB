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

const keypadDigits = ["1", "2", "3", "4", "5", "6", "7", "8", "9"];
const methodOrder = TWO_D_PATTERNS.map((pattern) => pattern.kind);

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
	const [directNumber, setDirectNumber] = useState("");
	const [preview, setPreview] = useState<{
		kind: TwoDPatternKind;
		numbers: string[];
	}>({ kind: "direct", numbers: [] });
	const [error, setError] = useState<string | null>(null);

	const displayValue = buffer.length > 0 ? buffer : "--";
	const hasPreview = preview.numbers.length > 0;
	const visiblePreviewNumbers = preview.numbers.slice(0, 24);
	const hiddenPreviewCount = Math.max(0, preview.numbers.length - visiblePreviewNumbers.length);
	const activePatternLabel = t(`bets.patternEntry.patterns.${preview.kind}`);
	const inputMode = patternByKind.get(preview.kind)?.inputMode ?? "twoDigits";

	const patternButtons = useMemo(
		() =>
			methodOrder.map((kind) => ({
				kind,
				description: t(`bets.patternEntry.patternDescriptions.${kind}`),
				example: t(`bets.patternEntry.patternExamples.${kind}`),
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

	const getModeLabel = (mode: "none" | "oneDigit" | "twoDigits") => {
		if (mode === "none") {
			return t("bets.patternEntry.noInput");
		}

		if (mode === "oneDigit") {
			return t("bets.patternEntry.oneDigit");
		}

		return t("bets.patternEntry.twoDigits");
	};

	const addPreviewNumbers = () => {
		if (preview.numbers.length === 0) {
			setError(t("bets.patternEntry.errors.previewRequired"));
			return;
		}

		const addedCount = onAddNumbers(preview.numbers);

		if (addedCount > 0) {
			setPreview((current) => ({ ...current, numbers: [] }));
		}
	};

	const addDirectNumber = () => {
		if (directNumber.length !== 2) {
			setError(t("bets.patternEntry.errors.twoDigitsRequired"));
			return;
		}

		onAddNumbers([directNumber]);
		setDirectNumber("");
		setError(null);
	};

	return (
		<div className="ob-two-d-entry">
			<div className="ob-two-d-direct-entry">
				<div>
					<div className="text-sm font-semibold text-foreground">
						{t("bets.patternEntry.directEntry")}
					</div>
					<div className="mt-0.5 text-xs text-muted-foreground">
						{t("bets.patternEntry.directEntryHint")}
					</div>
				</div>
				<div className="ob-two-d-direct-controls">
					<input
						aria-label={t("bets.patternEntry.directEntry")}
						className="input-premium numeric"
						inputMode="numeric"
						maxLength={2}
						onChange={(event) =>
							setDirectNumber(event.target.value.replace(/\D/g, "").slice(0, 2))
						}
						onKeyDown={(event) => {
							if (event.key === "Enter") {
								event.preventDefault();
								addDirectNumber();
							}
						}}
						placeholder="00"
						value={directNumber}
					/>
					<Button disabled={directNumber.length !== 2} onClick={addDirectNumber} type="button">
						<Plus className="size-4" />
						<span>{t("bets.actions.add")}</span>
					</Button>
				</div>
			</div>

			<details className="ob-two-d-advanced-tools">
				<summary>
					<span>{t("bets.patternEntry.advancedTools")}</span>
					<ChevronDown className="size-4" aria-hidden="true" />
				</summary>
				<div className="ob-two-d-advanced-content">
			<div className="two-d-composer-panel">
				<div className="two-d-composer-head">
					<div>
						<div className="text-sm font-black text-foreground">
							{t("bets.patternEntry.title")}
						</div>
						<div className="text-xs text-muted-foreground">
							{t("bets.patternEntry.methodHint")}
						</div>
					</div>
					<div className="two-d-composer-summary">
						<span>{hasPreview ? activePatternLabel : t("bets.patternEntry.chooseMethod")}</span>
						<strong className="numeric">
							{hasPreview
								? t("bets.patternEntry.previewCount", { count: preview.numbers.length })
								: t("bets.patternEntry.waiting")}
						</strong>
					</div>
				</div>

				<div className="two-d-method-ring">
					<div className="two-d-keypad-hub">
						<div className="two-d-entry-display">
							<div>
								<div className="text-xs font-semibold uppercase tracking-[0.08em] text-muted-foreground">
									{t("bets.patternEntry.current")}
								</div>
								<div className="numeric mt-1 text-5xl font-black leading-none text-foreground">
									{displayValue}
								</div>
							</div>
							<div className="two-d-entry-status">
								<div className="text-xs font-semibold text-muted-foreground">
									{getModeLabel(inputMode)}
								</div>
								<div className="text-xs font-bold text-[var(--success-text)]">
									{t("bets.patternEntry.inputHint")}
								</div>
							</div>
						</div>

						<div className="two-d-keypad-grid" aria-label={t("bets.patternEntry.digitPad")}>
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
								className="two-d-keypad-key two-d-keypad-tool"
								onClick={backspace}
								type="button"
							>
								<Delete className="size-5" />
							</button>
							<button
								className="two-d-keypad-key numeric"
								onClick={() => pushDigit("0")}
								type="button"
							>
								0
							</button>
							<button
								aria-label={t("bets.actions.clear")}
								className="two-d-keypad-key two-d-keypad-tool"
								onClick={clear}
								type="button"
							>
								<RotateCcw className="size-5" />
							</button>
						</div>
					</div>

					<div className="two-d-method-grid" aria-label={t("bets.patternEntry.method")}>
						{patternButtons.map((item) => {
							const active = hasPreview && preview.kind === item.kind;

							return (
								<button
									aria-label={`${item.label} ${item.description}`}
									aria-pressed={active}
									className={[
										"two-d-method-key",
										`two-d-method-key-${item.kind}`,
										active ? "two-d-method-key-active" : "",
									].join(" ")}
									key={item.kind}
									onClick={() => applyPattern(item.kind)}
									type="button"
								>
									<span className="two-d-method-top">
										<span className="two-d-method-label">{item.label}</span>
										<small className="two-d-method-mode">
											{getModeLabel(item.mode)}
										</small>
									</span>
									<span className="two-d-method-description">{item.description}</span>
									<em>{item.example}</em>
								</button>
							);
						})}
					</div>
				</div>
			</div>

			<div className="two-d-preview-panel">
				<div className="two-d-preview-head">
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
						className="two-d-preview-add-button"
						disabled={preview.numbers.length === 0}
						onClick={addPreviewNumbers}
						type="button"
					>
						<Plus className="size-4" />
						<span>{t("bets.patternEntry.addToSlip")}</span>
					</Button>
				</div>

			</div>
				</div>
			</details>

			<button
				aria-controls="two-d-number-board"
				aria-expanded={showBrowseGrid}
				className="ob-two-d-browse-toggle"
				onClick={onBrowseToggle}
				type="button"
			>
				<Grid3X3 className="size-4" />
				<span>{t(showBrowseGrid ? "bets.patternEntry.hideBoard" : "bets.patternEntry.browseAll")}</span>
				<ChevronDown
					className={[
						"size-4 transition-transform",
						showBrowseGrid ? "rotate-180" : "",
					].join(" ")}
				/>
			</button>
		</div>
	);
}
