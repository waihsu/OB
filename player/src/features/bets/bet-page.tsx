import { BetPageHeader } from "./components/bet-page-header";
import { BetSlipFields } from "./components/bet-slip-fields";
import { DrawPickerCard } from "./components/draw-picker-card";
import { MobileBetSlip } from "./components/mobile-bet-slip";
import { NumberBoard } from "./components/number-board";
import { PendingSidebar } from "./components/pending-sidebar";
import { type InitialBetSelection, useBetSlip } from "./hooks/use-bet-slip";
import { SectionCard } from "@/components/premium";
import { useTranslation } from "react-i18next";

export function BetPage({ initialSelection }: { initialSelection?: InitialBetSelection }) {
	const { t } = useTranslation();
	const {
		amount,
		amountValue,
		clearNumbers,
		drawsById,
		drawGameCounts,
		feedback,
		limitWarnings,
		limits,
		openDraws,
		pendingBets,
		placeManyBets,
		player,
		recentNumbers,
		refreshBetSlipData,
		removeNumber,
		selectedDraw,
		selectedDrawId,
		selectedGameType,
		selectedNumberLimits,
		selectedNumbers,
		setAmount,
		setSelectedGameType,
		setSelectedDrawId,
		slipWarning,
		submit,
		submitDisabled,
		toggleNumber,
		totalStake,
		visibleOpenDraws,
	} = useBetSlip(initialSelection);

	return (
		<form className="space-y-5 pb-[calc(16rem+env(safe-area-inset-bottom))] lg:pb-0" onSubmit={submit}>
			<BetPageHeader
				openDrawCount={openDraws.length}
				pendingBetCount={pendingBets.length}
				player={player}
			/>

			<section className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_380px] xl:gap-5">
				<div className="premium-system-card min-w-0 p-3 sm:p-5">
					<DrawPickerCard
						isBusy={placeManyBets.isPending}
						limits={limits}
						onRefresh={() => void refreshBetSlipData()}
						onSelectedGameTypeChange={setSelectedGameType}
						onSelectedDrawChange={setSelectedDrawId}
						openDraws={visibleOpenDraws}
						openDrawCounts={drawGameCounts}
						selectedDraw={selectedDraw}
						selectedDrawId={selectedDrawId}
						selectedGameType={selectedGameType}
					/>

					<NumberBoard
						gameType={selectedDraw?.gameType ?? selectedGameType}
						onClearNumbers={clearNumbers}
						onToggleNumber={toggleNumber}
						recentNumbers={recentNumbers}
						selectedNumbers={selectedNumbers}
					/>
				</div>

				<aside className="hidden space-y-4 lg:sticky lg:top-28 lg:block lg:self-start">
					<SectionCard
						eyebrow={t("bets.slip.betSlip")}
						title={t("bets.slip.selectedNumbers")}
					>
						<div className="p-4">
							<BetSlipFields
								amount={amount}
								feedback={feedback}
								isBusy={placeManyBets.isPending}
								isSubmitDisabled={submitDisabled}
								limits={limits}
								numberLimits={selectedNumberLimits}
								onAmountChange={setAmount}
								onNumberRemove={removeNumber}
								placeError={placeManyBets.error}
								selectedNumbers={selectedNumbers}
								totalStake={totalStake}
								warnings={limitWarnings}
							/>
							{slipWarning ? (
								<div className="mt-3 rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">
									{slipWarning}
								</div>
							) : null}
						</div>
					</SectionCard>

					<SectionCard
						action={
							<span className="subtle-count-chip numeric">
								{pendingBets.length}
							</span>
						}
						eyebrow={t("bets.slip.liveTickets")}
						title={t("bets.slip.pendingBets")}
					>
						<div className="p-4">
							<PendingSidebar drawsById={drawsById} rows={pendingBets} />
						</div>
					</SectionCard>
				</aside>
			</section>

			<MobileBetSlip
				amount={amount}
				amountValue={amountValue}
				feedback={feedback}
				isBusy={placeManyBets.isPending}
				isSubmitDisabled={submitDisabled}
				limits={limits}
				numberLimits={selectedNumberLimits}
				onAmountChange={setAmount}
				onNumberRemove={removeNumber}
				placeError={placeManyBets.error}
				selectedNumbers={selectedNumbers}
				slipWarning={slipWarning}
				totalStake={totalStake}
				warnings={limitWarnings}
			/>
		</form>
	);
}
