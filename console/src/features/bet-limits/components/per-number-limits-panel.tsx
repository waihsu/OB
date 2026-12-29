import type { BetLimitConfig, DrawGameType } from "@/entities/operations/types";
import { PerNumberLimitForm } from "./per-number-limit-form";
import { PerNumberLimitsTable } from "./per-number-limits-table";
import { usePerNumberLimits } from "../hooks/use-per-number-limits";
import { formatAmount } from "../utils/limit-formatters";
import { useAdminI18n } from "@/app/admin-i18n";

export function PerNumberLimitsPanel({
	canManage,
	globalLimit,
	gameType,
}: {
	canManage: boolean;
	globalLimit: BetLimitConfig;
	gameType: DrawGameType;
}) {
	const { t } = useAdminI18n();
	const limits = usePerNumberLimits(canManage, gameType);
	const numberLimits = limits.numberLimits.data?.filter(
		(limit) => limit.number.length === limits.numberLength,
	);
	const gameLabel = gameType === "three_d" ? "3D" : "2D";

	return (
		<section className="ops-card overflow-hidden">
			<div className="flex flex-col gap-3 border-b border-white/10 px-4 py-3 lg:flex-row lg:items-center lg:justify-between">
				<div>
					<div className="ops-eyebrow">{t("{{game}} · Hot number controls", { game: gameLabel })}</div>
					<h2 className="text-sm font-semibold">{t("{{game}} per-number limits", { game: gameLabel })}</h2>
					<p className="mt-1 text-xs text-muted-foreground">
						{t("Apply one-time and per-draw exposure limits to selected {{game}} numbers.", { game: gameLabel })}
					</p>
				</div>
				<div className="rounded-sm border border-white/10 bg-white/5 px-3 py-2 text-xs text-muted-foreground">
					{t("Default: one-time {{oneTime}} / per draw {{perDraw}}", { oneTime: formatAmount(globalLimit.maxBet), perDraw: formatAmount(globalLimit.perNumberCap) })}{" "}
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
				numberLength={limits.numberLength}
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
				limits={numberLimits}
				numberLength={limits.numberLength}
				loadError={
					limits.numberLimits.isError ? limits.numberLimits.error : undefined
				}
			/>
		</section>
	);
}
