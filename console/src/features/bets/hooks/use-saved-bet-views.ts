import { useEffect, useState } from "react";
import type { BetFilters } from "@/entities/operations/types";
import { useToast } from "@/components/toast-context";
import type { SavedBetFilterView } from "../types";
import { loadSavedBetFilterViews, saveBetFilterViews } from "../utils/saved-bet-filter-views";

export const useSavedBetViews = ({
	filters,
	onApply,
}: {
	filters: BetFilters;
	onApply: (filters: BetFilters) => void;
}) => {
	const { showToast } = useToast();
	const [savedViews, setSavedViews] = useState<SavedBetFilterView[]>([]);
	const [savedViewName, setSavedViewName] = useState("");
	const [selectedSavedView, setSelectedSavedView] = useState("");

	useEffect(() => {
		setSavedViews(loadSavedBetFilterViews());
	}, []);

	const saveCurrentFilters = () => {
		const name = savedViewName.trim();

		if (!name) {
			showToast({
				message: "Enter a name to save this view.",
				title: "Save view",
				tone: "info",
			});
			return;
		}

		const nextViews = [
			...savedViews.filter((view) => view.name !== name),
			{ filters, name },
		];

		saveBetFilterViews(nextViews);
		setSavedViews(nextViews);
		setSavedViewName("");
		setSelectedSavedView(name);
		showToast({
			message: "Filter view saved.",
			title: "Saved view",
			tone: "success",
		});
	};

	const applySavedView = (viewName: string) => {
		setSelectedSavedView(viewName);
		const view = savedViews.find((item) => item.name === viewName);
		if (!view) {
			return;
		}

		onApply(view.filters);
	};

	const deleteSavedView = (name: string) => {
		const nextViews = savedViews.filter((view) => view.name !== name);
		saveBetFilterViews(nextViews);
		setSavedViews(nextViews);
		if (selectedSavedView === name) {
			setSelectedSavedView("");
		}
		showToast({
			message: "Saved view removed.",
			title: "Saved view",
			tone: "info",
		});
	};

	return {
		applySavedView,
		deleteSavedView,
		saveCurrentFilters,
		savedViewName,
		savedViews,
		selectedSavedView,
		setSavedViewName,
	};
};
