import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Loader2, Plus } from "lucide-react";
import type { FormEvent } from "react";
import { useState } from "react";
import { useToast } from "@/components/toast-context";
import { Button } from "@/components/ui/button";
import { PasswordInput } from "@/components/ui/password-input";
import { operationsApi } from "@/entities/operations/api";
import { queryKeys } from "@/shared/api/query-keys";
import { getErrorMessage } from "../utils/user-formatters";
import { useAdminI18n } from "@/app/admin-i18n";

export function CreateUserForm({ canManage }: { canManage: boolean }) {
	const { t } = useAdminI18n();
	const queryClient = useQueryClient();
	const { showToast } = useToast();
	const [name, setName] = useState("");
	const [email, setEmail] = useState("");
	const [emailVerified, setEmailVerified] = useState(false);
	const [password, setPassword] = useState("");
	const createUser = useMutation({
		mutationFn: operationsApi.createUser,
		onSuccess: async () => {
			setName("");
			setEmail("");
			setEmailVerified(false);
			setPassword("");
			await queryClient.invalidateQueries({ queryKey: queryKeys.users() });
			showToast({
				message: emailVerified
					? t("Created with verified email.")
					: email,
				title: t("User created"),
				tone: "success",
			});
		},
	});

	const submit = (event: FormEvent<HTMLFormElement>) => {
		event.preventDefault();
		const trimmedName = name.trim();
		const trimmedEmail = email.trim();

		if (password.trim().length < 8) {
			showToast({
				message: "Use at least 8 characters.",
				title: "Password is too short",
				tone: "error",
			});
			return;
		}

		createUser.mutate({
			email: trimmedEmail,
			name: trimmedName,
			password,
			emailVerified,
		});
	};

	return (
		<form onSubmit={submit}>
			<div className="border-b border-white/10 px-4 py-3">
				<h2 className="text-sm font-semibold">{t("Create user")}</h2>
				<p className="mt-1 text-xs text-muted-foreground">
					{t("Create player login accounts. Console roles are managed in the user table.")}
				</p>
			</div>
			<div className="grid gap-3 p-4 md:grid-cols-2 xl:grid-cols-4">
				<label className="space-y-2">
					<span className="text-sm font-medium">{t("Name")}</span>
					<input
						className="ops-input"
						disabled={!canManage || createUser.isPending}
						onChange={(event) => setName(event.target.value)}
						required
						value={name}
					/>
				</label>
				<label className="space-y-2">
					<span className="text-sm font-medium">{t("Email")}</span>
					<input
						className="ops-input"
						disabled={!canManage || createUser.isPending}
						onChange={(event) => setEmail(event.target.value)}
						required
						type="email"
						value={email}
					/>
				</label>
				<label className="space-y-2">
					<span className="text-sm font-medium">{t("Password")}</span>
					<PasswordInput
						autoComplete="new-password"
						className="ops-input"
						disabled={!canManage || createUser.isPending}
						minLength={8}
						placeholder={t("At least 8 characters")}
						onChange={(event) => setPassword(event.target.value)}
						required
						value={password}
					/>
				</label>
				<label className="flex items-start gap-3 self-end rounded-sm border border-white/10 px-3 py-2.5 text-sm">
					<input
						aria-describedby="verified-email-help"
						checked={emailVerified}
						className="mt-0.5 size-4 accent-primary"
						disabled={!canManage || createUser.isPending}
						onChange={(event) => setEmailVerified(event.target.checked)}
						type="checkbox"
					/>
					<span className="min-w-0">
						<span className="block font-medium">{t("Mark email as verified")}</span>
						<span className="mt-0.5 block text-xs leading-5 text-muted-foreground" id="verified-email-help">
							{t("Use this only after confirming the email address with the player.")}
						</span>
					</span>
				</label>
			</div>

			<div className="flex items-center justify-between gap-3 border-t border-white/10 px-4 py-3">
				<div className="text-sm text-muted-foreground">
					{t(canManage ? "Admin access enabled" : "Admin role required")}
				</div>
				<Button disabled={!canManage || createUser.isPending} type="submit">
					{createUser.isPending ? (
						<Loader2 className="size-4 animate-spin" />
					) : (
						<Plus className="size-4" />
					)}
					<span>{t("Create")}</span>
				</Button>
			</div>

			{createUser.isError ? (
				<div className="border-t px-4 py-3 text-sm text-destructive">
					{getErrorMessage(createUser.error)}
				</div>
			) : null}
		</form>
	);
}
