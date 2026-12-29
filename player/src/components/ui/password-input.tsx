import { Eye, EyeOff } from "lucide-react";
import type { ComponentPropsWithoutRef } from "react";
import { useState } from "react";
import { cn } from "@/lib/utils";

type PasswordInputProps = Omit<ComponentPropsWithoutRef<"input">, "type">;

export function PasswordInput({ className, disabled, ...props }: PasswordInputProps) {
	const [isVisible, setVisible] = useState(false);
	const Icon = isVisible ? EyeOff : Eye;

	return (
		<div className="relative">
			<input
				{...props}
				className={cn(className, "pr-12")}
				disabled={disabled}
				type={isVisible ? "text" : "password"}
			/>
			<button
				aria-label={isVisible ? "Hide password" : "Show password"}
				className="absolute top-1/2 right-1.5 inline-flex size-9 -translate-y-1/2 items-center justify-center rounded-md text-muted-foreground transition hover:bg-white/10 hover:text-foreground focus:outline-none focus:ring-2 focus:ring-ring/40 disabled:pointer-events-none disabled:opacity-50"
				disabled={disabled}
				onClick={() => setVisible((current) => !current)}
				type="button"
			>
				<Icon aria-hidden="true" className="size-4" />
			</button>
		</div>
	);
}
