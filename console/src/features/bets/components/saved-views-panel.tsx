import { Button } from "@/components/ui/button";
import type { SavedBetFilterView } from "../types";

export function SavedViewsPanel({
	onApply,
	onDelete,
	onSave,
	savedViewName,
	savedViews,
	selectedSavedView,
	setSavedViewName,
}: {
	onApply: (name: string) => void;
	onDelete: (name: string) => void;
	onSave: () => void;
	savedViewName: string;
	savedViews: SavedBetFilterView[];
	selectedSavedView: string;
	setSavedViewName: (name: string) => void;
}) {
	return (
		<div className="ops-card p-3">
			<div className="grid gap-3 xl:grid-cols-[minmax(220px,0.8fr)_minmax(260px,1fr)_auto] xl:items-end">
				<div className="min-w-0">
					<div className="text-sm font-semibold">Saved filter views</div>
					<p className="mt-1 text-sm text-muted-foreground">
						Load or save search setup.
					</p>
				</div>
				<div className="grid gap-2 sm:grid-cols-[minmax(180px,0.8fr)_minmax(180px,1fr)]">
					<select
						className="ops-input"
						onChange={(event) => onApply(event.target.value)}
						value={selectedSavedView}
					>
						<option value="">Load saved view</option>
						{savedViews.map((view) => (
							<option key={view.name} value={view.name}>
								{view.name}
							</option>
						))}
					</select>
					<input
						className="ops-input"
						onChange={(event) => setSavedViewName(event.target.value)}
						placeholder="New view name"
						value={savedViewName}
					/>
				</div>
				<div className="flex flex-wrap gap-2 xl:justify-end">
					<Button onClick={onSave} type="button" variant="outline">
						Save view
					</Button>
					{selectedSavedView ? (
						<Button
							onClick={() => onDelete(selectedSavedView)}
							type="button"
							variant="outline"
						>
							Delete
						</Button>
					) : null}
				</div>
			</div>
		</div>
	);
}
