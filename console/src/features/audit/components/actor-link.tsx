import { Link } from "@tanstack/react-router";

export function ActorLink({ userId }: { userId: string | null }) {
	if (!userId) {
		return <span className="text-muted-foreground">system</span>;
	}

	return (
		<Link
			className="font-medium text-primary hover:underline"
			params={{ userId }}
			to="/users/$userId"
		>
			{userId}
		</Link>
	);
}
