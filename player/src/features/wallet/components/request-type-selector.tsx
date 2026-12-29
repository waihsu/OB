import { useTranslation } from "react-i18next";
import { ArrowDownToLine, ArrowUpFromLine, Check } from "lucide-react";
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
		<fieldset className="space-y-2">
			<legend className="text-sm font-medium">{t("wallet.form.type")}</legend>
			<div className="grid w-full grid-cols-2 gap-3">
				{(["deposit", "withdrawal"] as WalletRequestType[]).map(
					(requestType) => (
						<button
							aria-pressed={type === requestType}
							className={[
								"wallet-request-type-option h-12 rounded-xl border px-3 text-left text-sm font-semibold capitalize transition",
								type === requestType
									? "wallet-request-type-option-active"
									: "wallet-request-type-option-idle",
							].join(" ")}
							disabled={disabled}
							key={requestType}
							onClick={() => onChange(requestType)}
							type="button"
						>
							{requestType === "deposit" ? (
								<ArrowDownToLine aria-hidden="true" className="size-4 shrink-0" />
							) : (
								<ArrowUpFromLine aria-hidden="true" className="size-4 shrink-0" />
							)}
							<span className="min-w-0 flex-1">{t(`wallet.request.${requestType}`)}</span>
							{type === requestType ? <Check aria-hidden="true" className="size-4 shrink-0" /> : null}
						</button>
					),
				)}
			</div>
		</fieldset>
	);
}
