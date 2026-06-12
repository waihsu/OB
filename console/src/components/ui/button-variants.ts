import { cva } from "class-variance-authority";

export const buttonVariants = cva(
	"inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-sm text-sm font-semibold transition-all disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg:not([class*='size-'])]:size-4 shrink-0 [&_svg]:shrink-0 outline-none focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:ring-[3px] aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 aria-invalid:border-destructive",
	{
		defaultVariants: {
			size: "default",
			variant: "default",
		},
		variants: {
			size: {
				default: "h-8 px-3 py-1.5 has-[>svg]:px-2.5",
				icon: "size-8",
				lg: "h-9 rounded-sm px-5 has-[>svg]:px-4",
				sm: "h-7 rounded-sm gap-1 px-2.5 has-[>svg]:px-2",
			},
			variant: {
				default:
					"bg-primary text-primary-foreground shadow-[0_10px_28px_rgba(79,140,255,0.2)] hover:-translate-y-0.5 hover:bg-primary/92",
				destructive:
					"bg-destructive text-white shadow-xs hover:bg-destructive/90 focus-visible:ring-destructive/20 dark:focus-visible:ring-destructive/40 dark:bg-destructive/60",
				ghost:
					"hover:bg-accent hover:text-accent-foreground dark:hover:bg-accent/50",
				link: "text-primary underline-offset-4 hover:underline",
				outline:
					"border border-white/10 bg-white/7 shadow-xs hover:-translate-y-0.5 hover:bg-white/12 hover:text-foreground dark:bg-input/30 dark:border-input dark:hover:bg-input/50",
				secondary:
					"bg-secondary text-secondary-foreground shadow-[0_10px_28px_rgba(30,203,143,0.18)] hover:-translate-y-0.5 hover:bg-secondary/85",
			},
		},
	},
);
