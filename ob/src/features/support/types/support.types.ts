export type SupportThread = {
	id: string;
	lastMessageAt: string;
	status: "closed" | "open";
	subject: string;
};

export type SupportMessage = {
	body: string;
	createdAt: string;
	id: string;
	senderKind: "admin" | "player";
	senderName: string | null;
};

export type PlayerSupportChat = {
	messages: SupportMessage[];
	thread: SupportThread | null;
};

export type SendSupportMessageResult = {
	message: SupportMessage;
	thread: SupportThread;
};
