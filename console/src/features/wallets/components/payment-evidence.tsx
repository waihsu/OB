import { Eye, ExternalLink, FileImage, Hash, Phone, UserRound, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { WalletRequest } from "@/entities/operations/types";
import { formatAmount, paymentMethodLabel } from "../utils/wallet-formatters";

export function PaymentEvidenceCell({
	onPreviewProof,
	request,
}: {
	onPreviewProof: (request: WalletRequest) => void;
	request: WalletRequest;
}) {
	return (
		<div className="space-y-2.5">
			<div className="flex min-w-0 flex-wrap items-center gap-2">
				<span className="rounded-md bg-muted px-2 py-1 text-xs font-semibold text-foreground">
					{paymentMethodLabel(request.paymentMethod)}
				</span>
				{request.paymentReference ? (
					<span className="inline-flex min-w-0 max-w-full items-center gap-1 rounded-md bg-amber-50 px-2 py-1 text-xs font-semibold text-amber-700 ring-1 ring-amber-600/20">
						<Hash className="size-3.5 shrink-0" />
						<span className="truncate">Last 6: {request.paymentReference}</span>
					</span>
				) : (
					<span className="rounded-md bg-muted/70 px-2 py-1 text-xs text-muted-foreground">
						No transaction last 6
					</span>
				)}
			</div>

			<div className="rounded-md border bg-muted/15 p-3 text-xs">
				<div className="grid gap-3 sm:grid-cols-2">
					<div className="min-w-0">
						<div className="text-muted-foreground">Admin receiver</div>
						<div className="mt-1 truncate font-semibold text-foreground">
							{request.paymentAccountName ?? "-"}
						</div>
						<div className="mt-1 inline-flex max-w-full items-center gap-1 text-muted-foreground">
							<Phone className="size-3.5 shrink-0" />
							<span className="truncate">{request.paymentPhone ?? "-"}</span>
						</div>
					</div>
					<div className="min-w-0">
						<div className="text-muted-foreground">Player sender</div>
						<div className="mt-1 inline-flex max-w-full items-center gap-1 font-semibold text-foreground">
							<UserRound className="size-3.5 shrink-0" />
							<span className="truncate">{request.senderAccountName ?? "-"}</span>
						</div>
						<div className="mt-1 inline-flex max-w-full items-center gap-1 text-muted-foreground">
							<Phone className="size-3.5 shrink-0" />
							<span className="truncate">{request.senderPhone ?? "-"}</span>
						</div>
					</div>
				</div>
			</div>
			{request.paymentProofUrl ? (
				<div className="flex flex-wrap gap-2">
					<Button
						onClick={() => onPreviewProof(request)}
						size="sm"
						type="button"
						variant="outline"
					>
						<Eye className="size-4" />
						<span>Preview proof</span>
					</Button>
					<a
						className="inline-flex h-9 items-center gap-2 rounded-md border border-primary/25 bg-primary/10 px-3 text-xs font-semibold text-primary transition hover:bg-primary/15"
						href={request.paymentProofUrl}
						rel="noreferrer"
						target="_blank"
					>
						<ExternalLink className="size-3.5" />
						<span>Open</span>
					</a>
				</div>
			) : (
				<div className="inline-flex h-9 items-center gap-2 rounded-md border border-destructive/25 bg-destructive/10 px-3 text-xs font-semibold text-destructive">
					<FileImage className="size-4" />
					<span>Proof missing</span>
				</div>
			)}
		</div>
	);
}

export function ProofPreviewDialog({
	onClose,
	request,
}: {
	onClose: () => void;
	request: WalletRequest | null;
}) {
	if (!request?.paymentProofUrl) {
		return null;
	}

	return (
		<div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
			<div
				aria-modal="true"
				className="flex max-h-[92vh] w-full max-w-5xl flex-col overflow-hidden rounded-md border bg-background shadow-2xl"
				role="dialog"
			>
				<div className="flex items-start justify-between gap-3 border-b px-4 py-3">
					<div className="min-w-0">
						<div className="text-xs uppercase text-muted-foreground">
							Payment proof
						</div>
						<h2 className="mt-1 text-sm font-semibold">
							{request.userName} / {formatAmount(request.amount)}
						</h2>
						<div className="mt-1 break-all text-xs text-muted-foreground">
							{paymentMethodLabel(request.paymentMethod)} /{" "}
							{request.paymentReference
								? `Last 6: ${request.paymentReference}`
								: "No transaction last 6"}
						</div>
					</div>
					<div className="flex shrink-0 items-center gap-2">
						<a
							className="inline-flex h-9 items-center gap-2 rounded-md border px-3 text-xs font-semibold transition hover:bg-muted"
							href={request.paymentProofUrl}
							rel="noreferrer"
							target="_blank"
						>
							<ExternalLink className="size-4" />
							<span>Open</span>
						</a>
						<Button onClick={onClose} size="icon" type="button" variant="outline">
							<X className="size-4" />
						</Button>
					</div>
				</div>
				<div className="min-h-0 flex-1 bg-black/5 p-4">
					<img
						alt={`Payment proof for ${request.userName}`}
						className="mx-auto max-h-[76vh] max-w-full rounded-md border bg-background object-contain"
						src={request.paymentProofUrl}
					/>
				</div>
				<div className="grid gap-2 border-t px-4 py-3 text-xs text-muted-foreground sm:grid-cols-3">
					<div>
						<span className="font-medium text-foreground">Sender:</span>{" "}
						{request.senderAccountName ?? "-"}
					</div>
					<div>
						<span className="font-medium text-foreground">Phone:</span>{" "}
						{request.senderPhone ?? "-"}
					</div>
					<div className="break-all">
						<span className="font-medium text-foreground">Receiver:</span>{" "}
						{request.paymentAccountName ?? "-"}
					</div>
				</div>
			</div>
		</div>
	);
}
