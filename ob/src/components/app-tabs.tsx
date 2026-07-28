import { NativeTabs } from "expo-router/unstable-native-tabs";
import { useLanguage } from "@/i18n/language";
import { useAppTheme } from "@/theme/tokens";

export default function AppTabs() {
	const colors = useAppTheme();
	const { t } = useLanguage();

	return (
		<NativeTabs
			backBehavior="initialRoute"
			backgroundColor={colors.card}
			// Keep every destination named. Five icon-only tabs are not clear enough
			// for a financial app, especially for first-time players.
			labelVisibilityMode="labeled"
			iconColor={{ default: colors.mutedStrong, selected: colors.accent }}
			indicatorColor={colors.accentMuted}
			labelStyle={{
				default: { color: colors.mutedStrong, fontSize: 12, fontWeight: "700" },
				selected: { color: colors.accent, fontSize: 12, fontWeight: "800" },
			}}
			tabBarRespectsIMEInsets
		>
			<NativeTabs.Trigger name="home">
				<NativeTabs.Trigger.Label>{t("nav.home")}</NativeTabs.Trigger.Label>
				<NativeTabs.Trigger.Icon md="home" />
			</NativeTabs.Trigger>

			<NativeTabs.Trigger name="bet">
				<NativeTabs.Trigger.Label>{t("nav.bet")}</NativeTabs.Trigger.Label>
				<NativeTabs.Trigger.Icon md="grid_view" />
			</NativeTabs.Trigger>

			<NativeTabs.Trigger name="wallet">
				<NativeTabs.Trigger.Label>{t("nav.wallet")}</NativeTabs.Trigger.Label>
				<NativeTabs.Trigger.Icon md="account_balance_wallet" />
			</NativeTabs.Trigger>

			<NativeTabs.Trigger name="tickets">
				<NativeTabs.Trigger.Label>{t("nav.tickets")}</NativeTabs.Trigger.Label>
				<NativeTabs.Trigger.Icon md="confirmation_number" />
			</NativeTabs.Trigger>

			<NativeTabs.Trigger name="account">
				<NativeTabs.Trigger.Label>{t("nav.account")}</NativeTabs.Trigger.Label>
				<NativeTabs.Trigger.Icon md="person" />
			</NativeTabs.Trigger>
		</NativeTabs>
	);
}
