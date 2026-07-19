import { useCallback, useEffect, useRef, useState } from "react";
import {
	ActivityIndicator,
	KeyboardAvoidingView,
	Platform,
	Pressable,
	RefreshControl,
	ScrollView,
	Text,
	TextInput,
	View,
} from "react-native";
import { useFocusEffect } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { ApiError, playerApiFetch } from "@/lib/api";
import { authClient } from "@/lib/auth-client";
import { appRadius, type AppPalette, useAppTheme } from "@/theme/tokens";

type SupportThread = {
	id: string;
	lastMessageAt: string;
	status: "closed" | "open";
	subject: string;
};

type SupportMessage = {
	body: string;
	createdAt: string;
	id: string;
	senderKind: "admin" | "player";
	senderName: string | null;
};

type PlayerSupportChat = {
	messages: SupportMessage[];
	thread: SupportThread | null;
};

type SendSupportMessageResult = {
	message: SupportMessage;
	thread: SupportThread;
};

const quickTopics = [
	"I need help with a deposit.",
	"I need help with a withdrawal.",
	"I have a question about a bet ticket.",
	"I need help with my account.",
] as const;

const formatTime = (value: string) => {
	const date = new Date(value);
	return Number.isNaN(date.getTime()) ? "" : date.toLocaleString("en-GB", { day: "2-digit", hour: "2-digit", minute: "2-digit", month: "short" });
};

