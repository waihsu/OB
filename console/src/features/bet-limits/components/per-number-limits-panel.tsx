import type { BetLimitConfig } from "@/entities/operations/types";
import { PerNumberLimitForm } from "./per-number-limit-form";
import { PerNumberLimitsTable } from "./per-number-limits-table";
import { usePerNumberLimits } from "../hooks/use-per-number-limits";
import { formatAmount } from "../utils/limit-formatters";

export function PerNumberLimitsPanel({
	canManage,
	globalLimit,
}: {
	canManage: boolean;
	globalLimit: BetLimitConfig;
}) {
	const limits = usePerNumberLimits(canManage);

	return (
		<section className="ops-card overflow-hidden">
			<div className="flex flex-col gap-3 border-b border-white/10 px-4 py-3 lg:flex-row lg:items-center lg:justify-between">
				<div>
					<div className="ops-eyebrow">Hot number controls</div>
					<h2 className="text-sm font-semibold">Per-number limits</h2>
					<p className="mt-1 text-xs text-muted-foreground">
						Apply stricter one-time and total limits to selected 2D and 3D numbers.
					</p>
				</div>
				<div className="rounded-sm border border-white/10 bg-white/5 px-3 py-2 text-xs text-muted-foreground">
					Default: one-time {formatAmount(globalLimit.maxBet)} / total{" "}
					{formatAmount(globalLimit.perNumberCap)}
				</div>
			</div>

			<PerNumberLimitForm
				canManage={canManage}
				canSubmit={limits.canSubmit}
				clearForm={limits.clearForm}
				form={limits.form}
				globalLimit={globalLimit}
				invalidNumbers={limits.invalidNumbers}
				isSaving={limits.saveLimits.isPending}
				numbersInput={limits.numbersInput}
				onFormChange={limits.setForm}
				onNumbersInputChange={limits.setNumbersInput}
				onSubmit={limits.submit}
			/>

			<PerNumberLimitsTable
				canManage={canManage}
				disableError={
					limits.disableLimit.isError ? limits.disableLimit.error : undefined
				}
				disableNumberLimit={limits.disableNumberLimit}
				editLimit={limits.editLimit}
				globalLimit={globalLimit}
				isDisabling={limits.disableLimit.isPending}
				isLoading={limits.numberLimits.isPending}
				isSaving={limits.saveLimits.isPending}
				limits={limits.numberLimits.data}
				loadError={
					limits.numberLimits.isError ? limits.numberLimits.error : undefined
				}
			/>
		</section>
	);
}
