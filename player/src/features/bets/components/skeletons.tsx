export function BettingSkeleton({ className }: { className?: string }) {
	return (
		<div
			className={[
				"animate-pulse rounded-lg bg-[linear-gradient(90deg,rgba(255,255,255,0.055),rgba(255,255,255,0.12),rgba(255,255,255,0.055))]",
				className,
			]
				.filter(Boolean)
				.join(" ")}
		/>
	);
}

export function DrawPickerSkeleton() {
	return (
		<div className="premium-panel mt-4 space-y-3 p-4">
			<BettingSkeleton className="h-4 w-28" />
			<BettingSkeleton className="h-8 w-full" />
			<div className="grid grid-cols-2 gap-2">
				<BettingSkeleton className="h-10" />
				<BettingSkeleton className="h-10" />
			</div>
		</div>
	);
}
