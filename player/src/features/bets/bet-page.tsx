import { BetSlipFields } from "./components/bet-slip-fields";
import { BetPageHeader } from "./components/bet-page-header";
import { BetConfirmationSheet } from "./components/bet-confirmation-sheet";
import { DrawPickerCard } from "./components/draw-picker-card";
import { MobileBetSlip } from "./components/mobile-bet-slip";
import { NumberBoard } from "./components/number-board";
import { PendingSidebar } from "./components/pending-sidebar";
import { type InitialBetSelection, useBetSlip } from "./hooks/use-bet-slip";
import { SectionCard } from "@/components/premium";
import { Check } from "lucide-react";
import { useTranslation } from "react-i18next";
import { formatDateTime } from "./utils/bet-formatters";

function MobileBetProgress({
	hasAmount,
	hasDraw,
	hasNumbers,
	isReviewed,
}: {
	hasAmount: boolean;
	hasDraw: boolean;
	hasNumbers: boolean;
	isReviewed: boolean;
}) {
	const { t } = useTranslation();
	const steps = [
		{ complete: hasDraw, label: t("bets.progress.market") },
		{ complete: hasNumbers, label: t("bets.progress.numbers") },
		{ complete: hasAmount, label: t("bets.progress.stake") },
		{ complete: isReviewed, label: t("bets.progress.review") },
	];
	const currentStep = steps.findIndex((step) => !step.complete);

	return (
		<ol aria-label={t("bets.progress.label")} className="mobile-bet-progress lg:hidden">
			{steps.map((step, index) => {
				const isCurrent = index === (currentStep === -1 ? steps.length - 1 : currentStep);

				return (
					<li
						className={[step.complete ? "is-complete" : "", isCurrent ? "is-current" : ""].join(" ")}
						key={step.label}
					>
						<span aria-hidden="true">{step.complete ? <Check className="size-3" /> : index + 1}</span>
						<strong>{step.label}</strong>
					</li>
				);
			})}
		</ol>
	);
}

export function BetPage({ initialSelection }: { initialSelection?: InitialBetSelection }) {
	const { i18n, t } = useTranslation();
	const {
		addNumbers,
		amount,
		amountValue,
		clearNumbers,
		closeConfirmation,
		confirmPlacement,
		dismissReceipt,
		drawsById,
		drawGameCounts,
		feedback,
		isDrawsLoading,
		isDrawsError,
		isDrawsRefreshing,
		isConfirmationOpen,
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
	const selectedDrawSummary = selectedDraw
		? `${selectedDraw.gameType === "three_d" ? "3D" : "2D"} · ${selectedDraw.name} · ${t("bets.drawContext.closes", { time: formatDateTime(selectedDraw.closeAt, i18n.resolvedLanguage ?? i18n.language) })}`
		: null;

	return (
		<form
			className="ob-bet-workspace space-y-5 pb-[calc(9rem+env(safe-area-inset-bottom))] lg:pb-0"
			onSubmit={submit}
		>
			<BetPageHeader
				openDrawCount={openDraws.length}
				pendingBetCount={pendingBets.length}
				player={player}
			/>
			<MobileBetProgress
				hasAmount={amountValue > 0}
				hasDraw={Boolean(selectedDraw)}
				hasNumbers={selectedNumbers.length > 0}
				isReviewed={reviewStatus === "valid"}
			/>

			<section className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_380px] xl:gap-5">
				<div className="ob-bet-main min-w-0">
					<DrawPickerCard
						isBusy={placeManyBets.isPending || isDrawsRefreshing}
						isLoadError={isDrawsError}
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
						unavailableNumbers={rejectedNumbers}
						recentNumbers={recentNumbers}
						selectedNumbers={selectedNumbers}
					/>
				</div>

				<aside className="hidden space-y-4 lg:sticky lg:top-28 lg:block lg:self-start">
					<section className="ob-bet-slip-desktop">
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
								selectedDrawSummary={selectedDrawSummary}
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
				selectedDrawSummary={selectedDrawSummary}
				rejectedNumberDetails={rejectedNumberDetails}
				rejectedNumbers={rejectedNumbers}
				reviewMessage={reviewMessage}
				reviewStatus={reviewStatus}
				selectedNumbers={selectedNumbers}
				slipWarning={slipWarning}
				totalStake={totalStake}
				warnings={limitWarnings}
			/>
			{selectedDraw ? (
				<BetConfirmationSheet
					amount={amountValue}
					balance={player?.walletBalance ?? 0}
					closeAt={selectedDraw.closeAt}
					drawName={selectedDraw.name}
					gameType={selectedDraw.gameType}
					isBusy={placeManyBets.isPending}
					numbers={selectedNumbers}
					odds={limits?.defaultOdds ?? null}
					onClose={closeConfirmation}
					onConfirm={confirmPlacement}
					onRemove={removeNumber}
					open={isConfirmationOpen}
					reviewReady={reviewStatus === "valid"}
					total={totalStake}
				/>
			) : null}
		</form>
	);
}
