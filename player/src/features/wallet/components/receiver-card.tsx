import { Check, Copy } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import type { PaymentAccount } from "@/entities/operations/types";
import { paymentAccountLabel } from "../utils/wallet-formatters";

export function ReceiverCard({
	receiver,
	receiverReady,
}: {
	receiver: PaymentAccount | undefined;
	receiverReady: boolean;
}) {
	const { t } = useTranslation();
	const [copied, setCopied] = useState(false);

	const copyReceiverPhone = async () => {
		if (!receiver?.phone || !navigator.clipboard) return;
		try {
			await navigator.clipboard.writeText(receiver.phone);
			setCopied(true);
			window.setTimeout(() => setCopied(false), 1_500);
		} catch {
			// Clipboard access can be blocked by the browser; keep the number visible for manual copy.
		}
	};

	return (
		<div
			className={`rounded-lg border p-4 ${
				receiverReady
					? "border-emerald-300/24 bg-emerald-300/8"
					: "border-amber-300/28 bg-amber-300/10"
			}`}
		>
			<div className="text-sm font-semibold">{t("wallet.form.paymentAccount")}</div>
			{receiverReady && receiver ? (
				<div className="mt-3 space-y-3">
					<div>
						<div className="text-xs uppercase text-muted-foreground">
							{t("wallet.form.recipientName")}
						</div>
						<div className="mt-1 font-semibold">
							{paymentAccountLabel(receiver)}
						</div>
					</div>
					<div className="grid grid-cols-2 gap-2">
						<div>
							<div className="text-xs uppercase text-muted-foreground">
								{t("wallet.form.paymentAccount")}
							</div>
							<div className="mt-1 truncate font-semibold">
								{receiver.accountName}
							</div>
						</div>
						<div>
							<div className="text-xs uppercase text-muted-foreground">
								{t("wallet.form.recipientPhone")}
							</div>
							<div className="mt-1 flex items-center gap-2"><span className="numeric font-semibold">{receiver.phone}</span><button className="inline-flex size-6 items-center justify-center rounded-md text-emerald-200 hover:bg-white/10" onClick={() => void copyReceiverPhone()} title={t("wallet.actions.copy")} type="button">{copied ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}</button></div>
						</div>
					</div>
					<div className="rounded-lg bg-slate-950/28 px-3 py-2 text-xs text-muted-foreground">
						{receiver.instructions || t("wallet.form.description")}
					</div>
				</div>
			) : (
				<div className="mt-3 text-sm text-muted-foreground">
					{t("wallet.toast.paymentAccountUnavailable")}
				</div>
			)}
		</div>
	);
}
