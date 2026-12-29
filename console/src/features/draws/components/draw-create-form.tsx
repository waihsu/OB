import { Loader2, Plus } from "lucide-react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { FormEvent } from "react";
import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/toast-context";
import { operationsApi } from "@/entities/operations/api";
import type { DrawGameType } from "@/entities/operations/types";
import { queryKeys } from "@/shared/api/query-keys";
import { getErrorMessage, toDateTimeLocal } from "../utils/draw-formatters";

export function DrawCreateForm({ canOperate }: { canOperate: boolean }) {
	const now = useMemo(() => new Date(), []);
	const queryClient = useQueryClient();
	const { showToast } = useToast();
	const [gameType, setGameType] = useState<DrawGameType>("two_d");
	const [name, setName] = useState("Manual 2D draw");
	const [openAt, setOpenAt] = useState(toDateTimeLocal(now));
	const [closeAt, setCloseAt] = useState(
		toDateTimeLocal(new Date(now.getTime() + 60 * 60_000)),
	);
	const [status, setStatus] = useState<"draft" | "open">("open");

	const createDraw = useMutation({
		mutationFn: operationsApi.createDraw,
		onSuccess: async () => {
			await queryClient.invalidateQueries({ queryKey: queryKeys.draws() });
			showToast({
				message: `${name} is ${status}.`,
				title: "Draw created",
				tone: "success",
			});
		},
		onError: (error) => {
			showToast({
				message: getErrorMessage(error),
				title: "Draw creation failed",
				tone: "error",
			});
		},
	});

	const submit = (event: FormEvent<HTMLFormElement>) => {
		event.preventDefault();
		createDraw.mutate({
			closeAt: new Date(closeAt).toISOString(),
			gameType,
			name,
			openAt: new Date(openAt).toISOString(),
			status,
		});
	};

	return (
		<form className="ops-card" onSubmit={submit}>
			<div className="border-b border-white/10 px-4 py-3">
				<div className="ops-eyebrow">Schedule</div>
				<h2 className="ops-title-sm mt-1">Create draw</h2>
			</div>
			<div className="grid gap-3 p-4 md:grid-cols-2 xl:grid-cols-[170px_minmax(220px,1.3fr)_1fr_1fr_160px]">
				<label className="space-y-1.5">
					<span className="text-sm font-medium">Game</span>
					<div className="grid grid-cols-2 gap-1 rounded-sm border border-white/10 bg-white/5 p-1">
						{[
							{ label: "2D", value: "two_d" as const },
							{ label: "3D", value: "three_d" as const },
						].map((option) => (
							<button
								className={[
									"h-9 rounded-sm text-sm font-semibold transition",
									gameType === option.value
										? "bg-primary text-primary-foreground"
										: "text-muted-foreground hover:bg-white/10 hover:text-foreground",
								].join(" ")}
								disabled={!canOperate || createDraw.isPending}
								key={option.value}
								onClick={() => {
									setGameType(option.value);
									setName(
										option.value === "three_d"
											? "Manual 3D draw"
											: "Manual 2D draw",
									);
								}}
								type="button"
							>
								{option.label}
							</button>
						))}
					</div>
				</label>

				<label className="space-y-1.5">
					<span className="text-sm font-medium">Name</span>
					<input
						className="ops-input"
						disabled={!canOperate || createDraw.isPending}
						onChange={(event) => setName(event.target.value)}
						required
						value={name}
					/>
				</label>

				<label className="space-y-1.5">
					<span className="text-sm font-medium">Open</span>
					<input
						className="ops-input"
						disabled={!canOperate || createDraw.isPending}
						onChange={(event) => setOpenAt(event.target.value)}
						required
						type="datetime-local"
						value={openAt}
					/>
				</label>

				<label className="space-y-1.5">
					<span className="text-sm font-medium">Close</span>
					<input
						className="ops-input"
						disabled={!canOperate || createDraw.isPending}
						onChange={(event) => setCloseAt(event.target.value)}
						required
						type="datetime-local"
						value={closeAt}
					/>
				</label>

				<label className="space-y-1.5">
					<span className="text-sm font-medium">Status</span>
					<select
						className="ops-input"
						disabled={!canOperate || createDraw.isPending}
						onChange={(event) => setStatus(event.target.value as "draft" | "open")}
						value={status}
					>
						<option value="open">open</option>
						<option value="draft">draft</option>
					</select>
				</label>
			</div>

			<div className="flex flex-col gap-3 border-t border-white/10 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
				<div className="text-sm text-muted-foreground">
					{canOperate ? "Operator access enabled" : "Operator role required"}
				</div>
				<Button disabled={!canOperate || createDraw.isPending} type="submit">
					{createDraw.isPending ? (
						<Loader2 className="size-4 animate-spin" />
					) : (
						<Plus className="size-4" />
					)}
					<span>Create</span>
				</Button>
			</div>

			{createDraw.isError ? (
				<div className="border-t border-white/10 px-4 py-3 text-sm text-destructive">
					{getErrorMessage(createDraw.error)}
				</div>
			) : null}
		</form>
	);
}
