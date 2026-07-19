import { NativeTabs } from "expo-router/unstable-native-tabs";
import { useAppTheme } from "@/theme/tokens";

export default function AppTabs() {
	const colors = useAppTheme();

	return (
		<NativeTabs
			backBehavior="initialRoute"
			backgroundColor={colors.card}
			iconColor={{ default: colors.textSubtle, selected: colors.accent }}
			indicatorColor={colors.accentMuted}
			labelStyle={{
				default: { color: colors.textSubtle, fontSize: 12, fontWeight: "700" },
				selected: { color: colors.accent, fontSize: 12, fontWeight: "800" },
			}}
			tabBarRespectsIMEInsets
		>
			<NativeTabs.Trigger name="home">
				<NativeTabs.Trigger.Label>Home</NativeTabs.Trigger.Label>
				<NativeTabs.Trigger.Icon md="home" />
			</NativeTabs.Trigger>

			<NativeTabs.Trigger name="bet">
				<NativeTabs.Trigger.Label>Bet</NativeTabs.Trigger.Label>
				<NativeTabs.Trigger.Icon md="grid_view" />
			</NativeTabs.Trigger>

			<NativeTabs.Trigger name="wallet">
				<NativeTabs.Trigger.Label>Wallet</NativeTabs.Trigger.Label>
				<NativeTabs.Trigger.Icon md="account_balance_wallet" />
			</NativeTabs.Trigger>

			<NativeTabs.Trigger name="tickets">
				<NativeTabs.Trigger.Label>Tickets</NativeTabs.Trigger.Label>
				<NativeTabs.Trigger.Icon md="confirmation_number" />
			</NativeTabs.Trigger>

			<NativeTabs.Trigger name="account">
				<NativeTabs.Trigger.Label>Account</NativeTabs.Trigger.Label>
				<NativeTabs.Trigger.Icon md="person" />
			</NativeTabs.Trigger>
		</NativeTabs>
	);
}
