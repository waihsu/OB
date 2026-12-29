import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Loader2, ShieldCheck } from "lucide-react";
import { useToast } from "@/components/toast-context";
import { Button } from "@/components/ui/button";
import { operationsApi } from "@/entities/operations/api";
import { queryKeys } from "@/shared/api/query-keys";
import { getErrorMessage } from "../utils/user-formatters";
import { useAdminI18n } from "@/app/admin-i18n";

export function VerifyUserButton({
	canManage,
	userId,
}: {
	canManage: boolean;
	userId: string;
}) {
	const { t } = useAdminI18n();
	const queryClient = useQueryClient();
	const { showToast } = useToast();
	const verify = useMutation({
		mutationFn: () => operationsApi.verifyUserEmail(userId),
		onSuccess: async () => {
			await Promise.all([
				queryClient.invalidateQueries({ queryKey: queryKeys.users() }),
				queryClient.invalidateQueries({ queryKey: queryKeys.user(userId) }),
			]);
			showToast({
				message: t("Email verification status was updated by an admin."),
				title: t("Account verified"),
				tone: "success",
			});
		},
		onError: (error) =>
			showToast({
				message: getErrorMessage(error),
				title: t("Verification failed"),
				tone: "error",
			}),
	});

	return (
		<Button
			aria-busy={verify.isPending}
			disabled={!canManage || verify.isPending}
			onClick={() => verify.mutate()}
			size="sm"
			type="button"
			variant="outline"
		>
			{verify.isPending ? (
				<Loader2 className="size-4 animate-spin" />
			) : (
				<ShieldCheck className="size-4" />
			)}
			<span>{t(verify.isPending ? "Verifying email" : "Verify email")}</span>
		</Button>
	);
}
