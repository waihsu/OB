export const legal = {
	legal: {
		backToSignIn: "အကောင့်ဝင်ရန် ပြန်သွားမည်",
		disclaimer:
			"ဤစာမျက်နှာသည် controlled use အတွက် operational template ဖြစ်သည်။ Legal advice မဟုတ်ပါ။ Real-money public launch မလုပ်မီ ပြန်လည်စစ်ဆေးသင့်သည်။",
		lastUpdated: "နောက်ဆုံးပြင်ဆင်ချိန်: {{date}}",
		privacy: {
			link: "Privacy",
			sections: [
				{
					body: "Player app လည်ပတ်ရန်လိုအပ်သော account details၊ authentication data၊ wallet request details၊ payment proof uploads၊ bet activity၊ support messages နှင့် technical logs များကို သိမ်းဆည်းပါသည်။",
					title: "သိမ်းဆည်းသောအချက်အလက်များ",
				},
				{
					body: "Account access၊ wallet workflows၊ bet records၊ support၊ security monitoring၊ audit logs နှင့် operational reporting ပေးရန် အချက်အလက်များကို အသုံးပြုပါသည်။",
					title: "အချက်အလက်အသုံးပြုပုံ",
				},
				{
					body: "Wallet proof images နှင့် payment references များကို manual admin review အတွက်အသုံးပြုပါသည်။ Payment review နှင့်မသက်ဆိုင်သော documents သို့မဟုတ် images မတင်ပါနှင့်။",
					title: "Payment proofs",
				},
				{
					body: "Ledger rows၊ bet history၊ wallet requests နှင့် audit logs ကဲ့သို့ operational records များကို review၊ dispute handling နှင့် system integrity အတွက် ထိန်းသိမ်းပါသည်။",
					title: "မှတ်တမ်းနှင့် ထိန်းသိမ်းမှု",
				},
				{
					body: "Personal data ကို မရောင်းပါ။ Service လည်ပတ်ရန်လိုအပ်သည့်အခါ infrastructure၊ email၊ upload နှင့် hosting providers များနှင့်သာ data မျှဝေနိုင်သည်။",
					title: "Service providers",
				},
				{
					body: "Account data၊ correction သို့မဟုတ် account access ပြဿနာများအတွက် support flow မှတစ်ဆင့် operator ကိုဆက်သွယ်နိုင်သည်။",
					title: "User requests",
				},
			],
			title: "Privacy Policy",
		},
		terms: {
			link: "Terms",
			sections: [
				{
					body: "Operator မှ production launch ကို သီးခြားအတည်မပြုသေးပါက OB သည် controlled demo၊ testing နှင့် internal operation workflows အတွက်ရည်ရွယ်ပါသည်။",
					title: "Service scope",
				},
				{
					body: "Login credentials လုံခြုံစွာထိန်းသိမ်းရန်နှင့် သံသယရှိသော account activity ကို operator ထံအစီရင်ခံရန် သင့်တွင်တာဝန်ရှိသည်။",
					title: "Account responsibility",
				},
				{
					body: "Wallet deposits နှင့် withdrawals များကို manual request review ဖြင့်ဆောင်ရွက်ပါသည်။ Request တင်ခြင်းသည် approval ကိုအာမမခံပါ။",
					title: "Wallet requests",
				},
				{
					body: "Bet acceptance သည် wallet balance၊ draw status၊ configured limits၊ blocked numbers နှင့် system availability ပေါ်မူတည်သည်။",
					title: "Bet rules",
				},
				{
					body: "Configured rules ပြင်ပ သို့မဟုတ် မှားယွင်း/အလွဲသုံးစား/duplicate/fraudulent ဖြစ်နိုင်သော activity များကို operator က review၊ reject၊ reverse၊ suspend သို့မဟုတ် investigate လုပ်နိုင်သည်။",
					title: "Operational review",
				},
				{
					body: "Maintenance၊ infrastructure incidents သို့မဟုတ် operator review ကာလတွင် service မရနိုင်ပါ။ Service အသုံးပြုမှုသည် သင့်တာဝန်ဖြစ်သည်။",
					title: "Availability",
				},
			],
			title: "Terms of Service",
		},
		updatedAt: "June 18, 2026",
	},
} as const;
