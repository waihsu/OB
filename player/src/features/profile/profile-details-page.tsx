import { Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Loader2, Save, UserRound } from "lucide-react";
import type { FormEvent } from "react";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/toast-context";
import { operationsApi } from "@/entities/operations/api";
import { queryKeys } from "@/shared/api/query-keys";

const getErrorMessage = (error: unknown) =>
	error instanceof Error ? error.message : "Something went wrong";

const formatDate = (value?: string) =>
	value
		? new Intl.DateTimeFormat("en-US", {
				dateStyle: "medium",
				timeStyle: "short",
			}).format(new Date(value))
		: "Loading";

export function ProfileDetailsPage() {
	const queryClient = useQueryClient();
	const { showToast } = useToast();
	const [name, setName] = useState("");
	const profile = useQuery({
		queryFn: operationsApi.getMe,
		queryKey: queryKeys.me(),
	});
	const updateProfile = useMutation({
		mutationFn: operationsApi.updateProfile,
		onSuccess: async (updatedProfile) => {
			queryClient.setQueryData(queryKeys.me(), updatedProfile);
			await queryClient.invalidateQueries({ queryKey: queryKeys.dashboard() });
			showToast({
				message: "Your display name was updated.",
				title: "Profile saved",
				tone: "success",
			});
		},
		onError: (error) => {
			showToast({
				message: getErrorMessage(error),
				title: "Could not save profile",
				tone: "error",
			});
		},
	});

	useEffect(() => {
		if (profile.data?.name) {
			setName(profile.data.name);
		}
	}, [profile.data?.name]);

	const submit = (event: FormEvent<HTMLFormElement>) => {
		event.preventDefault();
		updateProfile.mutate({ name });
	};

	return (
		<div className="space-y-4 pb-3 sm:space-y-5 sm:pb-0">
			<div className="flex items-center gap-3">
				<Button asChild size="icon" variant="outline">
					<Link to="/profile">
						<ArrowLeft className="size-4" />
					</Link>
				</Button>
				<div>
					<div className="section-eyebrow">Profile</div>
					<h1 className="type-title font-semibold">Player details</h1>
				</div>
			</div>

			<section className="premium-card overflow-hidden">
				<div className="border-b border-white/10 px-4 py-3">
					<h2 className="text-base font-semibold">Display information</h2>
					<p className="mt-1 text-sm text-muted-foreground">
						This name appears in your player account and support conversations.
					</p>
				</div>

				<form className="space-y-4 p-4" onSubmit={submit}>
					<label className="block space-y-2">
						<span className="text-sm font-medium">Display name</span>
						<input
							autoComplete="name"
							className="input-premium"
							maxLength={80}
							minLength={2}
							onChange={(event) => setName(event.target.value)}
							required
							value={name}
						/>
					</label>

					<Button
						className="w-full sm:w-auto"
						disabled={updateProfile.isPending || profile.isPending}
						type="submit"
					>
						{updateProfile.isPending ? (
							<Loader2 className="size-4 animate-spin" />
						) : (
							<Save className="size-4" />
						)}
						<span>Save changes</span>
					</Button>
				</form>
			</section>

			<section className="premium-card p-4">
				<div className="flex items-start gap-3">
					<div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-white/8 ring-1 ring-white/10">
						<UserRound className="size-5 text-muted-foreground" />
					</div>
					<div className="min-w-0">
						<div className="text-sm font-semibold">Account record</div>
						<div className="mt-2 grid gap-2 text-sm text-muted-foreground">
							<div className="truncate">Email: {profile.data?.email ?? "Loading"}</div>
							<div>Created: {formatDate(profile.data?.createdAt)}</div>
							<div>Updated: {formatDate(profile.data?.updatedAt)}</div>
						</div>
					</div>
				</div>
			</section>
		</div>
	);
}
