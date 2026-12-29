import {
	createContext,
	type ReactNode,
	useCallback,
	useContext,
	useEffect,
	useMemo,
	useState,
} from "react";

export type Theme = "dark" | "light";

const themeStorageKey = "ob-player-theme";

const readStoredTheme = (): Theme | null => {
	if (typeof window === "undefined") {
		return null;
	}

	const stored = window.localStorage.getItem(themeStorageKey);
	return stored === "light" || stored === "dark" ? stored : null;
};

// The player experience is designed dark-first. A visitor's saved choice still wins.
export const getInitialTheme = (): Theme => readStoredTheme() ?? "dark";

export const applyTheme = (theme: Theme) => {
	if (typeof document === "undefined") {
		return;
	}

	const root = document.documentElement;
	root.classList.toggle("dark", theme === "dark");
	root.classList.toggle("light", theme === "light");
	root.style.colorScheme = theme;
	const themeColor = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
	if (themeColor) {
		themeColor.content = theme === "dark" ? "#0a0f0d" : "#f4f7f5";
	}
};

export const applyInitialTheme = () => applyTheme(getInitialTheme());

type ThemeContextValue = {
	theme: Theme;
	setTheme: (theme: Theme) => void;
	toggleTheme: () => void;
};

const ThemeContext = createContext<ThemeContextValue | null>(null);

export function ThemeProvider({ children }: { children: ReactNode }) {
	const [theme, setThemeState] = useState<Theme>(() => getInitialTheme());

	useEffect(() => {
		applyTheme(theme);
		window.localStorage.setItem(themeStorageKey, theme);
	}, [theme]);

	const setTheme = useCallback((nextTheme: Theme) => {
		setThemeState(nextTheme);
	}, []);

	const toggleTheme = useCallback(() => {
		setThemeState((currentTheme) => (currentTheme === "dark" ? "light" : "dark"));
	}, []);

	const value = useMemo(
		() => ({ setTheme, theme, toggleTheme }),
		[setTheme, theme, toggleTheme],
	);

	return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
	const value = useContext(ThemeContext);

	if (!value) {
		throw new Error("useTheme must be used within ThemeProvider");
	}

	return value;
}
