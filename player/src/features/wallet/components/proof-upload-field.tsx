import { CheckCircle2, ImageUp, Loader2 } from "lucide-react";

export function ProofUploadField({
	disabled,
	isUploading,
	paymentProofUrl,
	uploadProgress,
	uploadProof,
}: {
	disabled: boolean;
	isUploading: boolean;
	paymentProofUrl: string;
	uploadProgress: number;
	uploadProof: (file: File) => Promise<void>;
}) {
	return (
		<div className="space-y-2">
			<span className="text-sm font-medium">Screenshot proof</span>
			<label className="premium-panel flex min-h-32 cursor-pointer flex-col justify-center gap-3 p-4 transition hover:border-emerald-300/40 hover:bg-white/8">
				<input
					accept="image/*"
					className="sr-only"
					disabled={disabled || isUploading}
					onChange={(event) => {
						const file = event.target.files?.[0];
						event.target.value = "";

						if (file) {
							void uploadProof(file);
						}
					}}
					type="file"
				/>
				<div className="flex items-center gap-3 sm:gap-4">
					<div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-white/10">
						{isUploading ? (
							<Loader2 className="size-5 animate-spin text-emerald-200" />
						) : paymentProofUrl ? (
							<CheckCircle2 className="size-5 text-emerald-200" />
						) : (
							<ImageUp className="size-5 text-muted-foreground" />
						)}
					</div>
					<div className="min-w-0">
						<div className="text-sm font-semibold">
							{isUploading
								? "Uploading screenshot"
								: paymentProofUrl
									? "Screenshot ready"
									: "Upload receipt screenshot"}
						</div>
						<div className="mt-1 text-xs text-muted-foreground">
							{isUploading ? `${uploadProgress}% uploaded` : "Image only, up to 4MB."}
						</div>
					</div>
				</div>
				{isUploading ? (
					<div className="h-1.5 overflow-hidden rounded-full bg-white/10">
						<div
							className="h-full rounded-full bg-emerald-300 transition-all"
							style={{ width: `${uploadProgress}%` }}
						/>
					</div>
				) : null}
				{paymentProofUrl ? (
					<a
						className="truncate text-xs font-medium text-emerald-200 hover:underline"
						href={paymentProofUrl}
						onClick={(event) => event.stopPropagation()}
						rel="noreferrer"
						target="_blank"
					>
						View uploaded proof
					</a>
				) : null}
			</label>
		</div>
	);
}
