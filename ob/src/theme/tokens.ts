import { useColorScheme } from "react-native";

const dark = {
	accent: "#28D67A",
	accentMuted: "#163D2A",
	accentPressed: "#13AD5C",
	background: "#07110D",
	border: "#263C31",
	borderStrong: "#395442",
	card: "#101B16",
	cardElevated: "#16251D",
	danger: "#FF9CA8",
	dangerSurface: "#341E25",
	input: "#0B1510",
	live: "#82F3B0",
	muted: "#9FB6A7",
	mutedStrong: "#C1D2C7",
	surface: "#0C1712",
	text: "#F4FBF7",
	textOnAccent: "#03170C",
	textSubtle: "#749181",
	white: "#FFFFFF",
} as const;

const light = {
	accent: "#078B47",
	accentMuted: "#DDF6E8",
	accentPressed: "#056D37",
	background: "#F4F8F5",
	border: "#D8E4DC",
	borderStrong: "#BDD1C3",
	card: "#FFFFFF",
	cardElevated: "#F9FCFA",
	danger: "#B4233C",
	dangerSurface: "#FFF0F2",
	input: "#FFFFFF",
	live: "#087F42",
	muted: "#587064",
	mutedStrong: "#40574B",
	surface: "#EDF5F0",
	text: "#10271A",
	textOnAccent: "#FFFFFF",
	textSubtle: "#769184",
	white: "#FFFFFF",
} as const;

export type AppPalette = { [Key in keyof typeof dark]: string };

export const appPalettes: { dark: AppPalette; light: AppPalette } = { dark, light };

export const useAppTheme = () => appPalettes[useColorScheme() === "light" ? "light" : "dark"];

export const appRadius = {
	card: 24,
	control: 14,
	pill: 999,
	surface: 18,
} as const;
