import { Copy } from "lucide-react";
import { useToast } from "@/components/toast-context";
import { Button } from "@/components/ui/button";
import { useAdminI18n } from "@/app/admin-i18n";

export function CopyUserIdButton({ userId }: { userId: string }) {
	const { t } = useAdminI18n();
	const { showToast } = useToast();

	const copyUserId = async () => {
		try {
			await navigator.clipboard.writeText(userId);
			showToast({ title: t("User ID copied"), tone: "success" });
		} catch {
			showToast({
				message: t("Clipboard access is unavailable in this browser."),
				title: t("Could not copy user ID"),
				tone: "error",
			});
		}
	};

	return (
		<Button
			aria-label={t("Copy user ID")}
			onClick={() => void copyUserId()}
			size="icon"
			title={t("Copy user ID")}
			type="button"
			variant="ghost"
		>
			<Copy className="size-3.5" />
		</Button>
	);
}
