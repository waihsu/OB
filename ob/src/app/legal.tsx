import { router, useLocalSearchParams } from "expo-router";
import { Pressable, ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { appRadius, useAppTheme } from "@/theme/tokens";

const legalContent = {
	privacy: {
		disclaimer: "ဤစာမျက်နှာသည် controlled use အတွက် operational template ဖြစ်သည်။ Legal advice မဟုတ်ပါ။ Real-money public launch မလုပ်မီ ပြန်လည်စစ်ဆေးသင့်သည်။",
		sections: [
			["သိမ်းဆည်းသောအချက်အလက်များ", "Player app လည်ပတ်ရန်လိုအပ်သော account details၊ authentication data၊ wallet request details၊ payment proof uploads၊ bet activity၊ support messages နှင့် technical logs များကို သိမ်းဆည်းပါသည်။"],
			["အချက်အလက်အသုံးပြုပုံ", "Account access၊ wallet workflows၊ bet records၊ support၊ security monitoring၊ audit logs နှင့် operational reporting ပေးရန် အချက်အလက်များကို အသုံးပြုပါသည်။"],
			["Payment proofs", "Wallet proof images နှင့် payment references များကို manual admin review အတွက်အသုံးပြုပါသည်။ Payment review နှင့်မသက်ဆိုင်သော documents သို့မဟုတ် images မတင်ပါနှင့်။"],
			["မှတ်တမ်းနှင့် ထိန်းသိမ်းမှု", "Ledger rows၊ bet history၊ wallet requests နှင့် audit logs ကဲ့သို့ operational records များကို review၊ dispute handling နှင့် system integrity အတွက် ထိန်းသိမ်းပါသည်။"],
			["Service providers", "Personal data ကို မရောင်းပါ။ Service လည်ပတ်ရန်လိုအပ်သည့်အခါ infrastructure၊ email၊ upload နှင့် hosting providers များနှင့်သာ data မျှဝေနိုင်သည်။"],
			["User requests", "Account data၊ correction သို့မဟုတ် account access ပြဿနာများအတွက် support flow မှတစ်ဆင့် operator ကိုဆက်သွယ်နိုင်သည်။"],
		],
		title: "Privacy Policy",
	},
	terms: {
		disclaimer: "ဤစာမျက်နှာသည် controlled use အတွက် operational template ဖြစ်သည်။ Legal advice မဟုတ်ပါ။ Real-money public launch မလုပ်မီ ပြန်လည်စစ်ဆေးသင့်သည်။",
		sections: [
			["Service scope", "Operator မှ production launch ကို သီးခြားအတည်မပြုသေးပါက OB သည် controlled demo၊ testing နှင့် internal operation workflows အတွက်ရည်ရွယ်ပါသည်။"],
			["Account responsibility", "Login credentials လုံခြုံစွာထိန်းသိမ်းရန်နှင့် သံသယရှိသော account activity ကို operator ထံအစီရင်ခံရန် သင့်တွင်တာဝန်ရှိသည်။"],
			["Wallet requests", "Wallet deposits နှင့် withdrawals များကို manual request review ဖြင့်ဆောင်ရွက်ပါသည်။ Request တင်ခြင်းသည် approval ကိုအာမမခံပါ။"],
			["Bet rules", "Bet acceptance သည် wallet balance၊ draw status၊ configured limits၊ blocked numbers နှင့် system availability ပေါ်မူတည်သည်။"],
			["Operational review", "Configured rules ပြင်ပ သို့မဟုတ် မှားယွင်း/အလွဲသုံးစား/duplicate/fraudulent ဖြစ်နိုင်သော activity များကို operator က review၊ reject၊ reverse၊ suspend သို့မဟုတ် investigate လုပ်နိုင်သည်။"],
			["Availability", "Maintenance၊ infrastructure incidents သို့မဟုတ် operator review ကာလတွင် service မရနိုင်ပါ။ Service အသုံးပြုမှုသည် သင့်တာဝန်ဖြစ်သည်။"],
		],
		title: "Terms of Service",
	},
} as const;

export default function LegalScreen() {
	const colors = useAppTheme();
	const params = useLocalSearchParams<{ kind?: string }>();
	const kind = params.kind === "privacy" ? "privacy" : "terms";
	const document = legalContent[kind];

	return <SafeAreaView edges={["top"]} style={{ backgroundColor: colors.background, flex: 1 }}><ScrollView contentContainerStyle={{ gap: 14, padding: 20, paddingBottom: 42 }}><View style={{ alignItems: "center", flexDirection: "row", justifyContent: "space-between" }}><Pressable onPress={() => router.back()} style={({ pressed }) => [{ minHeight: 36, justifyContent: "center", opacity: pressed ? 0.7 : 1 }]}><Text style={{ color: colors.accent, fontSize: 13, fontWeight: "900" }}>← Back</Text></Pressable><Pressable onPress={() => router.replace({ pathname: "/legal", params: { kind: kind === "terms" ? "privacy" : "terms" } })} style={({ pressed }) => [{ minHeight: 36, justifyContent: "center", opacity: pressed ? 0.7 : 1 }]}><Text style={{ color: colors.accent, fontSize: 13, fontWeight: "900" }}>{kind === "terms" ? "Privacy" : "Terms"}</Text></Pressable></View><View style={{ backgroundColor: colors.card, borderColor: colors.border, borderRadius: appRadius.card, borderWidth: 1, gap: 11, padding: 19 }}><Text style={{ color: colors.accent, fontSize: 11, fontWeight: "900", letterSpacing: 1.2 }}>OB 2D / 3D</Text><Text style={{ color: colors.text, fontSize: 27, fontWeight: "900", letterSpacing: -0.7 }}>{document.title}</Text><Text style={{ color: colors.textSubtle, fontSize: 12 }}>Last updated: June 18, 2026</Text><View style={{ backgroundColor: colors.dangerSurface, borderColor: colors.danger, borderRadius: appRadius.surface, borderWidth: 1, padding: 13 }}><Text style={{ color: colors.danger, fontSize: 12, lineHeight: 18 }}>{document.disclaimer}</Text></View></View><View style={{ backgroundColor: colors.card, borderColor: colors.border, borderRadius: appRadius.card, borderWidth: 1, overflow: "hidden" }}>{document.sections.map(([title, body], index) => <View key={title} style={{ borderBottomColor: colors.border, borderBottomWidth: index === document.sections.length - 1 ? 0 : 1, gap: 8, padding: 18 }}><Text style={{ color: colors.text, fontSize: 16, fontWeight: "900" }}>{title}</Text><Text style={{ color: colors.muted, fontSize: 13, lineHeight: 21 }}>{body}</Text></View>)}</View></ScrollView></SafeAreaView>;
}
