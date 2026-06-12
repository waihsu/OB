import {
	ArrowDownRight,
	ArrowUpRight,
	Banknote,
	CheckCircle2,
	Download,
	Eye,
	ExternalLink,
	FileImage,
	Hash,
	Loader2,
	Phone,
	RefreshCcw,
	Search,
	type LucideIcon,
	UserRound,
	X,
	XCircle,
	WalletCards,
} from "lucide-react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { FormEvent } from "react";
import { useEffect, useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { ConfirmActionButton, ConfirmDialog } from "@/components/confirm-action";
import { useToast } from "@/components/toast-context";
import { PaginationControls } from "@/components/pagination-controls";
import { operationsApi } from "@/entities/operations/api";
import type {
	CurrentAdminProfile,
	LedgerEntry,
	LedgerFilters,
	PaymentAccount,
	PaymentAccounts,
	WalletPaymentMethod,
	WalletRequest,
	WalletRequestFilters,
	WalletRequestStatus,
	WalletRequestType,
	WalletAdjustmentInput,
} from "@/entities/operations/types";
import { ApiError } from "@/shared/api/http";
import { downloadCsv } from "@/shared/export/csv";
import { queryKeys } from "@/shared/api/query-keys";
import {
	DEFAULT_PAGE_SIZE,
	getPageOffset,
	getPageRows,
	hasNextPage,
} from "@/shared/pagination";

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

const walletRequestStatusClass = (status: WalletRequestStatus) => {
	switch (status) {
		case "approved":
			return "bg-emerald-50 text-emerald-700 ring-emerald-600/20";
		case "cancelled":
		case "rejected":
			return "bg-rose-50 text-rose-700 ring-rose-600/20";
		case "pending":
			return "bg-amber-50 text-amber-700 ring-amber-600/20";
	}
};

const walletRequestTypeClass = (type: WalletRequestType) => {
	switch (type) {
		case "deposit":
			return "bg-emerald-50 text-emerald-700 ring-emerald-600/20";
		case "withdrawal":
			return "bg-sky-50 text-sky-700 ring-sky-600/20";
	}
};

type WalletSection = "accounts" | "adjust" | "ledger" | "requests";

const walletSections: Array<{ description: string; label: string; value: WalletSection }> = [
	{
		description: "Approve deposits and withdrawals",
		label: "Requests",
		value: "requests",
	},
	{
		description: "Manage player-facing payment numbers",
		label: "Payment accounts",
		value: "accounts",
	},
	{
		description: "Manual credit and debit tools",
		label: "Adjust wallet",
		value: "adjust",
	},
	{
		description: "Review balance movements",
		label: "Ledger",
		value: "ledger",
	},
];

function StatusBadge({ status }: { status: WalletRequestStatus }) {
	return (
		<span
			className={`inline-flex items-center rounded-md px-2 py-1 text-xs font-medium ring-1 ring-inset ${walletRequestStatusClass(status)}`}
		>
			{status}
		</span>
	);
}

function TypeBadge({ type }: { type: WalletRequestType }) {
	return (
		<span
			className={`inline-flex items-center rounded-md px-2 py-1 text-xs font-medium ring-1 ring-inset ${walletRequestTypeClass(type)}`}
		>
			{type}
		</span>
	);
}

function WalletMetricCard({
	detail,
	icon: Icon,
	label,
	tone = "neutral",
	value,
}: {
	detail?: string;
	icon: LucideIcon;
	label: string;
	tone?: "danger" | "neutral" | "success" | "warning";
	value: string;
}) {
	const toneClass = {
		danger: "border-rose-300/25 bg-rose-300/8 text-rose-100",
		neutral: "border-white/10 bg-white/5 text-sky-100",
		success: "border-emerald-300/25 bg-emerald-300/8 text-emerald-100",
		warning: "border-amber-300/25 bg-amber-300/10 text-amber-100",
	}[tone];
	const iconClass = {
		danger: "border-rose-300/25 bg-rose-300/12 text-rose-200",
		neutral: "border-white/10 bg-white/7 text-sky-200",
		success: "border-emerald-300/25 bg-emerald-300/12 text-emerald-200",
		warning: "border-amber-300/25 bg-amber-300/14 text-amber-200",
	}[tone];

	return (
		<div
			className={`rounded-sm border px-3 py-2.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.06)] ${toneClass}`}
		>
			<div className="flex items-start justify-between gap-3">
				<div className="min-w-0 space-y-1">
					<div className="truncate text-xs text-muted-foreground">{label}</div>
					<div className="ops-value font-semibold">{value}</div>
					{detail ? (
						<div className="truncate text-[10px] text-muted-foreground">
							{detail}
						</div>
					) : null}
				</div>
				<div
					className={`flex size-8 shrink-0 items-center justify-center rounded-sm border ${iconClass}`}
				>
					<Icon className="size-4" />
				</div>
			</div>
		</div>
	);
}

function WalletSummaryStrip({
	credits,
	debits,
	pendingDeposits,
	pendingWithdrawals,
}: {
	credits: number;
	debits: number;
	pendingDeposits: number;
	pendingWithdrawals: number;
}) {
	const pendingQueue = pendingDeposits + pendingWithdrawals;

	return (
		<div className="grid gap-3 p-3 lg:grid-cols-[minmax(0,1fr)_360px]">
			<div className="rounded-sm border border-white/10 bg-[linear-gradient(135deg,rgba(79,140,255,0.16),rgba(30,203,143,0.08)_52%,rgba(255,255,255,0.04))] p-4">
				<div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
					<div>
						<div className="ops-eyebrow">Wallet desk</div>
						<div className="mt-2 text-3xl font-semibold leading-none tracking-normal">
							{formatAmount(credits - debits)}
						</div>
						<div className="mt-2 max-w-xl text-sm text-muted-foreground">
							Visible ledger delta across the current page, with pending deposit and withdrawal reconciliation.
						</div>
					</div>
					<div className="grid min-w-[260px] grid-cols-3 gap-2">
						<div className="rounded-sm border border-white/10 bg-black/18 px-3 py-2">
							<div className="text-xs text-muted-foreground">Credits</div>
							<div className="ops-value mt-1">{formatAmount(credits)}</div>
						</div>
						<div className="rounded-sm border border-white/10 bg-black/18 px-3 py-2">
							<div className="text-xs text-muted-foreground">Debits</div>
							<div className="ops-value mt-1">{formatAmount(debits)}</div>
						</div>
						<div className="rounded-sm border border-white/10 bg-black/18 px-3 py-2">
							<div className="text-xs text-muted-foreground">Queue</div>
							<div className="ops-value mt-1">{pendingQueue}</div>
						</div>
					</div>
				</div>
			</div>
			<div
				className={`rounded-sm border p-4 ${
					pendingQueue > 0
						? "border-amber-300/25 bg-amber-300/10"
						: "border-emerald-300/20 bg-emerald-300/8"
				}`}
			>
				<div className="flex items-start gap-3">
					<div className="flex size-9 items-center justify-center rounded-sm border border-white/10 bg-white/8">
						<WalletCards className="size-5 text-sky-200" />
					</div>
					<div>
						<div className="text-sm font-semibold">
							{pendingQueue > 0
								? "Payment matching required"
								: "Wallet queue clear"}
						</div>
						<div className="mt-1 text-xs text-muted-foreground">
							{pendingQueue > 0
								? "Review proof, sender name, phone, amount, and transaction reference before approval."
								: "Payment requests are clear. Monitor ledger movements and payment account status."}
						</div>
					</div>
				</div>
			</div>
		</div>
	);
}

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

function PaymentEvidenceCell({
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
						<span className="truncate">{request.paymentReference}</span>
					</span>
				) : (
					<span className="rounded-md bg-muted/70 px-2 py-1 text-xs text-muted-foreground">
						No transaction ID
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

function ProofPreviewDialog({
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
							{request.paymentReference ?? "No transaction ID"}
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

const emptyPaymentAccounts: PaymentAccounts = { accounts: [] };

const createPaymentAccountDraft = (
	method: Exclude<WalletPaymentMethod, "cash"> = "kpay",
): PaymentAccount => ({
	accountName: "",
	enabled: true,
	id: crypto.randomUUID(),
	instructions: "",
	label: method === "kpay" ? "KPay main" : "WavePay main",
	method,
	phone: "",
});

function PaymentAccountsForm({
	canManage,
	isLoading,
	value,
}: {
	canManage: boolean;
	isLoading: boolean;
	value?: PaymentAccounts;
}) {
	const queryClient = useQueryClient();
	const { showToast } = useToast();
	const [form, setForm] = useState<PaymentAccounts>(emptyPaymentAccounts);
	const updateAccounts = useMutation({
		mutationFn: operationsApi.updatePaymentAccounts,
		onSuccess: async () => {
			await queryClient.invalidateQueries({
				queryKey: queryKeys.paymentAccounts(),
			});
			showToast({
				message: "Player deposit instructions were updated.",
				title: "Payment accounts saved",
				tone: "success",
			});
		},
		onError: (error) => {
			showToast({
				message: getErrorMessage(error),
				title: "Payment accounts failed",
				tone: "error",
			});
		},
	});

	useEffect(() => {
		if (value) {
			setForm(value);
		}
	}, [value]);

	const addAccount = (method: Exclude<WalletPaymentMethod, "cash">) => {
		setForm((current) => ({
			accounts: [...current.accounts, createPaymentAccountDraft(method)],
		}));
	};

	const removeAccount = (accountId: string) => {
		setForm((current) => ({
			accounts: current.accounts.filter((account) => account.id !== accountId),
		}));
	};

	const updateAccount = (accountId: string, patch: Partial<PaymentAccount>) => {
		setForm((current) => ({
			accounts: current.accounts.map((account) =>
				account.id === accountId ? { ...account, ...patch } : account,
			),
		}));
	};

	const submit = (event: FormEvent<HTMLFormElement>) => {
		event.preventDefault();
		updateAccounts.mutate(form);
	};

	return (
		<form className="rounded-md border bg-card" onSubmit={submit}>
			<div className="flex items-center justify-between gap-3 border-b px-4 py-3">
				<div>
					<h2 className="text-sm font-semibold">Payment accounts</h2>
					<p className="mt-1 text-xs text-muted-foreground">
						Shown to players before they submit deposit requests.
					</p>
				</div>
				<Button
					disabled={!canManage || isLoading || updateAccounts.isPending}
					type="submit"
				>
					{updateAccounts.isPending ? (
						<Loader2 className="size-4 animate-spin" />
					) : (
						<CheckCircle2 className="size-4" />
					)}
					<span>Save</span>
				</Button>
			</div>
			<div className="flex flex-wrap gap-2 border-b px-4 py-3">
				<Button
					disabled={!canManage || updateAccounts.isPending}
					onClick={() => addAccount("kpay")}
					size="sm"
					type="button"
					variant="outline"
				>
					<span>Add KPay</span>
				</Button>
				<Button
					disabled={!canManage || updateAccounts.isPending}
					onClick={() => addAccount("wavepay")}
					size="sm"
					type="button"
					variant="outline"
				>
					<span>Add WavePay</span>
				</Button>
			</div>
			<div className="grid gap-4 p-4 xl:grid-cols-2">
				{form.accounts.length === 0 ? (
					<div className="rounded-md border border-dashed p-4 text-sm text-muted-foreground xl:col-span-2">
						No payment accounts yet. Add KPay or WavePay for players to select.
					</div>
				) : null}
				{form.accounts.map((account) => (
					<div className="rounded-md border p-4" key={account.id}>
						<div className="flex items-center justify-between gap-3">
							<div className="font-medium">
								{account.label || paymentMethodLabel(account.method)}
							</div>
							<label className="flex items-center gap-2 text-sm">
								<span className="text-muted-foreground">Enabled</span>
								<input
									checked={account.enabled}
									disabled={!canManage || updateAccounts.isPending}
									onChange={(event) =>
										updateAccount(account.id, { enabled: event.target.checked })
									}
									type="checkbox"
								/>
							</label>
						</div>
						<div className="mt-4 grid gap-3 md:grid-cols-2">
							<label className="space-y-2">
								<span className="text-sm font-medium">Method</span>
								<select
									className="h-10 w-full rounded-md border bg-background px-3 text-sm outline-none focus:border-ring focus:ring-2 focus:ring-ring/20"
									disabled={!canManage || updateAccounts.isPending}
									onChange={(event) =>
										updateAccount(account.id, {
											method: event.target.value as Exclude<WalletPaymentMethod, "cash">,
										})
									}
									value={account.method}
								>
									<option value="kpay">KPay</option>
									<option value="wavepay">WavePay</option>
								</select>
							</label>
							<label className="space-y-2">
								<span className="text-sm font-medium">Display label</span>
								<input
									className="h-10 w-full rounded-md border bg-background px-3 text-sm outline-none focus:border-ring focus:ring-2 focus:ring-ring/20"
									disabled={!canManage || updateAccounts.isPending}
									maxLength={80}
									onChange={(event) =>
										updateAccount(account.id, { label: event.target.value })
									}
									value={account.label}
								/>
							</label>
							<label className="space-y-2">
								<span className="text-sm font-medium">Account name</span>
								<input
									className="h-10 w-full rounded-md border bg-background px-3 text-sm outline-none focus:border-ring focus:ring-2 focus:ring-ring/20"
									disabled={!canManage || updateAccounts.isPending}
									maxLength={100}
									onChange={(event) =>
										updateAccount(account.id, {
											accountName: event.target.value,
										})
									}
									value={account.accountName}
								/>
							</label>
							<label className="space-y-2">
								<span className="text-sm font-medium">Phone</span>
								<input
									className="h-10 w-full rounded-md border bg-background px-3 text-sm outline-none focus:border-ring focus:ring-2 focus:ring-ring/20"
									disabled={!canManage || updateAccounts.isPending}
									maxLength={30}
									onChange={(event) =>
										updateAccount(account.id, { phone: event.target.value })
									}
									value={account.phone}
								/>
							</label>
							<label className="space-y-2 md:col-span-2">
								<span className="text-sm font-medium">Instructions</span>
								<input
									className="h-10 w-full rounded-md border bg-background px-3 text-sm outline-none focus:border-ring focus:ring-2 focus:ring-ring/20"
									disabled={!canManage || updateAccounts.isPending}
									maxLength={500}
									onChange={(event) =>
										updateAccount(account.id, {
											instructions: event.target.value,
										})
									}
									value={account.instructions}
								/>
							</label>
						</div>
						<div className="mt-3 flex justify-end">
							<Button
								disabled={!canManage || updateAccounts.isPending}
								onClick={() => removeAccount(account.id)}
								size="sm"
								type="button"
								variant="outline"
							>
								Remove
							</Button>
						</div>
					</div>
				))}
			</div>
			{updateAccounts.isError ? (
				<div className="border-t px-4 py-3 text-sm text-destructive">
					{getErrorMessage(updateAccounts.error)}
				</div>
			) : null}
			{!canManage ? (
				<div className="border-t px-4 py-3 text-sm text-muted-foreground">
					Admin role required to change payment accounts.
				</div>
			) : null}
		</form>
	);
}

function WalletAdjustForm({
	canOperate,
	onUserSelected,
}: {
	canOperate: boolean;
	onUserSelected: (userId: string) => void;
}) {
	const queryClient = useQueryClient();
	const { showToast } = useToast();
	const [userId, setUserId] = useState("");
	const [amount, setAmount] = useState("10000");
	const [type, setType] = useState<"credit" | "debit">("credit");
	const [note, setNote] = useState("");
	const [pendingAdjustment, setPendingAdjustment] =
		useState<WalletAdjustmentInput | null>(null);
	const adjustWallet = useMutation({
		mutationFn: operationsApi.adjustWallet,
		onSuccess: async (result) => {
			onUserSelected(result.wallet.userId);
			await queryClient.invalidateQueries({ queryKey: queryKeys.ledger() });
			await queryClient.invalidateQueries({ queryKey: queryKeys.wallets() });
			showToast({
				message: result.idempotent
					? `Already processed. Balance ${formatAmount(result.wallet.balance)}`
					: `New balance ${formatAmount(result.wallet.balance)}`,
				title: result.idempotent
					? "Wallet adjustment already processed"
					: "Wallet adjusted",
				tone: "success",
			});
		},
		onError: (error) => {
			showToast({
				message: getErrorMessage(error),
				title: "Wallet adjustment failed",
				tone: "error",
			});
		},
	});

	const submit = (event: FormEvent<HTMLFormElement>) => {
		event.preventDefault();
		const input = {
			amount: Number(amount),
			idempotencyKey: createClientIdempotencyKey(),
			note,
			type,
			userId,
		} satisfies WalletAdjustmentInput;

		setPendingAdjustment(input);
	};

	return (
		<form className="rounded-md border bg-card" onSubmit={submit}>
			<div className="border-b px-4 py-3">
				<h2 className="text-sm font-semibold">Adjust wallet</h2>
			</div>
			<div className="grid gap-4 p-4 md:grid-cols-2 xl:grid-cols-6">
				<label className="space-y-2 xl:col-span-2">
					<span className="text-sm font-medium">User ID</span>
					<input
						className="h-10 w-full rounded-md border bg-background px-3 text-sm outline-none focus:border-ring focus:ring-2 focus:ring-ring/20"
						disabled={!canOperate || adjustWallet.isPending}
						onChange={(event) => setUserId(event.target.value)}
						placeholder="player user id"
						required
						value={userId}
					/>
				</label>

				<label className="space-y-2">
					<span className="text-sm font-medium">Type</span>
					<select
						className="h-10 w-full rounded-md border bg-background px-3 text-sm outline-none focus:border-ring focus:ring-2 focus:ring-ring/20"
						disabled={!canOperate || adjustWallet.isPending}
						onChange={(event) => setType(event.target.value as "credit" | "debit")}
						value={type}
					>
						<option value="credit">credit</option>
						<option value="debit">debit</option>
					</select>
				</label>

				<label className="space-y-2">
					<span className="text-sm font-medium">Amount</span>
					<input
						className="h-10 w-full rounded-md border bg-background px-3 text-sm outline-none focus:border-ring focus:ring-2 focus:ring-ring/20"
						disabled={!canOperate || adjustWallet.isPending}
						min={1}
						onChange={(event) => setAmount(event.target.value)}
						required
						type="number"
						value={amount}
					/>
				</label>

				<label className="space-y-2 xl:col-span-2">
					<span className="text-sm font-medium">Note</span>
					<input
						className="h-10 w-full rounded-md border bg-background px-3 text-sm outline-none focus:border-ring focus:ring-2 focus:ring-ring/20"
						disabled={!canOperate || adjustWallet.isPending}
						onChange={(event) => setNote(event.target.value)}
						placeholder="optional note"
						value={note}
					/>
				</label>
			</div>

			<div className="flex items-center justify-between gap-3 border-t px-4 py-3">
				<div className="text-sm text-muted-foreground">
					{canOperate ? "Operator access enabled" : "Operator role required"}
				</div>
				<Button disabled={!canOperate || adjustWallet.isPending} type="submit">
					{adjustWallet.isPending ? (
						<Loader2 className="size-4 animate-spin" />
					) : type === "credit" ? (
						<ArrowUpRight className="size-4" />
					) : (
						<ArrowDownRight className="size-4" />
					)}
					<span>{type === "credit" ? "Credit" : "Debit"}</span>
				</Button>
			</div>
			<ConfirmDialog
				confirmLabel={
					pendingAdjustment?.type === "credit" ? "Credit wallet" : "Debit wallet"
				}
				description={
					<span>
						{pendingAdjustment?.type === "credit" ? "Credit" : "Debit"}{" "}
						{formatAmount(pendingAdjustment?.amount ?? 0)}{" "}
						{pendingAdjustment?.type === "credit" ? "to" : "from"}{" "}
						<span className="font-medium text-foreground">
							{pendingAdjustment?.userId}
						</span>
						. This creates a ledger entry and changes the player balance.
					</span>
				}
				isBusy={adjustWallet.isPending}
				onCancel={() => setPendingAdjustment(null)}
				onConfirm={() => {
					if (pendingAdjustment) {
						adjustWallet.mutate(pendingAdjustment);
					}
					setPendingAdjustment(null);
				}}
				open={Boolean(pendingAdjustment)}
				title={
					pendingAdjustment?.type === "credit"
						? "Confirm manual credit"
						: "Confirm manual debit"
				}
			/>

			{adjustWallet.data ? (
				<div className="border-t px-4 py-3 text-sm text-muted-foreground">
					New balance: {formatAmount(adjustWallet.data.wallet.balance)}
				</div>
			) : null}

			{adjustWallet.isError ? (
				<div className="border-t px-4 py-3 text-sm text-destructive">
					{getErrorMessage(adjustWallet.error)}
				</div>
			) : null}
		</form>
	);
}

function LedgerFiltersForm({
	filters,
	onChange,
}: {
	filters: LedgerFilters;
	onChange: (filters: LedgerFilters) => void;
}) {
	const [userId, setUserId] = useState(filters.userId ?? "");

	const submit = (event: FormEvent<HTMLFormElement>) => {
		event.preventDefault();
		onChange({ userId: userId || undefined });
	};

	return (
		<form className="rounded-md border bg-card p-4" onSubmit={submit}>
			<div className="grid gap-3 md:grid-cols-[1fr_auto]">
				<input
					className="h-10 rounded-md border bg-background px-3 text-sm outline-none focus:border-ring focus:ring-2 focus:ring-ring/20"
					onChange={(event) => setUserId(event.target.value)}
					placeholder="Filter ledger by user id"
					value={userId}
				/>
				<Button type="submit" variant="outline">
					<Search className="size-4" />
					<span>Filter</span>
				</Button>
			</div>
		</form>
	);
}

function LedgerTable({
	isLoading,
	rows,
}: {
	isLoading: boolean;
	rows: LedgerEntry[];
}) {
	if (isLoading) {
		return (
			<div className="flex items-center gap-2 rounded-md border bg-card p-4 text-sm text-muted-foreground">
				<Loader2 className="size-4 animate-spin" />
				<span>Loading ledger</span>
			</div>
		);
	}

	if (rows.length === 0) {
		return (
			<div className="rounded-md border bg-card p-8 text-center text-sm text-muted-foreground">
				No ledger entries found.
			</div>
		);
	}

	return (
		<section className="ops-card overflow-hidden">
			<div className="border-b px-4 py-3">
				<h2 className="text-sm font-semibold">Ledger</h2>
			</div>
			<div className="overflow-x-auto">
				<table className="table-sticky w-full text-left text-sm">
					<thead className="text-xs uppercase text-muted-foreground">
						<tr>
							<th className="px-4 py-3 font-medium">Type</th>
							<th className="px-4 py-3 font-medium">Amount</th>
							<th className="px-4 py-3 font-medium">Balance after</th>
							<th className="px-4 py-3 font-medium">User</th>
							<th className="px-4 py-3 font-medium">Reference</th>
							<th className="px-4 py-3 font-medium">Created</th>
							<th className="px-4 py-3 font-medium">Note</th>
						</tr>
					</thead>
					<tbody>
						{rows.map((entry) => {
							const positive = entry.amount >= 0;
							const Icon = positive ? ArrowUpRight : ArrowDownRight;

							return (
								<tr className="border-t align-top" key={entry.id}>
									<td className="px-4 py-4">
										<div className="flex items-center gap-2">
											<Icon
												className={
													positive
														? "size-4 text-emerald-600"
														: "size-4 text-rose-600"
												}
											/>
											<span className="font-medium">{entry.type}</span>
										</div>
									</td>
									<td className="px-4 py-4">{formatAmount(entry.amount)}</td>
									<td className="px-4 py-4">
										{formatAmount(entry.balanceAfter)}
									</td>
									<td className="px-4 py-4 text-muted-foreground">
										{entry.userId}
									</td>
									<td className="px-4 py-4 text-muted-foreground">
										{entry.referenceType} / {entry.referenceId}
									</td>
									<td className="px-4 py-4 text-muted-foreground">
										{formatDateTime(entry.createdAt)}
									</td>
									<td className="px-4 py-4">{entry.note ?? "-"}</td>
								</tr>
							);
						})}
					</tbody>
				</table>
			</div>
		</section>
	);
}

function WalletRequestFiltersForm({
	filters,
	onChange,
}: {
	filters: WalletRequestFilters;
	onChange: (filters: WalletRequestFilters) => void;
}) {
	const [userId, setUserId] = useState(filters.userId ?? "");
	const [paymentReference, setPaymentReference] = useState(
		filters.paymentReference ?? "",
	);
	const [status, setStatus] = useState<WalletRequestStatus | "all">(
		filters.status ?? "pending",
	);
	const [type, setType] = useState<WalletRequestType | "all">(
		filters.type ?? "all",
	);

	const submit = (event: FormEvent<HTMLFormElement>) => {
		event.preventDefault();
		onChange({
			paymentReference: paymentReference || undefined,
			status: status === "all" ? undefined : status,
			type: type === "all" ? undefined : type,
			userId: userId || undefined,
		});
	};

	return (
		<form className="ops-card p-3" onSubmit={submit}>
			<div className="grid gap-2 md:grid-cols-[150px_150px_1fr_1fr_auto]">
				<select
					className="ops-input"
					onChange={(event) =>
						setStatus(event.target.value as WalletRequestStatus | "all")
					}
					value={status}
				>
					<option value="pending">pending</option>
					<option value="approved">approved</option>
					<option value="rejected">rejected</option>
					<option value="cancelled">cancelled</option>
					<option value="all">all</option>
				</select>
				<select
					className="ops-input"
					onChange={(event) =>
						setType(event.target.value as WalletRequestType | "all")
					}
					value={type}
				>
					<option value="all">all types</option>
					<option value="deposit">deposit</option>
					<option value="withdrawal">withdrawal</option>
				</select>
				<input
					className="ops-input"
					onChange={(event) => setUserId(event.target.value)}
					placeholder="Filter requests by user id"
					value={userId}
				/>
				<input
					className="ops-input"
					onChange={(event) => setPaymentReference(event.target.value)}
					placeholder="Payment reference"
					value={paymentReference}
				/>
				<Button type="submit" variant="outline">
					<Search className="size-4" />
					<span>Filter</span>
				</Button>
			</div>
		</form>
	);
}

function WalletRequestTable({
	canOperate,
	isLoading,
	onUserSelected,
	rows,
}: {
	canOperate: boolean;
	isLoading: boolean;
	onUserSelected: (userId: string) => void;
	rows: WalletRequest[];
}) {
	const queryClient = useQueryClient();
	const { showToast } = useToast();
	const [reviewNoteById, setReviewNoteById] = useState<Record<string, string>>(
		{},
	);
	const [proofPreviewRequest, setProofPreviewRequest] =
		useState<WalletRequest | null>(null);
	const reviewRequest = useMutation({
		mutationFn: operationsApi.reviewWalletRequest,
		onSuccess: async (_result, input) => {
			setReviewNoteById({});
			await Promise.all([
				queryClient.invalidateQueries({ queryKey: queryKeys.walletRequests() }),
				queryClient.invalidateQueries({ queryKey: queryKeys.ledger() }),
				queryClient.invalidateQueries({ queryKey: queryKeys.users() }),
			]);
			showToast({
				title:
					input.decision === "approve"
						? "Wallet request approved"
						: "Wallet request rejected",
				tone: "success",
			});
		},
		onError: (error) => {
			showToast({
				message: getErrorMessage(error),
				title: "Wallet request review failed",
				tone: "error",
			});
		},
	});
	const exportRequests = () => {
		downloadCsv(
			"wallet-requests.csv",
			[
				"id",
				"userId",
				"userName",
				"userEmail",
				"type",
				"amount",
				"paymentMethod",
				"paymentAccountId",
				"paymentAccountName",
				"paymentPhone",
				"senderAccountName",
				"senderPhone",
				"paymentProofUrl",
				"paymentReference",
				"status",
				"createdAt",
				"reviewedAt",
				"reviewedByUserId",
				"note",
				"reviewNote",
			],
			rows.map((request) => [
				request.id,
				request.userId,
				request.userName,
				request.userEmail,
				request.type,
				request.amount,
				request.paymentMethod,
				request.paymentAccountId,
				request.paymentAccountName,
				request.paymentPhone,
				request.senderAccountName,
				request.senderPhone,
				request.paymentProofUrl,
				request.paymentReference,
				request.status,
				request.createdAt,
				request.reviewedAt,
				request.reviewedByUserId,
				request.note,
				request.reviewNote,
			]),
		);
	};

	if (isLoading) {
		return (
			<div className="flex items-center gap-2 rounded-md border bg-card p-4 text-sm text-muted-foreground">
				<Loader2 className="size-4 animate-spin" />
				<span>Loading wallet requests</span>
			</div>
		);
	}

	if (rows.length === 0) {
		return (
			<div className="rounded-md border bg-card p-8 text-center text-sm text-muted-foreground">
				No wallet requests found.
			</div>
		);
	}

	return (
		<section className="rounded-md border bg-card">
			<ProofPreviewDialog
				onClose={() => setProofPreviewRequest(null)}
				request={proofPreviewRequest}
			/>
			<div className="flex flex-col gap-2 border-b border-white/10 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
				<div>
					<h2 className="text-sm font-semibold">Wallet requests</h2>
					<div className="mt-1 text-xs text-muted-foreground">
						{rows.length} visible request{rows.length === 1 ? "" : "s"}
					</div>
				</div>
				<div className="flex flex-col gap-2 sm:flex-row sm:items-center">
					<div className="text-xs text-muted-foreground">
						Approve only after matching amount, method, sender, and reference.
					</div>
					<Button onClick={exportRequests} size="sm" type="button" variant="outline">
						<Download className="size-4" />
						<span>Export CSV</span>
					</Button>
				</div>
			</div>
			<div className="hidden lg:block">
				<table className="table-sticky w-full table-fixed text-left text-sm">
					<colgroup>
						<col className="w-[18%]" />
						<col className="w-[15%]" />
						<col className="w-[33%]" />
						<col className="w-[15%]" />
						<col className="w-[19%]" />
					</colgroup>
					<thead className="text-xs uppercase text-muted-foreground">
						<tr>
							<th className="px-4 py-3 font-medium">Player</th>
							<th className="px-4 py-3 font-medium">Request</th>
							<th className="px-4 py-3 font-medium">Payment evidence</th>
							<th className="px-4 py-3 font-medium">Timeline</th>
							<th className="px-4 py-3 font-medium">Review</th>
						</tr>
					</thead>
					<tbody>
						{rows.map((request) => (
							<tr
								className="border-b border-white/8 align-top transition-colors hover:bg-white/[0.03] last:border-b-0"
								key={request.id}
							>
								<td className="px-4 py-4">
									<div className="min-w-0">
										<div className="truncate font-semibold">{request.userName}</div>
										<div className="mt-1 break-all text-xs text-muted-foreground">
											{request.userEmail}
										</div>
										<div className="mt-1 break-all text-xs text-muted-foreground">
											{request.userId}
										</div>
										<button
											className="mt-2 text-xs font-medium text-primary hover:underline"
											onClick={() => onUserSelected(request.userId)}
											type="button"
										>
											Show ledger
										</button>
									</div>
								</td>
								<td className="px-4 py-4">
									<div className="space-y-2.5">
										<div>
											<div className="text-xs text-muted-foreground">Amount</div>
											<div className="numeric mt-0.5 text-xl font-semibold tracking-normal">
												{formatAmount(request.amount)}
											</div>
										</div>
										<div className="flex flex-wrap gap-2">
											<TypeBadge type={request.type} />
											<StatusBadge status={request.status} />
										</div>
										<div className="inline-flex flex-col rounded-md border bg-muted/20 px-3 py-2 text-xs">
											<span className="text-muted-foreground">Wallet move</span>
											<span className="mt-1 font-semibold">
												{request.type === "deposit" ? "+" : "-"}
												{formatAmount(request.amount)}
											</span>
										</div>
									</div>
								</td>
								<td className="px-4 py-4">
									<PaymentEvidenceCell
										onPreviewProof={setProofPreviewRequest}
										request={request}
									/>
								</td>
								<td className="px-4 py-4 text-xs text-muted-foreground">
									<div className="font-semibold text-foreground">
										{formatDateTime(request.createdAt)}
									</div>
									<div className="mt-2 leading-relaxed">
										Player note: {request.note ?? "-"}
									</div>
									{request.reviewedAt ? (
										<div className="mt-2">
											Reviewed {formatDateTime(request.reviewedAt)}
										</div>
									) : (
										<div className="mt-2">Awaiting operator decision</div>
									)}
									{request.reviewNote ? (
										<div className="mt-2">Review note: {request.reviewNote}</div>
									) : null}
									{request.reviewedByUserId ? (
										<div className="mt-2 break-all">
											Reviewer: {request.reviewedByUserId}
										</div>
									) : null}
								</td>
								<td className="px-4 py-4">
									<div className="space-y-2.5">
										<input
											className="h-10 w-full rounded-md border bg-background px-3 text-sm outline-none focus:border-ring focus:ring-2 focus:ring-ring/20"
											disabled={
												!canOperate ||
												request.status !== "pending" ||
												reviewRequest.isPending
											}
											maxLength={500}
											onChange={(event) =>
												setReviewNoteById((current) => ({
													...current,
													[request.id]: event.target.value,
												}))
											}
											placeholder="Review note"
											value={reviewNoteById[request.id] ?? ""}
										/>
										<div className="flex flex-wrap gap-2">
											<ConfirmActionButton
												confirmLabel="Approve"
												description={
													<span>
														Approve this {request.type} request for{" "}
														<span className="font-medium text-foreground">
															{formatAmount(request.amount)}
														</span>
														. Deposits credit the wallet; withdrawals debit it.
													</span>
												}
												disabled={
													!canOperate ||
													request.status !== "pending" ||
													reviewRequest.isPending
												}
												isBusy={reviewRequest.isPending}
												onConfirm={() =>
													reviewRequest.mutate({
														decision: "approve",
														requestId: request.id,
														reviewNote: reviewNoteById[request.id],
													})
												}
												size="sm"
												title="Confirm wallet request approval"
											>
												<CheckCircle2 className="size-4" />
												<span>Approve</span>
											</ConfirmActionButton>
											<ConfirmActionButton
												confirmLabel="Reject"
												description={
													<span>
														Reject this {request.type} request for{" "}
														<span className="font-medium text-foreground">
															{formatAmount(request.amount)}
														</span>
														. No wallet movement will be created.
													</span>
												}
												disabled={
													!canOperate ||
													request.status !== "pending" ||
													reviewRequest.isPending
												}
												isBusy={reviewRequest.isPending}
												onConfirm={() =>
													reviewRequest.mutate({
														decision: "reject",
														requestId: request.id,
														reviewNote: reviewNoteById[request.id],
													})
												}
												size="sm"
												title="Confirm wallet request rejection"
												variant="outline"
											>
												<XCircle className="size-4" />
												<span>Reject</span>
											</ConfirmActionButton>
										</div>
									</div>
								</td>
							</tr>
						))}
					</tbody>
				</table>
			</div>
			<div className="divide-y lg:hidden">
				{rows.map((request) => (
					<article
						className="grid gap-4 px-4 py-4 text-sm xl:grid-cols-[minmax(0,0.9fr)_minmax(0,1.35fr)_minmax(0,1.05fr)]"
						key={request.id}
					>
						<div className="min-w-0 space-y-3">
							<div className="flex flex-wrap items-center gap-2">
								<TypeBadge type={request.type} />
								<StatusBadge status={request.status} />
							</div>
							<div>
								<div className="text-xs uppercase text-muted-foreground">
									Player
								</div>
								<div className="mt-1 font-semibold">{request.userName}</div>
								<div className="mt-1 break-all text-xs text-muted-foreground">
									{request.userEmail}
								</div>
								<div className="mt-1 break-all text-xs text-muted-foreground">
									{request.userId}
								</div>
								<button
									className="mt-2 text-xs font-medium text-primary hover:underline"
									onClick={() => onUserSelected(request.userId)}
									type="button"
								>
									Show ledger
								</button>
							</div>
							<div className="grid grid-cols-2 gap-2 text-xs">
								<div className="rounded-md border bg-muted/20 px-3 py-2">
									<div className="text-muted-foreground">Amount</div>
									<div className="mt-1 text-sm font-semibold">
										{formatAmount(request.amount)}
									</div>
								</div>
								<div className="rounded-md border bg-muted/20 px-3 py-2">
									<div className="text-muted-foreground">Created</div>
									<div className="mt-1 text-sm font-medium">
										{formatDateTime(request.createdAt)}
									</div>
								</div>
							</div>
						</div>

						<div className="min-w-0">
							<div className="mb-2 text-xs font-medium uppercase text-muted-foreground">
								Payment evidence
							</div>
							<PaymentEvidenceCell
								onPreviewProof={setProofPreviewRequest}
								request={request}
							/>
							<div className="mt-3 rounded-md border bg-muted/15 px-3 py-2 text-xs text-muted-foreground">
								<div>Player note: {request.note ?? "-"}</div>
								{request.reviewNote ? (
									<div className="mt-1">Review note: {request.reviewNote}</div>
								) : null}
							</div>
						</div>

						<div className="min-w-0 space-y-3">
							<div className="flex flex-wrap items-start justify-between gap-2">
								<div>
									<div className="text-xs font-medium uppercase text-muted-foreground">
										Review
									</div>
									{request.reviewedAt ? (
										<div className="mt-1 text-xs text-muted-foreground">
											Reviewed {formatDateTime(request.reviewedAt)}
										</div>
									) : (
										<div className="mt-1 text-xs text-muted-foreground">
											Awaiting operator decision
										</div>
									)}
									{request.reviewedByUserId ? (
										<div className="mt-1 break-all text-xs text-muted-foreground">
											Reviewer: {request.reviewedByUserId}
										</div>
									) : null}
								</div>
							</div>
							<div className="grid grid-cols-2 gap-2 text-xs">
								<div className="rounded-md border bg-muted/30 px-3 py-2">
									<div className="text-muted-foreground">Expected</div>
									<div className="mt-1 font-semibold">
										{formatAmount(request.amount)}
									</div>
								</div>
								<div className="rounded-md border bg-muted/30 px-3 py-2">
									<div className="text-muted-foreground">Wallet move</div>
									<div className="mt-1 font-semibold">
										{request.type === "deposit" ? "+" : "-"}
										{formatAmount(request.amount)}
									</div>
								</div>
							</div>
							<input
								className="h-9 w-full rounded-md border bg-background px-3 text-sm outline-none focus:border-ring focus:ring-2 focus:ring-ring/20"
								disabled={
									!canOperate ||
									request.status !== "pending" ||
									reviewRequest.isPending
								}
								maxLength={500}
								onChange={(event) =>
									setReviewNoteById((current) => ({
										...current,
										[request.id]: event.target.value,
									}))
								}
								placeholder="Review note"
								value={reviewNoteById[request.id] ?? ""}
							/>
							<div className="flex flex-wrap gap-2">
								<ConfirmActionButton
									confirmLabel="Approve"
									description={
										<span>
											Approve this {request.type} request for{" "}
											<span className="font-medium text-foreground">
												{formatAmount(request.amount)}
											</span>
											. Deposits credit the wallet; withdrawals debit it.
										</span>
									}
									disabled={
										!canOperate ||
										request.status !== "pending" ||
										reviewRequest.isPending
									}
									isBusy={reviewRequest.isPending}
									onConfirm={() =>
										reviewRequest.mutate({
											decision: "approve",
											requestId: request.id,
											reviewNote: reviewNoteById[request.id],
										})
									}
									size="sm"
									title="Confirm wallet request approval"
								>
									<CheckCircle2 className="size-4" />
									<span>Approve</span>
								</ConfirmActionButton>
								<ConfirmActionButton
									confirmLabel="Reject"
									description={
										<span>
											Reject this {request.type} request for{" "}
											<span className="font-medium text-foreground">
												{formatAmount(request.amount)}
											</span>
											. No wallet movement will be created.
										</span>
									}
									disabled={
										!canOperate ||
										request.status !== "pending" ||
										reviewRequest.isPending
									}
									isBusy={reviewRequest.isPending}
									onConfirm={() =>
										reviewRequest.mutate({
											decision: "reject",
											requestId: request.id,
											reviewNote: reviewNoteById[request.id],
										})
									}
									size="sm"
									title="Confirm wallet request rejection"
									variant="outline"
								>
									<XCircle className="size-4" />
									<span>Reject</span>
								</ConfirmActionButton>
							</div>
						</div>
					</article>
				))}
			</div>
			{reviewRequest.isError ? (
				<div className="border-t px-4 py-3 text-sm text-destructive">
					{getErrorMessage(reviewRequest.error)}
				</div>
			) : null}
		</section>
	);
}

export function WalletsPage({
	initialLedgerFilters = {},
	initialRequestFilters,
}: {
	initialLedgerFilters?: LedgerFilters;
	initialRequestFilters?: WalletRequestFilters;
}) {
	const queryClient = useQueryClient();
	const initialLedgerUserId = initialLedgerFilters.userId;
	const initialPaymentReference = initialRequestFilters?.paymentReference;
	const initialRequestStatus = initialRequestFilters?.status;
	const initialRequestType = initialRequestFilters?.type;
	const initialRequestUserId = initialRequestFilters?.userId;
	const [filters, setFilters] = useState<LedgerFilters>(initialLedgerFilters);
	const [ledgerPage, setLedgerPage] = useState(0);
	const [requestFilters, setRequestFilters] = useState<WalletRequestFilters>({
		...initialRequestFilters,
		status: initialRequestFilters?.status ?? "pending",
	});
	const [requestPage, setRequestPage] = useState(0);
	const [activeSection, setActiveSection] =
		useState<WalletSection>("requests");

	useEffect(() => {
		setLedgerPage(0);
		setFilters({ userId: initialLedgerUserId });
	}, [initialLedgerUserId]);

	useEffect(() => {
		setRequestPage(0);
		setRequestFilters({
			paymentReference: initialPaymentReference,
			status: initialRequestStatus ?? "pending",
			type: initialRequestType,
			userId: initialRequestUserId,
		});
	}, [
		initialPaymentReference,
		initialRequestStatus,
		initialRequestType,
		initialRequestUserId,
	]);

	const pagedLedgerFilters = useMemo(
		() => ({
			...filters,
			limit: DEFAULT_PAGE_SIZE + 1,
			offset: getPageOffset(ledgerPage),
		}),
		[filters, ledgerPage],
	);
	const pagedRequestFilters = useMemo(
		() => ({
			...requestFilters,
			limit: DEFAULT_PAGE_SIZE + 1,
			offset: getPageOffset(requestPage),
		}),
		[requestFilters, requestPage],
	);
	const profile = queryClient.getQueryData<CurrentAdminProfile>(queryKeys.me());
	const canOperate = profile?.role === "admin" || profile?.role === "operator";
	const canManagePaymentAccounts = profile?.role === "admin";
	const ledger = useQuery({
		queryFn: () => operationsApi.listLedger(pagedLedgerFilters),
		queryKey: queryKeys.ledger(pagedLedgerFilters),
	});
	const paymentAccounts = useQuery({
		queryFn: operationsApi.getPaymentAccounts,
		queryKey: queryKeys.paymentAccounts(),
	});
	const walletRequests = useQuery({
		queryFn: () => operationsApi.listWalletRequests(pagedRequestFilters),
		queryKey: queryKeys.walletRequests(pagedRequestFilters),
	});
	const ledgerRows = useMemo(() => getPageRows(ledger.data), [ledger.data]);
	const requestRows = useMemo(
		() => getPageRows(walletRequests.data),
		[walletRequests.data],
	);
	const hasNextLedgerPage = hasNextPage(ledger.data);
	const hasNextRequestPage = hasNextPage(walletRequests.data);
	const totals = useMemo(() => {
		const rows = ledgerRows;
		return {
			credits: rows
				.filter((entry) => entry.amount > 0)
				.reduce((total, entry) => total + entry.amount, 0),
			debits: rows
				.filter((entry) => entry.amount < 0)
				.reduce((total, entry) => total + Math.abs(entry.amount), 0),
			rows: rows.length,
		};
	}, [ledgerRows]);
	const requestTotals = useMemo(() => {
		const pending = requestRows.filter((request) => request.status === "pending");
		const pendingDeposits = pending.filter(
			(request) => request.type === "deposit",
		);
		const pendingWithdrawals = pending.filter(
			(request) => request.type === "withdrawal",
		);

		return {
			pendingDepositAmount: pendingDeposits.reduce(
				(total, request) => total + request.amount,
				0,
			),
			pendingDeposits: pendingDeposits.length,
			pendingWithdrawalAmount: pendingWithdrawals.reduce(
				(total, request) => total + request.amount,
				0,
			),
			pendingWithdrawals: pendingWithdrawals.length,
		};
	}, [requestRows]);

	return (
		<div className="space-y-4">
			<section className="ops-card overflow-hidden">
				<div className="flex flex-col gap-3 border-b border-white/10 px-5 py-4 lg:flex-row lg:items-center lg:justify-between">
					<div>
						<div className="ops-eyebrow">Wallet operations</div>
						<h2 className="ops-title mt-1 font-semibold">Wallet management</h2>
						<p className="mt-1 text-sm text-muted-foreground">
							Credit, debit, reconcile requests, and review ledger activity.
						</p>
					</div>
					<Button
						onClick={() =>
							void Promise.all([
								queryClient.invalidateQueries({ queryKey: queryKeys.ledger() }),
								queryClient.invalidateQueries({
									queryKey: queryKeys.paymentAccounts(),
								}),
								queryClient.invalidateQueries({
									queryKey: queryKeys.walletRequests(),
								}),
							])
						}
						type="button"
						variant="outline"
					>
						<RefreshCcw className="size-4" />
						<span>Refresh</span>
					</Button>
				</div>
				<WalletSummaryStrip
					credits={totals.credits}
					debits={totals.debits}
					pendingDeposits={requestTotals.pendingDeposits}
					pendingWithdrawals={requestTotals.pendingWithdrawals}
				/>
				<div className="grid gap-3 border-t border-white/10 p-3 sm:grid-cols-2 xl:grid-cols-5">
					<WalletMetricCard
						detail="Current ledger page"
						icon={WalletCards}
						label="Ledger rows"
						value={String(totals.rows)}
					/>
					<WalletMetricCard
						detail="Visible positive moves"
						icon={ArrowUpRight}
						label="Visible credits"
						tone="success"
						value={formatAmount(totals.credits)}
					/>
					<WalletMetricCard
						detail="Visible negative moves"
						icon={ArrowDownRight}
						label="Visible debits"
						tone={totals.debits > 0 ? "danger" : "neutral"}
						value={formatAmount(totals.debits)}
					/>
					<WalletMetricCard
						detail={formatAmount(requestTotals.pendingDepositAmount)}
						icon={Banknote}
						label="Pending deposits"
						tone={requestTotals.pendingDeposits > 0 ? "warning" : "neutral"}
						value={String(requestTotals.pendingDeposits)}
					/>
					<WalletMetricCard
						detail={formatAmount(requestTotals.pendingWithdrawalAmount)}
						icon={WalletCards}
						label="Pending withdrawals"
						tone={requestTotals.pendingWithdrawals > 0 ? "warning" : "neutral"}
						value={String(requestTotals.pendingWithdrawals)}
					/>
				</div>
			</section>

			<section className="ops-card p-2.5">
				<div className="grid gap-2 lg:grid-cols-4">
					{walletSections.map((section) => (
						<button
							className={[
								"rounded-sm border px-3 py-2.5 text-left transition",
								activeSection === section.value
									? "border-primary/70 bg-primary/14 text-foreground shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]"
									: "border-white/10 bg-white/5 text-muted-foreground hover:bg-white/9 hover:text-foreground",
							].join(" ")}
							key={section.value}
							onClick={() => setActiveSection(section.value)}
							type="button"
						>
							<div className="text-sm font-semibold">{section.label}</div>
							<div className="mt-1 text-xs text-muted-foreground">
								{section.description}
							</div>
						</button>
					))}
				</div>
			</section>

			{activeSection === "accounts" ? (
				<PaymentAccountsForm
					canManage={canManagePaymentAccounts}
					isLoading={paymentAccounts.isPending}
					value={paymentAccounts.data}
				/>
			) : null}

			{activeSection === "accounts" && paymentAccounts.isError ? (
				<div className="rounded-md border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive">
					{getErrorMessage(paymentAccounts.error)}
				</div>
			) : null}

			{activeSection === "adjust" ? (
				<WalletAdjustForm
					canOperate={canOperate}
					onUserSelected={(userId) => {
						setLedgerPage(0);
						setFilters({ userId });
						setActiveSection("ledger");
					}}
				/>
			) : null}

			{activeSection === "requests" ? (
				<>
					<WalletRequestFiltersForm
						filters={requestFilters}
						onChange={(nextFilters) => {
							setRequestPage(0);
							setRequestFilters(nextFilters);
						}}
					/>

					{walletRequests.isError ? (
						<div className="rounded-md border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive">
							{getErrorMessage(walletRequests.error)}
						</div>
					) : null}

					<WalletRequestTable
						canOperate={canOperate}
						isLoading={walletRequests.isPending}
						onUserSelected={(userId) => {
							setLedgerPage(0);
							setFilters({ userId });
							setActiveSection("ledger");
						}}
						rows={requestRows}
					/>
					<PaginationControls
						hasNext={hasNextRequestPage}
						isLoading={walletRequests.isFetching}
						onPageChange={setRequestPage}
						page={requestPage}
					/>
				</>
			) : null}

			{activeSection === "ledger" ? (
				<>
					<LedgerFiltersForm
						filters={filters}
						onChange={(nextFilters) => {
							setLedgerPage(0);
							setFilters(nextFilters);
						}}
					/>

					{ledger.isError ? (
						<div className="rounded-md border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive">
							{getErrorMessage(ledger.error)}
						</div>
					) : null}

					<LedgerTable isLoading={ledger.isPending} rows={ledgerRows} />
					<PaginationControls
						hasNext={hasNextLedgerPage}
						isLoading={ledger.isFetching}
						onPageChange={setLedgerPage}
						page={ledgerPage}
					/>
				</>
			) : null}
		</div>
	);
}
