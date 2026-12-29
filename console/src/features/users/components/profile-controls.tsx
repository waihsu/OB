import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Loader2, Save } from "lucide-react";
import { useState } from "react";
import { useToast } from "@/components/toast-context";
import { Button } from "@/components/ui/button";
import { operationsApi } from "@/entities/operations/api";
import type {
	AdminUser,
	ProfileStatus,
	UserRole,
} from "@/entities/operations/types";
import { queryKeys } from "@/shared/api/query-keys";
import { getErrorMessage } from "../utils/user-formatters";
import { useAdminI18n } from "@/app/admin-i18n";

export function ProfileControls({
	canManage,
	user,
}: {
	canManage: boolean;
	user: AdminUser;
}) {
	const { t } = useAdminI18n();
	const queryClient = useQueryClient();
	const { showToast } = useToast();
	const [role, setRole] = useState<UserRole>(user.role ?? "viewer");
	const [status, setStatus] = useState<ProfileStatus>(user.status ?? "inactive");
	const saveProfile = useMutation({
		mutationFn: operationsApi.upsertProfile,
		onSuccess: async () => {
			await queryClient.invalidateQueries({ queryKey: queryKeys.users() });
			await queryClient.invalidateQueries({ queryKey: queryKeys.profiles() });
			showToast({
				message: t("{{name}} is {{status}} as {{role}}.", { name: user.name, status: t(status), role: t(role) }),
				title: t("Access updated"),
				tone: "success",
			});
		},
		onError: (error) => {
			showToast({
				message: getErrorMessage(error),
				title: t("Access update failed"),
				tone: "error",
			});
		},
	});

	return (
		<div className="flex flex-wrap items-center gap-2">
			<select
				className="h-8 rounded-sm border border-white/10 bg-black/25 px-2 text-sm outline-none focus:border-ring focus:ring-2 focus:ring-ring/20"
				disabled={!canManage || saveProfile.isPending}
				onChange={(event) => setRole(event.target.value as UserRole)}
				value={role}
			>
				<option value="viewer">{t("viewer")}</option>
				<option value="operator">{t("operator")}</option>
				<option value="admin">{t("admin")}</option>
			</select>
			<select
				className="h-8 rounded-sm border border-white/10 bg-black/25 px-2 text-sm outline-none focus:border-ring focus:ring-2 focus:ring-ring/20"
				disabled={!canManage || saveProfile.isPending}
				onChange={(event) => setStatus(event.target.value as ProfileStatus)}
				value={status}
			>
				<option value="inactive">{t("inactive")}</option>
				<option value="active">{t("active")}</option>
				<option value="suspended">{t("suspended")}</option>
			</select>
			<Button
				disabled={!canManage || saveProfile.isPending}
				onClick={() =>
					saveProfile.mutate({
						role,
						status,
						userId: user.userId,
					})
				}
				size="sm"
				type="button"
				variant="outline"
			>
				{saveProfile.isPending ? (
					<Loader2 className="size-4 animate-spin" />
				) : (
					<Save className="size-4" />
				)}
				<span>{t("Save")}</span>
			</Button>
			{saveProfile.isError ? (
				<div className="text-xs text-destructive">
					{getErrorMessage(saveProfile.error)}
				</div>
			) : null}
		</div>
	);
}
