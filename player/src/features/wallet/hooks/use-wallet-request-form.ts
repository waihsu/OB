import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { FormEvent } from "react";
import { useEffect, useMemo, useState } from "react";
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
	isPaymentAccountReady,
	paymentMethodLabel,
} from "../utils/wallet-formatters";
import { uploadWalletProof } from "../utils/wallet-proof-upload";

export function useWalletRequestForm() {
	const queryClient = useQueryClient();
	const { showToast } = useToast();
	const paymentAccounts = useQuery({
		queryFn: operationsApi.getPaymentAccounts,
		queryKey: queryKeys.paymentAccounts(),
	});
	const [type, setType] = useState<WalletRequestType>("deposit");
	const [paymentAccountId, setPaymentAccountId] = useState("");
	const [paymentMethodState, setPaymentMethod] = useState<WalletPaymentMethod>("kpay");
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
	const paymentMethod: WalletPaymentMethod =
		type === "deposit" ? receiver?.method ?? "cash" : paymentMethodState;
	const receiverReady = Boolean(receiver);
	const numericAmount = Number(amount);
		const canSubmit =
				numericAmount > 0 &&
				(type === "deposit"
					? receiverReady &&
						Boolean(senderAccountName.trim()) &&
						Boolean(senderPhone.trim()) &&
						Boolean(paymentReference.trim()) &&
						Boolean(paymentProofUrl.trim())
					: Boolean(paymentMethodState) && Boolean(senderAccountName.trim()) && Boolean(senderPhone.trim()));
	const groupedAccounts = useMemo(() => {
		const groups = new Map<Exclude<WalletPaymentMethod, "cash">, PaymentAccount[]>();

		for (const account of availableAccounts) {
			groups.set(account.method, [...(groups.get(account.method) ?? []), account]);
		}

		return Array.from(groups.entries());
	}, [availableAccounts]);

	useEffect(() => {
		if (
			paymentAccountId &&
			availableAccounts.some((account) => account.id === paymentAccountId)
		) {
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

	const submitRequest = () => {
		setFeedback(null);

		if (type === "deposit") {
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
		} else {
			if (!senderAccountName.trim() || !senderPhone.trim()) {
				const message = "Recipient name and phone are required for withdrawals.";
				setFeedback(message);
				showToast({ message, title: "Recipient details required", tone: "error" });
				return;
			}

			if (!numericAmount || numericAmount <= 0) {
				const message = "Enter a valid withdrawal amount.";
				setFeedback(message);
				showToast({ message, title: "Invalid amount", tone: "error" });
				return;
			}
		}

		createRequest.mutate({
			amount: Number(amount),
			idempotencyKey: createClientIdempotencyKey(),
			note: note.trim() || undefined,
			paymentAccountId: receiver?.id ?? undefined,
			paymentMethod: paymentMethod,
			paymentProofUrl: paymentProofUrl.trim() || undefined,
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
		paymentReference,
		receiver,
		receiverReady,
		senderAccountName,
		senderPhone,
		setAmount,
		setNote,
		setPaymentAccountId,
		setPaymentMethod,
		selectedPaymentMethod: paymentMethodState,
		setPaymentReference,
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
