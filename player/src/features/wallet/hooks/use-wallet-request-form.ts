import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { FormEvent } from "react";
import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { useToast } from "@/components/toast-context";
import { operationsApi } from "@/entities/operations/api";
import type {
	PaymentAccount,
	WalletPaymentMethod,
	WalletRequestType,
} from "@/entities/operations/types";
import { queryKeys } from "@/shared/api/query-keys";
import {
	createClientIdempotencyKey,
	formatAmount,
	getErrorMessage,
	isPaymentReferenceLast6,
	isPaymentAccountReady,
	MIN_DEPOSIT_AMOUNT,
	normalizePaymentReferenceLast6,
	paymentMethodLabel,
} from "../utils/wallet-formatters";
import { uploadWalletProof } from "../utils/wallet-proof-upload";

export function useWalletRequestForm(availableBalance = Number.POSITIVE_INFINITY) {
	const { t } = useTranslation();
	const queryClient = useQueryClient();
	const { showToast } = useToast();
	const paymentAccounts = useQuery({
		queryFn: operationsApi.getPaymentAccounts,
		queryKey: queryKeys.paymentAccounts(),
	});
	const [type, setType] = useState<WalletRequestType>("deposit");
	const [paymentAccountId, setPaymentAccountId] = useState("");
	const [depositPaymentMethod, setDepositPaymentMethod] =
		useState<WalletPaymentMethod>("kpay");
	const [withdrawalPaymentMethod, setWithdrawalPaymentMethod] =
		useState<Exclude<WalletPaymentMethod, "cash">>("kpay");
	const [senderAccountName, setSenderAccountName] = useState("");
	const [senderPhone, setSenderPhone] = useState("");
	const [paymentReference, setPaymentReference] = useState("");
	const [paymentProofUrl, setPaymentProofUrl] = useState("");
	const [paymentProofKey, setPaymentProofKey] = useState("");
	const [amount, setAmount] = useState("1000");
	const [note, setNote] = useState("");
	const [lastSubmittedType, setLastSubmittedType] =
		useState<WalletRequestType | null>(null);
	const [feedback, setFeedback] = useState<string | null>(null);
	const [uploadProgress, setUploadProgress] = useState(0);
	const [isUploading, setIsUploading] = useState(false);
	const availableAccounts = useMemo(
		() => (paymentAccounts.data?.accounts ?? []).filter(isPaymentAccountReady),
		[paymentAccounts.data],
	);
	const depositAccounts = availableAccounts.filter(
		(account) => account.method === depositPaymentMethod,
	);
	const receiver = depositAccounts.find(
		(account) => account.id === paymentAccountId,
	);
	const paymentMethod: WalletPaymentMethod =
		type === "deposit" ? depositPaymentMethod : withdrawalPaymentMethod;
	const isCashDeposit = type === "deposit" && depositPaymentMethod === "cash";
	const receiverReady = isCashDeposit || Boolean(receiver);
	const numericAmount = Number(amount);
	const hasMinimumDeposit = numericAmount >= MIN_DEPOSIT_AMOUNT;
	const hasValidPaymentReference = isPaymentReferenceLast6(paymentReference);
	const canSubmit =
		numericAmount > 0 &&
		(type === "deposit"
			? hasMinimumDeposit &&
				(isCashDeposit ||
					(receiverReady &&
						Boolean(senderAccountName.trim()) &&
						Boolean(senderPhone.trim()) &&
						hasValidPaymentReference &&
						Boolean(paymentProofKey.trim())))
			: numericAmount <= availableBalance &&
				Boolean(withdrawalPaymentMethod) &&
				Boolean(senderAccountName.trim()) &&
				Boolean(senderPhone.trim()));
	const groupedAccounts = useMemo(() => {
		const groups = new Map<Exclude<WalletPaymentMethod, "cash">, PaymentAccount[]>();

		for (const account of depositAccounts) {
			groups.set(account.method, [...(groups.get(account.method) ?? []), account]);
		}

		return Array.from(groups.entries());
	}, [depositAccounts]);

	useEffect(() => {
		if (isCashDeposit) {
			if (paymentAccountId) setPaymentAccountId("");
			return;
		}

		if (paymentAccountId && depositAccounts.some((account) => account.id === paymentAccountId)) {
			return;
		}

		setPaymentAccountId(depositAccounts[0]?.id ?? "");
	}, [depositAccounts, isCashDeposit, paymentAccountId]);

	const createRequest = useMutation({
		mutationFn: operationsApi.createWalletRequest,
		onSuccess: async () => {
			setLastSubmittedType(type);
			setType("deposit");
			setAmount("1000");
			setPaymentAccountId("");
			setDepositPaymentMethod("kpay");
			setWithdrawalPaymentMethod("kpay");
			setNote("");
			setSenderAccountName("");
			setSenderPhone("");
			setPaymentReference("");
			setPaymentProofUrl("");
			setPaymentProofKey("");
			setFeedback(t("wallet.toast.requestSubmitted"));
			await queryClient.invalidateQueries({
				queryKey: queryKeys.walletRequests(),
			});
			showToast({
				message: t("wallet.toast.requestSubmittedMessage", {
					amount: formatAmount(Number(amount)),
					method: paymentMethodLabel(paymentMethod),
					type: t(`wallet.request.${type}`),
				}),
				title: t("wallet.toast.requestSubmittedTitle"),
				tone: "success",
			});
		},
		onError: (error) => {
			showToast({
				message: getErrorMessage(error),
				title: t("wallet.toast.requestFailedTitle"),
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
			setPaymentProofKey(uploaded.key);
			setFeedback(t("wallet.toast.screenshotUploaded"));
			setUploadProgress(100);
			showToast({
				message: uploaded.name,
				title: t("wallet.toast.screenshotUploadedTitle"),
				tone: "success",
			});
		} catch (error) {
			const message = getErrorMessage(error);
			setFeedback(message);
			setUploadProgress(0);
			showToast({
				message,
				title: t("wallet.toast.screenshotFailedTitle"),
				tone: "error",
			});
		} finally {
			setIsUploading(false);
		}
	};

	const submitRequest = () => {
		setFeedback(null);

		if (type === "deposit") {
			if (!isCashDeposit && !receiver) {
				const message = t("wallet.toast.paymentAccountUnavailable");
				setFeedback(message);
				showToast({
					message,
					title: t("wallet.toast.paymentAccountUnavailableTitle"),
					tone: "error",
				});
				return;
			}

			if (!numericAmount || numericAmount < MIN_DEPOSIT_AMOUNT) {
				const message = t("wallet.toast.minimumDeposit", {
					amount: formatAmount(MIN_DEPOSIT_AMOUNT),
				});
				setFeedback(message);
				showToast({
					message,
					title: t("wallet.toast.invalidAmountTitle"),
					tone: "error",
				});
				return;
			}

			if (!isCashDeposit && !hasValidPaymentReference) {
				const message = t("wallet.toast.transactionLast6Invalid");
				setFeedback(message);
				showToast({
					message,
					title: t("wallet.toast.detailsIncompleteTitle"),
					tone: "error",
				});
				return;
			}

			if (!canSubmit) {
				const message = t("wallet.toast.detailsIncomplete");
				setFeedback(message);
				showToast({
					message,
					title: t("wallet.toast.detailsIncompleteTitle"),
					tone: "error",
				});
				return;
			}
		} else {
			if (!senderAccountName.trim() || !senderPhone.trim()) {
				const message = t("wallet.toast.recipientRequired");
				setFeedback(message);
				showToast({
					message,
					title: t("wallet.toast.recipientRequiredTitle"),
					tone: "error",
				});
				return;
			}

			if (!numericAmount || numericAmount <= 0) {
				const message = t("wallet.toast.invalidAmount");
				setFeedback(message);
				showToast({
					message,
					title: t("wallet.toast.invalidAmountTitle"),
					tone: "error",
				});
				return;
			}

			if (numericAmount > availableBalance) {
				const message = t("wallet.toast.insufficientBalance", {
					amount: formatAmount(availableBalance),
				});
				setFeedback(message);
				showToast({
					message,
					title: t("wallet.toast.invalidAmountTitle"),
					tone: "error",
				});
				return;
			}
		}

		createRequest.mutate({
			amount: Number(amount),
			idempotencyKey: createClientIdempotencyKey(),
			note: note.trim() || undefined,
		paymentAccountId: isCashDeposit ? undefined : receiver?.id,
			paymentMethod: paymentMethod,
			paymentProofKey: paymentProofKey.trim() || undefined,
			paymentReference: paymentReference.trim() || undefined,
			senderAccountName: senderAccountName.trim() || undefined,
			senderPhone: senderPhone.trim() || undefined,
			type,
		});
	};

	const submit = (event: FormEvent<HTMLFormElement>) => {
		event.preventDefault();
		submitRequest();
	};

	return {
		amount,
		canSubmit,
		createRequest,
		feedback,
		groupedAccounts,
		isUploading,
		note,
		numericAmount,
		paymentAccountId,
		paymentAccounts,
		paymentProofUrl,
		paymentProofKey,
		paymentReference,
		isCashDeposit,
		lastSubmittedType,
		receiver,
		receiverReady,
		senderAccountName,
		senderPhone,
		setAmount,
		setNote,
		setPaymentAccountId: (value: string) => {
			setPaymentAccountId(value);
			const account = availableAccounts.find((item) => item.id === value);
			if (account) setDepositPaymentMethod(account.method);
		},
		setDepositPaymentMethod,
		setWithdrawalPaymentMethod,
		selectedDepositPaymentMethod: depositPaymentMethod,
		selectedWithdrawalPaymentMethod: withdrawalPaymentMethod,
		setPaymentReference: (value: string) =>
			setPaymentReference(normalizePaymentReferenceLast6(value)),
		setSenderAccountName,
		setSenderPhone,
		setType,
		submit,
		submitRequest,
		type,
		uploadProgress,
		uploadProof,
	};
}
