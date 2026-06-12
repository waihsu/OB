import {
	CheckCircle2,
	ImageUp,
	Loader2,
	Plus,
	RefreshCcw,
	WalletCards,
	XCircle,
} from "lucide-react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { FormEvent } from "react";
import { useEffect, useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { ConfirmActionButton } from "@/components/confirm-action";
import { useToast } from "@/components/toast-context";
import { operationsApi } from "@/entities/operations/api";
import type {
	PaymentAccount,
	WalletPaymentMethod,
	WalletRequest,
	WalletRequestType,
} from "@/entities/operations/types";
import { ApiError } from "@/shared/api/http";
import { API_BASE_URL } from "@/shared/api/config";
import { queryKeys } from "@/shared/api/query-keys";

const formatAmount = (value: number) =>
	new Intl.NumberFormat("en-US").format(value);

const createClientIdempotencyKey = () =>
	typeof crypto !== "undefined" && "randomUUID" in crypto
		? crypto.randomUUID()
		: `${Date.now()}-${Math.random().toString(36).slice(2)}`;

const formatDateTime = (value: string) =>
	new Intl.DateTimeFormat("en", {
		dateStyle: "medium",
		timeStyle: "short",
	}).format(new Date(value));

const getErrorMessage = (error: unknown) => {
	if (error instanceof ApiError) {
		return error.message;
	}

	if (error instanceof Error) {
		return error.message;
	}

	return "Something went wrong";
};

const statusClass = (status: WalletRequest["status"]) => {
	switch (status) {
		case "approved":
			return "text-emerald-700";
		case "cancelled":
		case "rejected":
			return "text-rose-700";
		case "pending":
			return "text-amber-700";
	}
};

const paymentMethodLabel = (method: WalletPaymentMethod) => {
	switch (method) {
		case "cash":
			return "Cash";
		case "kpay":
			return "KPay";
		case "wavepay":
			return "WavePay";
	}
};

const isPaymentAccountReady = (account: PaymentAccount | undefined) =>
	Boolean(account?.enabled && account.accountName.trim() && account.phone.trim());

const paymentAccountLabel = (account: PaymentAccount) =>
	account.label || `${paymentMethodLabel(account.method)} ${account.phone}`;

type WalletProofUploadResponse = {
	key: string;
	name: string;
	url: string;
};

const uploadWalletProof = async (file: File) => {
	const formData = new FormData();
	formData.append("file", file);

	const response = await fetch(`${API_BASE_URL}/player/wallet-proof`, {
		body: formData,
		credentials: "include",
		method: "POST",
	});
	const payload = await response.json().catch(() => null);

	if (!response.ok || !payload?.ok) {
		throw new ApiError({
			code: payload?.error?.code ?? "UPLOAD_FAILED",
			details: payload?.error?.details,
			message: payload?.error?.message ?? "Screenshot upload failed.",
			requestId: payload?.requestId,
			status: response.status,
		});
	}

	return payload.data as WalletProofUploadResponse;
};

function RequestForm() {
	const queryClient = useQueryClient();
	const { showToast } = useToast();
	const paymentAccounts = useQuery({
		queryFn: operationsApi.getPaymentAccounts,
		queryKey: queryKeys.paymentAccounts(),
	});
	const [type, setType] = useState<WalletRequestType>("deposit");
	const [paymentAccountId, setPaymentAccountId] = useState("");
	const [senderAccountName, setSenderAccountName] = useState("");
	const [senderPhone, setSenderPhone] = useState("");
	const [paymentReference, setPaymentReference] = useState("");
	const [paymentProofUrl, setPaymentProofUrl] = useState("");
	const [amount, setAmount] = useState("1000");
	const [note, setNote] = useState("");
	const [feedback, setFeedback] = useState<string | null>(null);
	const [uploadProgress, setUploadProgress] = useState(0);
	const [isUploading, setIsUploading] = useState(false);
	const availableAccounts = useMemo(
		() => (paymentAccounts.data?.accounts ?? []).filter(isPaymentAccountReady),
		[paymentAccounts.data],
	);
	const receiver = availableAccounts.find(
		(account) => account.id === paymentAccountId,
	);
	const paymentMethod: WalletPaymentMethod = receiver?.method ?? "cash";
	const receiverReady = Boolean(receiver);
	const numericAmount = Number(amount);
	const canSubmit =
		numericAmount > 0 &&
		receiverReady &&
		Boolean(senderAccountName.trim()) &&
		Boolean(senderPhone.trim()) &&
		Boolean(paymentReference.trim()) &&
		Boolean(paymentProofUrl.trim());
	const groupedAccounts = useMemo(() => {
		const groups = new Map<Exclude<WalletPaymentMethod, "cash">, PaymentAccount[]>();

		for (const account of availableAccounts) {
			groups.set(account.method, [...(groups.get(account.method) ?? []), account]);
		}

		return Array.from(groups.entries());
	}, [availableAccounts]);

	useEffect(() => {
		if (paymentAccountId && availableAccounts.some((account) => account.id === paymentAccountId)) {
			return;
		}

		setPaymentAccountId(availableAccounts[0]?.id ?? "");
	}, [availableAccounts, paymentAccountId]);

	const createRequest = useMutation({
		mutationFn: operationsApi.createWalletRequest,
		onSuccess: async () => {
			setNote("");
			setSenderAccountName("");
			setSenderPhone("");
			setPaymentReference("");
			setPaymentProofUrl("");
			setFeedback("Wallet request submitted.");
			await queryClient.invalidateQueries({
				queryKey: queryKeys.walletRequests(),
			});
			showToast({
				message: `${paymentMethodLabel(paymentMethod)} ${type} request for ${formatAmount(Number(amount))}.`,
				title: "Wallet request submitted",
				tone: "success",
			});
		},
		onError: (error) => {
			showToast({
				message: getErrorMessage(error),
				title: "Wallet request failed",
				tone: "error",
			});
		},
	});

	const uploadProof = async (file: File) => {
		setFeedback(null);
		setUploadProgress(20);
		setIsUploading(true);

		try {
			const uploaded = await uploadWalletProof(file);
			setPaymentProofUrl(uploaded.url);
			setFeedback("Screenshot uploaded.");
			setUploadProgress(100);
			showToast({
				message: uploaded.name,
				title: "Screenshot uploaded",
				tone: "success",
			});
		} catch (error) {
			const message = getErrorMessage(error);
			setFeedback(message);
			setUploadProgress(0);
			showToast({
				message,
				title: "Screenshot upload failed",
				tone: "error",
			});
		} finally {
			setIsUploading(false);
		}
	};

	const submit = (event: FormEvent<HTMLFormElement>) => {
		event.preventDefault();
		setFeedback(null);

		if (!receiver) {
			const message = "Select an official payment account configured by admin.";
			setFeedback(message);
			showToast({
				message,
				title: "Payment account unavailable",
				tone: "error",
			});
			return;
		}

		if (!canSubmit) {
			const message =
				"Sender name, sender phone, transaction ID, and screenshot proof are required.";
			setFeedback(message);
			showToast({
				message,
				title: "Transfer details incomplete",
				tone: "error",
			});
			return;
		}

		createRequest.mutate({
			amount: Number(amount),
			idempotencyKey: createClientIdempotencyKey(),
			note: note.trim() || undefined,
			paymentAccountId: receiver.id,
			paymentMethod,
			paymentProofUrl: paymentProofUrl.trim() || undefined,
			paymentReference: paymentReference.trim() || undefined,
			senderAccountName: senderAccountName.trim() || undefined,
			senderPhone: senderPhone.trim() || undefined,
			type,
		});
	};

	return (
		<form className="premium-card" onSubmit={submit}>
			<div className="flex flex-col gap-3 border-b border-white/10 px-4 py-4 sm:flex-row sm:items-start sm:justify-between">
				<div>
					<div className="section-eyebrow">Wallet desk</div>
					<h2 className="text-base font-semibold">New wallet request</h2>
					<p className="mt-1 text-sm text-muted-foreground">
						Send transfer details and proof for operator review.
					</p>
				</div>
				<div className="rounded-lg border border-white/10 bg-white/6 px-3 py-2 text-sm">
					<div className="text-xs text-muted-foreground">Request amount</div>
					<div className="numeric mt-1 font-semibold">{formatAmount(numericAmount || 0)}</div>
				</div>
			</div>
			<div className="grid gap-5 p-4 lg:grid-cols-[minmax(0,1fr)_minmax(300px,0.48fr)]">
				<div className="space-y-4">
					<div className="grid gap-3 sm:grid-cols-3">
						<div className="space-y-2">
							<span className="text-sm font-medium">Type</span>
							<div className="grid grid-cols-2 gap-2 sm:grid-cols-1">
								{(["deposit", "withdrawal"] as WalletRequestType[]).map((requestType) => (
									<button
										className={[
											"h-11 rounded-lg border px-3 text-left text-sm font-semibold capitalize transition",
											type === requestType
												? "border-emerald-300 bg-emerald-400 text-slate-950"
												: "border-white/10 bg-white/7 text-muted-foreground hover:bg-white/10 hover:text-foreground",
										].join(" ")}
										disabled={createRequest.isPending}
										key={requestType}
										onClick={() => setType(requestType)}
										type="button"
									>
										{requestType}
									</button>
								))}
							</div>
						</div>
						<label className="space-y-2 sm:col-span-2">
							<span className="text-sm font-medium">Payment account</span>
							<select
								className="input-premium"
								disabled={createRequest.isPending}
								onChange={(event) => setPaymentAccountId(event.target.value)}
								required
								value={paymentAccountId}
							>
								<option value="">Select account</option>
								{groupedAccounts.map(([method, accounts]) => (
									<optgroup key={method} label={paymentMethodLabel(method)}>
										{accounts.map((account) => (
											<option key={account.id} value={account.id}>
												{paymentAccountLabel(account)} - {account.phone}
											</option>
										))}
									</optgroup>
								))}
							</select>
							{paymentAccounts.isPending ? (
								<div className="flex items-center gap-2 text-xs text-muted-foreground">
									<Loader2 className="size-3 animate-spin" />
									<span>Loading payment accounts</span>
								</div>
							) : null}
						</label>
					</div>

					<label className="space-y-2">
						<span className="text-sm font-medium">Amount</span>
						<input
							className="input-premium"
							disabled={createRequest.isPending}
							min={1}
							onChange={(event) => setAmount(event.target.value)}
							required
							type="number"
							value={amount}
						/>
					</label>
					<div className="flex flex-wrap gap-2">
						{[1000, 5000, 10_000, 50_000].map((quickAmount) => (
							<button
								className={[
									"inline-flex h-9 items-center rounded-lg border px-3 text-sm font-semibold transition",
									amount === String(quickAmount)
										? "border-emerald-300 bg-emerald-400 text-slate-950"
										: "border-white/10 bg-white/7 hover:border-emerald-300/80 hover:bg-emerald-400/14 hover:text-emerald-100",
								].join(" ")}
								disabled={createRequest.isPending}
								key={quickAmount}
								onClick={() => setAmount(String(quickAmount))}
								type="button"
							>
								{formatAmount(quickAmount)}
							</button>
						))}
					</div>

					<div className="grid gap-3 sm:grid-cols-2">
						<label className="space-y-2">
							<span className="text-sm font-medium">Sender name</span>
							<input
								className="input-premium"
								disabled={createRequest.isPending}
								maxLength={100}
								onChange={(event) => setSenderAccountName(event.target.value)}
								placeholder="Name used in payment app"
								required
								value={senderAccountName}
							/>
						</label>
						<label className="space-y-2">
							<span className="text-sm font-medium">Sender phone</span>
							<input
								className="input-premium"
								disabled={createRequest.isPending}
								maxLength={30}
								onChange={(event) => setSenderPhone(event.target.value)}
								placeholder="09..."
								required
								value={senderPhone}
							/>
						</label>
					</div>
					<label className="space-y-2">
						<span className="text-sm font-medium">Transaction ID</span>
						<input
							className="input-premium"
							disabled={createRequest.isPending}
							maxLength={100}
							onChange={(event) => setPaymentReference(event.target.value)}
							placeholder="Transaction ID"
							required
							value={paymentReference}
						/>
					</label>
				</div>

				<div className="space-y-4">
					<div
						className={`rounded-lg border p-4 ${
							receiverReady
								? "border-emerald-300/24 bg-emerald-300/8"
								: "border-amber-300/28 bg-amber-300/10"
						}`}
					>
						<div className="text-sm font-semibold">Official payment account</div>
						{receiverReady && receiver ? (
							<div className="mt-3 space-y-3">
								<div>
									<div className="text-xs uppercase text-muted-foreground">Receiver</div>
									<div className="mt-1 font-semibold">
										{paymentAccountLabel(receiver)}
									</div>
								</div>
								<div className="grid grid-cols-2 gap-2">
									<div>
										<div className="text-xs uppercase text-muted-foreground">
											Account name
										</div>
										<div className="mt-1 truncate font-semibold">{receiver.accountName}</div>
									</div>
									<div>
										<div className="text-xs uppercase text-muted-foreground">Phone</div>
										<div className="numeric mt-1 font-semibold">{receiver.phone}</div>
									</div>
								</div>
								<div className="rounded-lg bg-slate-950/28 px-3 py-2 text-xs text-muted-foreground">
									{receiver.instructions || "Send payment before submitting."}
								</div>
							</div>
						) : (
							<div className="mt-3 text-sm text-muted-foreground">
								Admin needs to enable at least one payment account before players can submit.
							</div>
						)}
					</div>

					<div className="space-y-2">
						<span className="text-sm font-medium">Screenshot proof</span>
						<label className="premium-panel flex min-h-32 cursor-pointer flex-col justify-center gap-3 p-4 transition hover:border-emerald-300/40 hover:bg-white/8">
							<input
								accept="image/*"
								className="sr-only"
								disabled={createRequest.isPending || isUploading}
								onChange={(event) => {
									const file = event.target.files?.[0];
									event.target.value = "";

									if (file) {
										void uploadProof(file);
									}
								}}
								type="file"
							/>
							<div className="flex items-center gap-3">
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
										{isUploading
											? `${uploadProgress}% uploaded`
											: "Image only, up to 4MB."}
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
				</div>

				<label className="space-y-2 lg:col-span-2">
					<span className="text-sm font-medium">Note</span>
					<input
						className="input-premium"
						disabled={createRequest.isPending}
						maxLength={500}
						onChange={(event) => setNote(event.target.value)}
						placeholder="Optional"
						value={note}
					/>
				</label>
			</div>
			<div className="flex flex-col gap-3 border-t border-white/10 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
				<div className="text-sm text-muted-foreground">
					Withdrawals require enough wallet balance.
				</div>
				<Button
					className="h-11"
					disabled={createRequest.isPending || isUploading || !canSubmit}
					type="submit"
				>
					{createRequest.isPending ? (
						<Loader2 className="size-4 animate-spin" />
					) : (
						<Plus className="size-4" />
					)}
					<span>Submit</span>
				</Button>
			</div>
			{createRequest.isError || feedback ? (
				<div
					className={`border-t border-white/10 px-4 py-3 text-sm ${
						createRequest.isError ? "text-destructive" : "text-muted-foreground"
					}`}
				>
					{createRequest.isError
						? getErrorMessage(createRequest.error)
						: feedback}
				</div>
			) : null}
		</form>
	);
}

function RequestTable({
	isLoading,
	rows,
}: {
	isLoading: boolean;
	rows: WalletRequest[];
}) {
	const queryClient = useQueryClient();
	const { showToast } = useToast();
	const cancelRequest = useMutation({
		mutationFn: operationsApi.cancelWalletRequest,
		onSuccess: async () => {
			await queryClient.invalidateQueries({
				queryKey: queryKeys.walletRequests(),
			});
			showToast({
				message: "The request was cancelled and moved out of pending review.",
				title: "Wallet request cancelled",
				tone: "success",
			});
		},
		onError: (error) => {
			showToast({
				message: getErrorMessage(error),
				title: "Cancel failed",
				tone: "error",
			});
		},
	});

	if (isLoading) {
		return (
			<div className="premium-card flex items-center gap-2 px-4 py-4 text-sm text-muted-foreground">
				<Loader2 className="size-4 animate-spin" />
				<span>Loading requests</span>
			</div>
		);
	}

	if (rows.length === 0) {
		return (
			<div className="premium-card px-4 py-8 text-center text-sm text-muted-foreground">
				No wallet requests yet. Deposit or withdraw to start tracking.
			</div>
		);
	}

	return (
		<section className="premium-card">
			<div className="border-b border-white/10 px-4 py-3">
				<div className="section-eyebrow">Status</div>
				<h2 className="text-base font-semibold">Request tracking</h2>
				<p className="mt-1 text-sm text-muted-foreground">
					Follow deposits and withdrawals from pending to completed.
				</p>
			</div>
			<div className="grid gap-3 p-4">
				{rows.map((request) => (
					<div className="premium-panel p-4" key={request.id}>
						<div className="flex items-start justify-between gap-3">
							<div>
								<div className="text-sm text-muted-foreground capitalize">
									{request.type}
								</div>
								<div className="type-title numeric mt-1 font-semibold">
									{formatAmount(request.amount)}
								</div>
							</div>
							<div className={`status-pill bg-white/90 capitalize ${statusClass(request.status)}`}>
								{request.status}
							</div>
						</div>
						<div className="mt-4 grid gap-2 text-sm sm:grid-cols-2 lg:grid-cols-4">
							<div className="metric-tile">
								<div className="text-xs text-muted-foreground">Payment</div>
								<div className="mt-1 font-medium">
									{paymentMethodLabel(request.paymentMethod)}
								</div>
								<div className="mt-1 truncate text-xs text-muted-foreground">
									{request.paymentAccountName ?? "-"}
								</div>
							</div>
							<div className="metric-tile">
								<div className="text-xs text-muted-foreground">Sender</div>
								<div className="mt-1 truncate font-medium">
									{request.senderAccountName ?? "-"}
								</div>
								<div className="mt-1 truncate text-xs text-muted-foreground">
									{request.senderPhone ?? "-"}
								</div>
							</div>
							<div className="metric-tile">
								<div className="text-xs text-muted-foreground">Transaction ID</div>
								<div className="mt-1 truncate font-medium">
									{request.paymentReference ?? "-"}
								</div>
							</div>
							<div className="metric-tile">
								<div className="text-xs text-muted-foreground">Created</div>
								<div className="mt-1 font-medium">
									{formatDateTime(request.createdAt)}
								</div>
							</div>
						</div>
						<div className="mt-3 flex flex-wrap items-center justify-between gap-2">
							<div className="text-sm text-muted-foreground">
								{request.reviewNote ?? request.note ?? "No note"}
							</div>
							<div className="flex items-center gap-2">
								{request.paymentProofUrl ? (
									<a
										className="inline-flex h-9 items-center rounded-lg border border-white/10 bg-white/7 px-3 text-sm font-semibold text-emerald-200 hover:bg-white/12"
										href={request.paymentProofUrl}
										rel="noreferrer"
										target="_blank"
									>
										View proof
									</a>
								) : null}
								<ConfirmActionButton
									confirmLabel="Cancel request"
									description={
										<span>
											Cancel this {request.type} request for{" "}
											<span className="font-medium text-foreground">
												{formatAmount(request.amount)}
											</span>
											.
										</span>
									}
									disabled={
										request.status !== "pending" || cancelRequest.isPending
									}
									isBusy={cancelRequest.isPending}
									onConfirm={() => cancelRequest.mutate(request.id)}
									size="sm"
									title="Confirm wallet request cancellation"
									variant="outline"
								>
									{cancelRequest.isPending ? (
										<Loader2 className="size-4 animate-spin" />
									) : (
										<XCircle className="size-4" />
									)}
									<span>Cancel</span>
								</ConfirmActionButton>
							</div>
						</div>
					</div>
				))}
			</div>
			{cancelRequest.isError ? (
				<div className="border-t border-white/10 px-4 py-3 text-sm text-destructive">
					{getErrorMessage(cancelRequest.error)}
				</div>
			) : null}
		</section>
	);
}

export function WalletPage() {
	const queryClient = useQueryClient();
	const player = useQuery({
		queryFn: operationsApi.getMe,
		queryKey: queryKeys.me(),
	});
	const requests = useQuery({
		queryFn: () => operationsApi.listWalletRequests(),
		queryKey: queryKeys.walletRequests(),
	});

	return (
		<div className="space-y-5">
			<section className="premium-hero p-5">
				<div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center">
					<div>
						<div className="text-sm font-medium text-white/70">
							Wallet balance
						</div>
						<div className="type-display numeric mt-2 font-semibold">
							{formatAmount(player.data?.walletBalance ?? 0)}
						</div>
						<div className="mt-2 text-sm font-medium text-white/70">
							Deposit and withdrawal requests are reviewed by operations.
						</div>
					</div>
					<div className="hidden items-center gap-3 sm:flex">
						<div className="rounded-lg border border-white/10 bg-black/20 px-4 py-3">
							<div className="text-xs text-white/60">Pending</div>
							<div className="numeric mt-1 text-lg font-semibold">
								{requests.data?.filter((request) => request.status === "pending").length ?? 0}
							</div>
						</div>
						<div className="flex size-12 items-center justify-center rounded-lg bg-white/12 ring-1 ring-white/18">
							<WalletCards className="size-6 text-white/82" />
						</div>
					</div>
				</div>
			</section>

			<div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
				<div>
					<div className="section-eyebrow">Account</div>
					<h2 className="type-title-sm font-semibold">Wallet</h2>
					<p className="mt-1 text-sm text-muted-foreground">
						Request deposits or withdrawals and track status clearly.
					</p>
				</div>
				<Button
					onClick={() =>
						void queryClient.invalidateQueries({
							queryKey: queryKeys.walletRequests(),
						})
					}
					type="button"
					variant="outline"
				>
					<RefreshCcw className="size-4" />
					<span>Refresh</span>
				</Button>
			</div>

			<RequestForm />

			{requests.isError ? (
				<div className="text-sm text-destructive">
					{getErrorMessage(requests.error)}
				</div>
			) : null}

			<RequestTable
				isLoading={requests.isPending}
				rows={requests.data ?? []}
			/>
		</div>
	);
}
