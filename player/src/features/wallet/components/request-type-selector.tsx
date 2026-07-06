import { useTranslation } from "react-i18next";
import type { WalletRequestType } from "@/entities/operations/types";

export function RequestTypeSelector({
	disabled,
	onChange,
	type,
}: {
	disabled: boolean;
	onChange: (type: WalletRequestType) => void;
	type: WalletRequestType;
}) {
	const { t } = useTranslation();

	return (
		<div className="space-y-2">
			<span className="text-sm font-medium">{t("wallet.form.type")}</span>
			<div className="grid w-full grid-cols-2 gap-3">
				{(["deposit", "withdrawal"] as WalletRequestType[]).map(
					(requestType) => (
						<button
							className={[
								"h-11 rounded-lg border px-3 text-left text-sm font-semibold capitalize transition",
								type === requestType
									? "border-emerald-300 bg-emerald-400 text-slate-950"
									: "border-white/10 bg-white/7 text-muted-foreground hover:bg-white/10 hover:text-foreground",
							].join(" ")}
							disabled={disabled}
							key={requestType}
							onClick={() => onChange(requestType)}
							type="button"
						>
							{t(`wallet.request.${requestType}`)}
						</button>
					),
				)}
			</div>
		</div>
	);
}
