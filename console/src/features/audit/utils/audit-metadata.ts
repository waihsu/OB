export const metadataRecord = (metadata: unknown) =>
	metadata && typeof metadata === "object" && !Array.isArray(metadata)
		? (metadata as Record<string, unknown>)
		: {};

export const metadataString = (metadata: unknown, key: string) => {
	const value = metadataRecord(metadata)[key];
	return typeof value === "string" ? value : undefined;
};

export const walletRequestStatusFromAction = (action: string) => {
	if (action.endsWith(".approve")) {
		return "approved" as const;
	}

	if (action.endsWith(".reject")) {
		return "rejected" as const;
	}

	if (action.endsWith(".cancel")) {
		return "cancelled" as const;
	}

	if (action.endsWith(".create")) {
		return "pending" as const;
	}

	return undefined;
};
