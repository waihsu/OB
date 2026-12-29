import { useEffect, useMemo, useState } from "react";
import type {
	LedgerFilters,
	WalletRequestFilters,
} from "@/entities/operations/types";
import {
	DEFAULT_PAGE_SIZE,
	getPageOffset,
} from "@/shared/pagination";
import type { WalletSection } from "../types";

export const useWalletFilters = ({
	initialLedgerFilters = {},
	initialRequestFilters,
}: {
	initialLedgerFilters?: LedgerFilters;
	initialRequestFilters?: WalletRequestFilters;
}) => {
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
	const showLedgerForUser = (userId: string) => {
		setLedgerPage(0);
		setFilters({ userId });
		setActiveSection("ledger");
	};
	const updateLedgerFilters = (nextFilters: LedgerFilters) => {
		setLedgerPage(0);
		setFilters(nextFilters);
	};
	const updateRequestFilters = (nextFilters: WalletRequestFilters) => {
		setRequestPage(0);
		setRequestFilters(nextFilters);
	};

	return {
		activeSection,
		filters,
		ledgerPage,
		pagedLedgerFilters,
		pagedRequestFilters,
		requestFilters,
		requestPage,
		setActiveSection,
		setLedgerPage,
		setRequestPage,
		showLedgerForUser,
		updateLedgerFilters,
		updateRequestFilters,
	};
};
