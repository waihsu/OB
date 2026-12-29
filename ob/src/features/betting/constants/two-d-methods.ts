import type { TwoDPatternKind } from "shared";

export const twoDMethodLabels: Record<TwoDPatternKind, string> = {
	back: "ပိတ်", brake: "ဘရိတ်", direct: "ဒဲ့", double: "အပူး", evenEven: "စုံစုံ", evenOdd: "စုံမ", front: "ထိပ်", oddEven: "မစုံ", oddOdd: "မမ", reverse: "အပြန်", round: "ပတ်",
};

export const twoDMethodHints: Record<TwoDPatternKind, string> = {
	back: "5 → 05 … 95", brake: "5 → ပေါင်းလဒ် 5", direct: "12 → 12", double: "00, 11 … 99", evenEven: "စုံ + စုံ", evenOdd: "စုံ + မ", front: "5 → 50 … 59", oddEven: "မ + စုံ", oddOdd: "မ + မ", reverse: "12 → 12, 21", round: "5 → ထိပ် + ပိတ်",
};
