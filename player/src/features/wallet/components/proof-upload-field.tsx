import { CheckCircle2, ImageUp, Loader2 } from "lucide-react";
import { useTranslation } from "react-i18next";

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
	const { t } = useTranslation();

	return (
		<div className="space-y-2">
			<span className="text-sm font-medium">{t("wallet.upload.label")}</span>
			<label className="premium-panel wallet-proof-upload flex min-h-32 cursor-pointer flex-col justify-center gap-3 p-4 transition hover:border-emerald-300/40 hover:bg-white/8">
				<input
					accept="image/*"
					aria-label={t("wallet.upload.uploadReceipt")}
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
								? t("wallet.upload.uploading")
								: paymentProofUrl
									? t("wallet.upload.ready")
									: t("wallet.upload.uploadReceipt")}
						</div>
						<div className="mt-1 text-xs text-muted-foreground">
							{isUploading ? (
								<span aria-live="polite" role="status">
									{t("wallet.upload.uploadedProgress", { progress: uploadProgress })}
								</span>
							) : paymentProofUrl ? (
								<span aria-live="polite" role="status">{t("wallet.upload.ready")}</span>
							) : (
								t("wallet.upload.imageHint")
							)}
						</div>
					</div>
				</div>
				{isUploading ? (
					<div
						aria-label={t("wallet.upload.progressLabel")}
						aria-valuemax={100}
						aria-valuemin={0}
						aria-valuenow={uploadProgress}
						className="h-1.5 overflow-hidden rounded-full bg-white/10"
						role="progressbar"
					>
						<div
							aria-hidden="true"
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
						{t("wallet.actions.viewUploadedProof")}
					</a>
				) : null}
			</label>
		</div>
	);
}
