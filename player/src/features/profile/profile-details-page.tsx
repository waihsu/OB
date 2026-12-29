import { Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Loader2, Save, UserRound } from "lucide-react";
import type { FormEvent } from "react";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/toast-context";
import { operationsApi } from "@/entities/operations/api";
import { queryKeys } from "@/shared/api/query-keys";

const getErrorMessage = (error: unknown) =>
	error instanceof Error ? error.message : null;

export function ProfileDetailsPage() {
	const { t } = useTranslation();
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
				message: t("profile.details.savedMessage"),
				title: t("profile.details.savedTitle"),
				tone: "success",
			});
		},
		onError: (error) => {
			showToast({
				message: getErrorMessage(error) ?? t("profile.common.somethingWrong"),
				title: t("profile.details.saveError"),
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
		<div className="profile-page-shell grid gap-4 pb-3 sm:gap-5 sm:pb-0">
			<div className="profile-subpage-header">
				<Button asChild className="profile-back-button" size="icon" variant="outline">
					<Link to="/profile">
						<ArrowLeft className="size-4" />
					</Link>
				</Button>
				<div>
					<h1 className="type-title font-semibold">{t("profile.details.playerDetails")}</h1>
				</div>
			</div>

			<section className="profile-panel-card overflow-hidden">
				<div className="profile-panel-header">
					<h2 className="text-base font-semibold">
						{t("profile.details.displayInformation")}
					</h2>
					<p className="mt-1 text-sm text-muted-foreground">
						{t("profile.details.description")}
					</p>
				</div>

				<form className="profile-form-body" onSubmit={submit}>
					{profile.isError ? (
						<div className="profile-alert profile-alert-error" role="alert">
							<span>{t("profile.details.loadError")}</span>
							<Button onClick={() => void profile.refetch()} type="button" variant="outline">
								{t("profile.overview.retry")}
							</Button>
						</div>
					) : null}
					<label className="profile-field">
						<span className="profile-field-label">
							{t("profile.details.displayName")}
						</span>
						<input
							autoComplete="name"
							className="input-premium"
							disabled={!profile.data || updateProfile.isPending}
							maxLength={80}
							minLength={2}
							onChange={(event) => setName(event.target.value)}
							required
							value={name}
						/>
					</label>

					<Button
						className="w-full sm:w-auto"
						disabled={updateProfile.isPending || profile.isPending || !profile.data}
						type="submit"
					>
						{updateProfile.isPending ? (
							<Loader2 className="size-4 animate-spin" />
						) : (
							<Save className="size-4" />
						)}
						<span>{t("profile.common.saveChanges")}</span>
					</Button>
				</form>
			</section>

			<section className="profile-record-card">
				<div className="flex items-start gap-3">
					<div className="profile-record-icon">
						<UserRound className="size-5 text-muted-foreground" />
					</div>
					<div className="min-w-0">
						<div className="text-sm font-semibold">
							{t("profile.details.accountRecord")}
						</div>
						<div className="mt-2 grid gap-2 text-sm text-muted-foreground">
							<div className="profile-record-value">
								{t("profile.common.email")}:{" "}
								{profile.data?.email ?? t("profile.common.loading")}
							</div>
						</div>
					</div>
				</div>
			</section>
		</div>
	);
}