export default function SupportScreen() {
	const colors = useAppTheme();
	const scrollRef = useRef<ScrollView>(null);
	const lastMessageIdRef = useRef<string | null>(null);
	const [chat, setChat] = useState<PlayerSupportChat>({ messages: [], thread: null });
	const [draft, setDraft] = useState("");
	const [error, setError] = useState<string | null>(null);
	const [isLoading, setIsLoading] = useState(true);
	const [isRefreshing, setIsRefreshing] = useState(false);
	const [isSending, setIsSending] = useState(false);
	const [newReply, setNewReply] = useState<string | null>(null);

	const handleExpiredSession = useCallback(async (caught: unknown) => {
		if (caught instanceof ApiError && caught.status === 401) await authClient.signOut();
	}, []);

	const loadChat = useCallback(async (refresh = false, silent = false) => {
		if (!silent) {
			if (refresh) setIsRefreshing(true);
			else setIsLoading(true);
			setError(null);
		}
		try {
			const nextChat = await playerApiFetch<PlayerSupportChat>("/player/support-chat?limit=100");
			const latestMessage = nextChat.messages.at(-1);
			if (lastMessageIdRef.current && latestMessage?.id !== lastMessageIdRef.current && latestMessage?.senderKind === "admin") {
				setNewReply("New reply from Operations.");
			}
			lastMessageIdRef.current = latestMessage?.id ?? null;
			setChat(nextChat);
		} catch (caught) {
			await handleExpiredSession(caught);
			if (!silent) setError(caught instanceof Error ? caught.message : "Unable to load support messages.");
		} finally {
			if (!silent) {
				setIsLoading(false);
				setIsRefreshing(false);
			}
		}
	}, [handleExpiredSession]);

	useEffect(() => {
		const timer = setTimeout(() => void loadChat(), 0);
		return () => clearTimeout(timer);
	}, [loadChat]);

	useFocusEffect(useCallback(() => {
		const interval = setInterval(() => void loadChat(false, true), 30_000);
		return () => clearInterval(interval);
	}, [loadChat]));

	useEffect(() => {
		if (chat.messages.length === 0) return;
		const timer = setTimeout(() => scrollRef.current?.scrollToEnd({ animated: chat.messages.length > 1 }), 120);
		return () => clearTimeout(timer);
	}, [chat.messages.length]);

	const sendMessage = async () => {
		const body = draft.trim();
		if (!body || isSending) return;

		setIsSending(true);
		setError(null);
		try {
			const result = await playerApiFetch<SendSupportMessageResult>("/player/support-chat/messages", {
				body: JSON.stringify({ body }),
				method: "POST",
			});
			setDraft("");
			setChat((current) => ({
				messages: [...current.messages, result.message],
				thread: result.thread,
			}));
			lastMessageIdRef.current = result.message.id;
		} catch (caught) {
			await handleExpiredSession(caught);
			setError(caught instanceof Error ? caught.message : "Unable to send your message.");
		} finally {
			setIsSending(false);
		}
	};

	const isOpen = chat.thread?.status !== "closed";

	return (
		<SafeAreaView edges={["top"]} style={{ backgroundColor: colors.background, flex: 1 }}>
			<KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={{ flex: 1 }}>
				<ScrollView
					contentContainerStyle={styles.content}
					keyboardShouldPersistTaps="handled"
					ref={scrollRef}
					refreshControl={<RefreshControl onRefresh={() => void loadChat(true)} refreshing={isRefreshing} tintColor={colors.accent} />}
				>
					<Text style={{ color: colors.accent, fontSize: 11, fontWeight: "900", letterSpacing: 1.3 }}>SUPPORT DESK</Text>
					<Text style={{ color: colors.text, fontSize: 28, fontWeight: "900", letterSpacing: -0.7, marginTop: -5 }}>How can we help?</Text>
					<Text style={{ color: colors.muted, fontSize: 14, lineHeight: 21, marginTop: -6 }}>Send Operations a message about your wallet, tickets, or player account.</Text>

					<View style={[styles.statusCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
						<View style={[styles.supportAvatar, { backgroundColor: colors.accentMuted }]}><Text style={{ color: colors.accent, fontSize: 14, fontWeight: "900" }}>SD</Text></View>
						<View style={{ flex: 1 }}><Text style={{ color: colors.text, fontSize: 14, fontWeight: "900" }}>Operations support</Text><Text style={{ color: colors.muted, fontSize: 12, marginTop: 3 }}>{chat.thread ? "Reply from Operations will appear here." : "Start a conversation when you need help."}</Text></View>
						<View style={[styles.statusPill, { backgroundColor: isOpen ? colors.accentMuted : colors.surface }]}><View style={[styles.statusDot, { backgroundColor: isOpen ? colors.accent : colors.muted }]} /><Text style={{ color: isOpen ? colors.accent : colors.mutedStrong, fontSize: 10, fontWeight: "900" }}>{isOpen ? "OPEN" : "CLOSED"}</Text></View>
					</View>
					{newReply ? <Pressable onPress={() => setNewReply(null)} style={({ pressed }) => [styles.replyNotice, { backgroundColor: colors.accentMuted, borderColor: colors.accent, opacity: pressed ? 0.7 : 1 }]}><Text style={{ color: colors.accent, flex: 1, fontSize: 13, fontWeight: "800" }}>{newReply}</Text><Text style={{ color: colors.accent, fontSize: 18 }}>×</Text></Pressable> : null}

					<View style={[styles.chatCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
						{isLoading ? <ActivityIndicator color={colors.accent} size="large" style={{ marginVertical: 48 }} /> : null}
						{error ? <ErrorCard colors={colors} message={error} onRetry={() => void loadChat()} /> : null}
						{!isLoading && !error && chat.messages.length === 0 ? <EmptyConversation colors={colors} /> : null}
						{!isLoading && !error ? <View style={styles.messages}>{chat.messages.map((message) => <MessageBubble colors={colors} key={message.id} message={message} />)}</View> : null}
					</View>

					<View style={[styles.composer, { backgroundColor: colors.card, borderColor: colors.border }]}>
						<Text style={{ color: colors.textSubtle, fontSize: 10, fontWeight: "900", letterSpacing: 0.8 }}>QUICK TOPICS</Text>
						<View style={styles.quickTopics}>{quickTopics.map((topic) => <Pressable disabled={!isOpen || isSending} key={topic} onPress={() => setDraft(topic)} style={({ pressed }) => [styles.topic, { backgroundColor: colors.surface, borderColor: colors.border, opacity: pressed || !isOpen || isSending ? 0.55 : 1 }]}><Text style={{ color: colors.mutedStrong, fontSize: 11, fontWeight: "700" }}>{topic}</Text></Pressable>)}</View>
						<TextInput editable={isOpen && !isSending} maxLength={2000} multiline onChangeText={setDraft} placeholder="Write your message…" placeholderTextColor={colors.textSubtle} style={[styles.messageInput, { backgroundColor: colors.input, borderColor: colors.border, color: colors.text }]} textAlignVertical="top" value={draft} />
						<View style={{ alignItems: "center", flexDirection: "row", justifyContent: "space-between" }}><Text style={{ color: colors.textSubtle, fontSize: 11 }}>{draft.length}/2000</Text><Pressable disabled={!draft.trim() || !isOpen || isSending} onPress={() => void sendMessage()} style={({ pressed }) => [styles.sendButton, { backgroundColor: colors.accent, opacity: pressed || !draft.trim() || !isOpen || isSending ? 0.5 : 1 }]}>{isSending ? <ActivityIndicator color={colors.textOnAccent} /> : <Text style={{ color: colors.textOnAccent, fontSize: 13, fontWeight: "900" }}>Send message →</Text>}</Pressable></View>
						{!isOpen ? <Text style={{ color: colors.muted, fontSize: 12, lineHeight: 18 }}>This conversation is closed. Pull down to refresh or contact Operations to start a new one.</Text> : null}
					</View>
				</ScrollView>
			</KeyboardAvoidingView>
		</SafeAreaView>
	);
}

function MessageBubble({ colors, message }: { colors: AppPalette; message: SupportMessage }) {
	const isPlayer = message.senderKind === "player";
	return <View style={[styles.messageRow, { justifyContent: isPlayer ? "flex-end" : "flex-start" }]}><View style={[styles.bubble, { backgroundColor: isPlayer ? colors.accent : colors.surface, borderColor: isPlayer ? colors.accent : colors.border }]}><Text style={{ color: isPlayer ? colors.textOnAccent : colors.textSubtle, fontSize: 10, fontWeight: "900" }}>{isPlayer ? "YOU" : message.senderName ?? "OPERATIONS"}</Text><Text style={{ color: isPlayer ? colors.textOnAccent : colors.text, fontSize: 13, lineHeight: 20, marginTop: 5 }}>{message.body}</Text><Text style={{ color: isPlayer ? colors.textOnAccent : colors.muted, fontSize: 10, marginTop: 7, opacity: 0.82 }}>{formatTime(message.createdAt)}</Text></View></View>;
}

function EmptyConversation({ colors }: { colors: AppPalette }) {
	return <View style={styles.empty}><View style={[styles.emptyIcon, { backgroundColor: colors.accentMuted }]}><Text style={{ color: colors.accent, fontSize: 20, fontWeight: "900" }}>?</Text></View><Text style={{ color: colors.text, fontSize: 16, fontWeight: "900", marginTop: 5 }}>Start a support conversation</Text><Text style={{ color: colors.muted, fontSize: 13, lineHeight: 19, textAlign: "center" }}>Choose a quick topic or write your question. Operations can see your player account context.</Text></View>;
}

function ErrorCard({ colors, message, onRetry }: { colors: AppPalette; message: string; onRetry: () => void }) {
	return <View style={{ backgroundColor: colors.dangerSurface, borderColor: colors.danger, borderRadius: appRadius.surface, borderWidth: 1, margin: 14, padding: 14 }}><Text style={{ color: colors.danger, fontSize: 13, lineHeight: 19 }}>{message}</Text><Pressable onPress={onRetry} style={({ pressed }) => [{ marginTop: 9, opacity: pressed ? 0.7 : 1 }]}><Text style={{ color: colors.danger, fontSize: 13, fontWeight: "900" }}>Try again</Text></Pressable></View>;
}

const styles = {
	content: { gap: 14, padding: 20, paddingBottom: 42 },
	statusCard: { alignItems: "center", borderRadius: appRadius.surface, borderWidth: 1, flexDirection: "row", gap: 12, padding: 15 },
	supportAvatar: { alignItems: "center", borderRadius: 16, height: 44, justifyContent: "center", width: 44 },
	statusPill: { alignItems: "center", borderRadius: appRadius.pill, flexDirection: "row", gap: 6, paddingHorizontal: 9, paddingVertical: 6 },
	statusDot: { borderRadius: 5, height: 7, width: 7 },
	replyNotice: { alignItems: "center", borderRadius: appRadius.control, borderWidth: 1, flexDirection: "row", gap: 10, minHeight: 46, paddingHorizontal: 13 },
	chatCard: { borderRadius: appRadius.card, borderWidth: 1, minHeight: 240, overflow: "hidden" },
	messages: { gap: 10, padding: 14 },
	messageRow: { flexDirection: "row" },
	bubble: { borderRadius: appRadius.surface, borderWidth: 1, maxWidth: "86%", padding: 12 },
	empty: { alignItems: "center", gap: 7, justifyContent: "center", minHeight: 240, padding: 28 },
	emptyIcon: { alignItems: "center", borderRadius: 18, height: 48, justifyContent: "center", width: 48 },
	composer: { borderRadius: appRadius.card, borderWidth: 1, gap: 11, padding: 14 },
	quickTopics: { flexDirection: "row", flexWrap: "wrap", gap: 7 },
	topic: { borderRadius: appRadius.pill, borderWidth: 1, paddingHorizontal: 10, paddingVertical: 7 },
	messageInput: { borderRadius: appRadius.control, borderWidth: 1, fontSize: 14, lineHeight: 20, maxHeight: 160, minHeight: 92, padding: 12 },
	sendButton: { alignItems: "center", borderRadius: appRadius.control, justifyContent: "center", minHeight: 44, minWidth: 128, paddingHorizontal: 13 },
} as const;
