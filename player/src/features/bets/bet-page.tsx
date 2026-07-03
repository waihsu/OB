import { BetPageHeader } from "./components/bet-page-header";
import { BetSlipFields } from "./components/bet-slip-fields";
import { DrawPickerCard } from "./components/draw-picker-card";
import { MobileBetSlip } from "./components/mobile-bet-slip";
import { NumberBoard } from "./components/number-board";
import { PendingSidebar } from "./components/pending-sidebar";
import { type InitialBetSelection, useBetSlip } from "./hooks/use-bet-slip";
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
				<div className="premium-card min-w-0 p-3 sm:p-5">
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
					<section className="premium-card p-4">
						<div className="section-eyebrow">{t("bets.slip.betSlip")}</div>
						<h2 className="type-title-sm mt-1 font-semibold">
							{t("bets.slip.selectedNumbers")}
						</h2>

						<div className="mt-4">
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
					</section>

					<section className="premium-card p-4">
						<div className="section-eyebrow">{t("bets.slip.liveTickets")}</div>
						<h3 className="mt-1 text-base font-semibold">
							{t("bets.slip.pendingBets")}
							<span className="numeric ml-2 rounded-full border border-white/10 bg-white/7 px-2 py-0.5 text-xs text-muted-foreground">
								{pendingBets.length}
							</span>
						</h3>
						<div className="mt-4">
							<PendingSidebar drawsById={drawsById} rows={pendingBets} />
						</div>
					</section>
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
