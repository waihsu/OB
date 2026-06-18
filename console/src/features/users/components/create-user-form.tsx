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

export function CreateUserForm({ canManage }: { canManage: boolean }) {
	const queryClient = useQueryClient();
	const { showToast } = useToast();
	const [name, setName] = useState("");
	const [email, setEmail] = useState("");
	const [password, setPassword] = useState("");
	const createUser = useMutation({
		mutationFn: operationsApi.createUser,
		onSuccess: async () => {
			setName("");
			setEmail("");
			setPassword("");
			await queryClient.invalidateQueries({ queryKey: queryKeys.users() });
			showToast({
				message: email,
				title: "User created",
				tone: "success",
			});
		},
		onError: (error) => {
			showToast({
				message: getErrorMessage(error),
				title: "User creation failed",
				tone: "error",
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
		});
	};

	return (
		<form className="ops-card" onSubmit={submit}>
			<div className="border-b border-white/10 px-4 py-3">
				<div className="ops-eyebrow">Account desk</div>
				<h2 className="text-sm font-semibold">Create user</h2>
				<p className="mt-1 text-xs text-muted-foreground">
					Create player login accounts. Console roles are managed in the user
					table.
				</p>
			</div>
			<div className="grid gap-3 p-4 md:grid-cols-3">
				<label className="space-y-2">
					<span className="text-sm font-medium">Name</span>
					<input
						className="ops-input"
						disabled={!canManage || createUser.isPending}
						onChange={(event) => setName(event.target.value)}
						required
						value={name}
					/>
				</label>
				<label className="space-y-2">
					<span className="text-sm font-medium">Email</span>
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
					<span className="text-sm font-medium">Password</span>
					<PasswordInput
						autoComplete="new-password"
						className="ops-input"
						disabled={!canManage || createUser.isPending}
						minLength={8}
						placeholder="At least 8 characters"
						onChange={(event) => setPassword(event.target.value)}
						required
						value={password}
					/>
				</label>
			</div>

			<div className="flex items-center justify-between gap-3 border-t border-white/10 px-4 py-3">
				<div className="text-sm text-muted-foreground">
					{canManage ? "Admin access enabled" : "Admin role required"}
				</div>
				<Button disabled={!canManage || createUser.isPending} type="submit">
					{createUser.isPending ? (
						<Loader2 className="size-4 animate-spin" />
					) : (
						<Plus className="size-4" />
					)}
					<span>Create</span>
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
