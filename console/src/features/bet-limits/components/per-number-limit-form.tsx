import { Loader2, Save } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { BetLimitConfig, BetNumberLimitBatchInput } from "@/entities/operations/types";
import { formatAmount } from "../utils/limit-formatters";
import { useAdminI18n } from "@/app/admin-i18n";

export function PerNumberLimitForm({
	canManage,
	canSubmit,
	clearForm,
	form,
	globalLimit,
	invalidNumbers,
	isSaving,
	numberLength,
	numbersInput,
	onFormChange,
	onNumbersInputChange,
	onSubmit,
}: {
	canManage: boolean;
	canSubmit: boolean;
	clearForm: () => void;
	form: Omit<BetNumberLimitBatchInput, "numbers">;
	globalLimit: BetLimitConfig;
	invalidNumbers: string[];
	isSaving: boolean;
	numberLength: 2 | 3;
	numbersInput: string;
	onFormChange: (
		updater: (
			current: Omit<BetNumberLimitBatchInput, "numbers">,
		) => Omit<BetNumberLimitBatchInput, "numbers">,
	) => void;
	onNumbersInputChange: (value: string) => void;
	onSubmit: (event: React.FormEvent<HTMLFormElement>) => void;
}) {
	const { t } = useAdminI18n();
	return (
		<form
			className="grid gap-3 border-b border-white/10 p-4 xl:grid-cols-[minmax(240px,1fr)_180px_180px_130px_auto]"
			onSubmit={onSubmit}
		>
			<label className="space-y-2">
				<span className="text-sm font-medium">{t("Numbers")}</span>
				<input
					className="ops-input"
					disabled={!canManage || isSaving}
					onChange={(event) => onNumbersInputChange(event.target.value)}
				placeholder={numberLength === 3 ? "022,136,775" : "22,36,75"}
					value={numbersInput}
				/>
				<div className="text-xs text-muted-foreground">
					{t("Separate numbers with commas or spaces.")}
				</div>
			</label>
			<label className="space-y-2">
				<span className="text-sm font-medium">{t("One-time limit")}</span>
				<input
					className="ops-input"
					disabled={!canManage || isSaving}
					min={1}
					onChange={(event) =>
						onFormChange((current) => ({
							...current,
							maxBet: event.target.value ? Number(event.target.value) : undefined,
						}))
					}
					placeholder={formatAmount(globalLimit.maxBet)}
					type="number"
					value={form.maxBet ?? ""}
				/>
			</label>
			<label className="space-y-2">
				<span className="text-sm font-medium">{t("Total limit")}</span>
				<input
					className="ops-input"
					disabled={!canManage || isSaving}
					min={1}
					onChange={(event) =>
						onFormChange((current) => ({
							...current,
							perNumberCap: event.target.value
								? Number(event.target.value)
								: undefined,
						}))
					}
					placeholder={formatAmount(globalLimit.perNumberCap)}
					type="number"
					value={form.perNumberCap ?? ""}
				/>
			</label>
			<label className="flex items-end gap-2 rounded-sm border border-white/10 bg-white/5 px-3 py-2">
				<input
					checked={Boolean(form.isBlocked)}
					className="size-4 accent-primary"
					disabled={!canManage || isSaving}
					onChange={(event) =>
						onFormChange((current) => ({
							...current,
							isBlocked: event.target.checked,
						}))
					}
					type="checkbox"
				/>
				<span className="text-sm font-medium">{t("Blocked")}</span>
			</label>
			<div className="flex items-end gap-2">
				<Button disabled={!canSubmit || isSaving} type="submit">
					{isSaving ? (
						<Loader2 className="size-4 animate-spin" />
					) : (
						<Save className="size-4" />
					)}
					<span>{t("Save")}</span>
				</Button>
				<Button disabled={isSaving} onClick={clearForm} type="button" variant="outline">
					{t("Clear")}
				</Button>
			</div>
			{invalidNumbers.length > 0 ? (
				<div className="rounded-sm border border-amber-300/25 bg-amber-300/10 px-3 py-2 text-sm text-amber-100 xl:col-span-5">
					{t("Use {{digitCount}} digits only. Invalid: {{numbers}}", { digitCount: numberLength, numbers: invalidNumbers.join(", ") })}
				</div>
			) : null}
		</form>
	);
}
