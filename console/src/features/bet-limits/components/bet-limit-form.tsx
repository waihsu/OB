import { Loader2, Save } from "lucide-react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { ChangeEvent, FormEvent } from "react";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/toast-context";
import { operationsApi } from "@/entities/operations/api";
import type {
	BetLimitConfig,
	BetLimitUpdateInput,
	DrawGameType,
} from "@/entities/operations/types";
import { queryKeys } from "@/shared/api/query-keys";
import { formatAmount, getErrorMessage } from "../utils/limit-formatters";
import { useAdminI18n } from "@/app/admin-i18n";

export function BetLimitForm({
	canManage,
	gameType,
	initialValue,
}: {
	canManage: boolean;
	gameType: DrawGameType;
	initialValue: BetLimitConfig;
}) {
	const { t } = useAdminI18n();
	const queryClient = useQueryClient();
	const { showToast } = useToast();
	const [form, setForm] = useState<BetLimitUpdateInput>({
		defaultOdds: initialValue.defaultOdds,
		maxBet: initialValue.maxBet,
		minBet: initialValue.minBet,
		perNumberCap: initialValue.perNumberCap,
	});

	useEffect(() => {
		setForm({
			defaultOdds: initialValue.defaultOdds,
			maxBet: initialValue.maxBet,
			minBet: initialValue.minBet,
			perNumberCap: initialValue.perNumberCap,
		});
	}, [
		initialValue.defaultOdds,
		initialValue.maxBet,
		initialValue.minBet,
		initialValue.perNumberCap,
	]);

	const updateLimit = useMutation({
		mutationFn: (input: BetLimitUpdateInput) =>
			operationsApi.updateBetLimit(gameType, input),
		onSuccess: async () => {
			await queryClient.invalidateQueries({ queryKey: queryKeys.betLimits() });
			showToast({
				message: t("Min {{min}}, max {{max}}.", { min: formatAmount(form.minBet), max: formatAmount(form.maxBet) }),
				title: t("{{game}} bet limits saved", { game: gameType === "three_d" ? "3D" : "2D" }),
				tone: "success",
			});
		},
		onError: (error) => {
			showToast({
				message: getErrorMessage(error),
				title: t("Bet limits failed"),
				tone: "error",
			});
		},
	});

	const submit = (event: FormEvent<HTMLFormElement>) => {
		event.preventDefault();
		updateLimit.mutate(form);
	};

	const onNumberChange =
		(field: keyof BetLimitUpdateInput) =>
		(event: ChangeEvent<HTMLInputElement>) => {
			const value = Number(event.target.value);
			setForm((current) => ({
				...current,
				[field]: Number.isFinite(value) ? value : 0,
			}));
		};

	const hasInvalidRange = form.maxBet < form.minBet;
	const projectedMaxPayout = form.maxBet * form.defaultOdds;

	return (
		<form className="ops-card overflow-hidden" onSubmit={submit}>
			<div className="flex flex-col gap-3 border-b border-white/10 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
				<div>
					<h2 className="text-sm font-semibold">{t("Active bet limits")}</h2>
					<p className="mt-1 text-xs text-muted-foreground">
						{t("Update these guardrails only after reviewing current exposure and business rules.")}
					</p>
				</div>
				<div className="rounded-sm border border-white/10 bg-white/5 px-3 py-2 text-xs text-muted-foreground">
				{t("Projected max payout")}{" "}
					<span className="font-semibold text-foreground">
						{formatAmount(projectedMaxPayout)}
					</span>
				</div>
			</div>
			<div className="grid gap-3 p-4 md:grid-cols-2 xl:grid-cols-4">
				<label className="space-y-2">
					<span className="text-sm font-medium">{t("Minimum bet")}</span>
					<input
						className="ops-input"
						disabled={!canManage || updateLimit.isPending}
						min={1}
						onChange={onNumberChange("minBet")}
						required
						type="number"
						value={form.minBet}
					/>
				</label>
				<label className="space-y-2">
					<span className="text-sm font-medium">{t("Maximum bet")}</span>
					<input
						className="ops-input"
						disabled={!canManage || updateLimit.isPending}
						min={form.minBet}
						onChange={onNumberChange("maxBet")}
						required
						type="number"
						value={form.maxBet}
					/>
				</label>
				<label className="space-y-2">
					<span className="text-sm font-medium">{t("Per-number cap")}</span>
					<input
						className="ops-input"
						disabled={!canManage || updateLimit.isPending}
						min={1}
						onChange={onNumberChange("perNumberCap")}
						required
						type="number"
						value={form.perNumberCap}
					/>
				</label>
				<label className="space-y-2">
					<span className="text-sm font-medium">{t("Default odds")}</span>
					<input
						className="ops-input"
						disabled={!canManage || updateLimit.isPending}
						min={1}
						onChange={onNumberChange("defaultOdds")}
						required
						type="number"
						value={form.defaultOdds}
					/>
				</label>
			</div>

			{hasInvalidRange ? (
				<div className="border-t border-amber-300/20 bg-amber-300/10 px-4 py-3 text-sm text-amber-100">
					{t("Maximum bet must be greater than or equal to minimum bet.")}
				</div>
			) : null}

			<div className="flex flex-col gap-3 border-t border-white/10 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
				<div className="text-sm text-muted-foreground">
					{canManage
						? t("Changes apply to new bets immediately.")
						: t("Viewing only. Admin role is required to update limits.")}
				</div>
				<Button
					disabled={!canManage || updateLimit.isPending || hasInvalidRange}
					type="submit"
				>
					{updateLimit.isPending ? (
						<Loader2 className="size-4 animate-spin" />
					) : (
						<Save className="size-4" />
					)}
					<span>{t("Save limits")}</span>
				</Button>
			</div>

			{updateLimit.isError ? (
				<div className="border-t border-white/10 px-4 py-3 text-sm text-destructive">
					{getErrorMessage(updateLimit.error)}
				</div>
			) : null}
		</form>
	);
}
