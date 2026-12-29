import { formatMetadata } from "../utils/audit-formatters";
import { metadataRecord } from "../utils/audit-metadata";

export function MetadataPreview({ metadata }: { metadata: unknown }) {
	const record = metadataRecord(metadata);
	const entries = Object.entries(record).slice(0, 4);
	const full = formatMetadata(metadata);

	if (entries.length === 0) {
		return <span className="text-xs text-muted-foreground">-</span>;
	}

	return (
		<div className="space-y-2">
			<div className="flex flex-wrap gap-1.5">
				{entries.map(([key, value]) => (
					<span
						className="inline-flex max-w-48 items-center gap-1 rounded-sm border border-white/10 bg-white/5 px-2 py-1 text-xs text-muted-foreground"
						key={key}
					>
						<span className="text-muted-foreground">{key}</span>
						<span className="truncate">{String(value)}</span>
					</span>
				))}
			</div>
			<details className="group">
				<summary className="cursor-pointer text-xs font-medium text-primary hover:underline">
					Raw metadata
				</summary>
				<div className="mt-2 max-w-96 break-all rounded-sm border border-white/10 bg-black/20 p-2 font-mono text-[10px] text-muted-foreground">
					{full}
				</div>
			</details>
		</div>
	);
}
