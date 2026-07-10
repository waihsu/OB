import { BetSlipFields } from "./components/bet-slip-fields";
import { BetPageHeader } from "./components/bet-page-header";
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
		addNumbers,
		amount,
		amountValue,
		clearNumbers,
		dismissReceipt,
		drawsById,
		drawGameCounts,
		feedback,
		isDrawsLoading,
		isDrawsRefreshing,
		limitWarnings,
		limits,
		lastReceipt,
		openDraws,
		pendingBets,
		placeManyBets,
		player,
		recentNumbers,
		refreshBetSlipData,
		rejectedNumberDetails,
		rejectedNumbers,
		removeNumber,
		removeRejectedNumbers,
		reviewMessage,
		reviewSlip,
		reviewStatus,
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
		<form
			className="bet-workspace space-y-5 pb-[calc(9rem+env(safe-area-inset-bottom))] lg:pb-0"
			onSubmit={submit}
		>
			<BetPageHeader
				openDrawCount={openDraws.length}
				pendingBetCount={pendingBets.length}
				player={player}
			/>

			<section className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_380px] xl:gap-5">
				<div className="premium-system-card bet-main-panel min-w-0 p-3 sm:p-5">
					<DrawPickerCard
						isBusy={placeManyBets.isPending || isDrawsRefreshing}
						isLoading={isDrawsLoading}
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
						isEnabled={Boolean(selectedDraw)}
						onAddNumbers={addNumbers}
						onClearNumbers={clearNumbers}
						onToggleNumber={toggleNumber}
						recentNumbers={recentNumbers}
						selectedNumbers={selectedNumbers}
					/>
				</div>

				<aside className="hidden space-y-4 lg:sticky lg:top-28 lg:block lg:self-start">
					<section className="premium-system-card bet-slip-desktop-card p-4">
						<BetSlipFields
							amount={amount}
							dismissReceipt={dismissReceipt}
							feedback={feedback}
							isBusy={placeManyBets.isPending}
							isSubmitDisabled={submitDisabled}
							limits={limits}
							lastReceipt={lastReceipt}
							numberLimits={selectedNumberLimits}
							onAmountChange={setAmount}
							onNumberRemove={removeNumber}
							onRejectedNumbersRemove={removeRejectedNumbers}
							onReview={reviewSlip}
							placeError={placeManyBets.error}
							rejectedNumberDetails={rejectedNumberDetails}
							rejectedNumbers={rejectedNumbers}
							reviewMessage={reviewMessage}
							reviewStatus={reviewStatus}
							selectedNumbers={selectedNumbers}
							totalStake={totalStake}
							warnings={limitWarnings}
						/>
						{slipWarning ? (
							<div className="mt-3 rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">
								{slipWarning}
							</div>
						) : null}
					</section>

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
				dismissReceipt={dismissReceipt}
				feedback={feedback}
				isBusy={placeManyBets.isPending}
				isSubmitDisabled={submitDisabled}
				limits={limits}
				lastReceipt={lastReceipt}
				numberLimits={selectedNumberLimits}
				onAmountChange={setAmount}
				onNumberRemove={removeNumber}
				onRejectedNumbersRemove={removeRejectedNumbers}
				onReview={reviewSlip}
				placeError={placeManyBets.error}
				rejectedNumberDetails={rejectedNumberDetails}
				rejectedNumbers={rejectedNumbers}
				reviewMessage={reviewMessage}
				reviewStatus={reviewStatus}
				selectedNumbers={selectedNumbers}
				slipWarning={slipWarning}
				totalStake={totalStake}
				warnings={limitWarnings}
			/>
		</form>
	);
}
