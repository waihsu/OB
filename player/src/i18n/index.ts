import i18n from "i18next";
import LanguageDetector from "i18next-browser-languagedetector";
import { initReactI18next } from "react-i18next";
import { en } from "./resources/en";
import { my } from "./resources/my";

export const supportedLanguages = [
	{ code: "en", label: "English", shortLabel: "EN" },
	{ code: "my", label: "မြန်မာ", shortLabel: "မြန်" },
] as const;

export type SupportedLanguage = (typeof supportedLanguages)[number]["code"];

const resources = {
	en: {
		translation: en,
	},
	my: {
		translation: my,
	},
} as const;

i18n
	.use(LanguageDetector)
	.use(initReactI18next)
	.init({
		detection: {
			caches: ["localStorage"],
			lookupLocalStorage: "ob-player-language",
			order: ["localStorage"],
		},
		fallbackLng: "my",
		interpolation: {
			escapeValue: false,
		},
		nonExplicitSupportedLngs: true,
		resources,
		supportedLngs: supportedLanguages.map((language) => language.code),
	});

export default i18n;

const syncDocumentLanguage = (language = i18n.resolvedLanguage ?? i18n.language) => {
	if (typeof document === "undefined" || !language) {
		return;
	}

	document.documentElement.lang = language.toLowerCase().startsWith("my") ? "my-MM" : "en-MM";
};

i18n.on("initialized", () => syncDocumentLanguage());
i18n.on("languageChanged", (language) => syncDocumentLanguage(language));
syncDocumentLanguage();
