import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { operationsApi } from "@/entities/operations/api";
import type { TreasuryEntryInput } from "@/entities/operations/types";
import { downloadCsv } from "@/shared/export/csv";
import { fetchAllPages } from "@/shared/export/fetch-all-pages";
import { formatAmount } from "../utils/report-formatters";

type ManualEntryType = TreasuryEntryInput["type"];

const entryGuidance: Record<ManualEntryType, string> = {
	adjustment: "Use only for a verified correction. Enter a positive or negative difference.",
	expense: "Records money that left this account for an operating expense.",
	owner_capital: "Use for the verified opening balance, or money the owner adds to the business.",
};

export function TreasuryManager() {
	const client = useQueryClient();
	const [accountId, setAccountId] = useState("");
	const [statement, setStatement] = useState("");
	const [reconciliationNote, setReconciliationNote] = useState("");
	const [entryAccountId, setEntryAccountId] = useState("");
	const [entryAmount, setEntryAmount] = useState("");
	const [entryNote, setEntryNote] = useState("");
	const [entryType, setEntryType] = useState<ManualEntryType>("owner_capital");
	const [historyAccountId, setHistoryAccountId] = useState("");

	const accounts = useQuery({
		queryKey: ["treasury", "accounts"],
		queryFn: operationsApi.listTreasuryAccounts,
	});
	const refreshTreasury = () => client.invalidateQueries({ queryKey: ["treasury"] });
	const reconcile = useMutation({
		mutationFn: operationsApi.reconcileTreasury,
		onSuccess: () => {
			setStatement("");
			setReconciliationNote("");
			void refreshTreasury();
		},
	});
	const entries = useQuery({
		queryKey: ["treasury", "entries", historyAccountId],
		queryFn: () => operationsApi.listTreasuryEntries({ accountId: historyAccountId || undefined, limit: 20 }),
	});
	const reconciliations = useQuery({
		queryKey: ["treasury", "reconciliations", historyAccountId],
		queryFn: () => operationsApi.listTreasuryReconciliations({ accountId: historyAccountId || undefined, limit: 20 }),
	});
	const postEntry = useMutation({
		mutationFn: operationsApi.postTreasuryEntry,
		onSuccess: () => {
			setEntryAmount("");
			setEntryNote("");
			void refreshTreasury();
		},
	});

	const selectedAccount = (accounts.data ?? []).find((account) => account.id === accountId);
	const difference = selectedAccount && statement !== "" ? Number(statement) - selectedAccount.balance : null;
	const accountLabel = (id: string) => (accounts.data ?? []).find((account) => account.id === id)?.label ?? id;
	const normalizeEntryAmount = (rawAmount: number) => {
		if (entryType === "owner_capital") return Math.abs(rawAmount);
		if (entryType === "expense") return -Math.abs(rawAmount);
		return rawAmount;
	};

	return (
		<section className="ops-card">
			<div className="border-b border-white/10 px-4 py-3">
				<div className="ops-eyebrow">Treasury control</div>
				<h2 className="ops-title-sm mt-1">Cash, opening balance, and reconciliation</h2>
				<p className="mt-1 text-xs text-muted-foreground">
					Approved player deposits and withdrawals are recorded automatically. Manual entries are only for owner money, expenses, or a verified correction.
				</p>
			</div>

			<div className="grid gap-3 p-4 sm:grid-cols-2 xl:grid-cols-4">
				{(accounts.data ?? []).map((account) => (
					<div className="rounded-sm border border-white/10 p-3" key={account.id}>
						<div className="text-xs text-muted-foreground">{account.label} · {account.type}</div>
						<div className="ops-value mt-1">{formatAmount(account.balance)}</div>
					</div>
				))}
			</div>

			<form
				className="border-t border-white/10"
				onSubmit={(event) => {
					event.preventDefault();
					postEntry.mutate({
						accountId: entryAccountId,
						amount: normalizeEntryAmount(Number(entryAmount)),
						note: entryNote || undefined,
						type: entryType,
					});
				}}
			>
				<div className="px-4 pt-4">
					<div className="text-sm font-semibold">Record opening money or a manual treasury entry</div>
					<p className="mt-1 text-xs text-muted-foreground">{entryGuidance[entryType]}</p>
				</div>
				<div className="grid gap-2 p-4 sm:grid-cols-2 xl:grid-cols-4">
					<select className="ops-input" onChange={(event) => setEntryAccountId(event.target.value)} required value={entryAccountId}>
						<option value="">Select account</option>
						{(accounts.data ?? []).map((account) => <option key={account.id} value={account.id}>{account.label}</option>)}
					</select>
					<select className="ops-input" onChange={(event) => setEntryType(event.target.value as ManualEntryType)} value={entryType}>
						<option value="owner_capital">Opening balance / owner capital (+)</option>
						<option value="expense">Expense (−)</option>
						<option value="adjustment">Verified adjustment (+ / −)</option>
					</select>
					<input className="ops-input" min={entryType === "adjustment" ? undefined : 1} onChange={(event) => setEntryAmount(event.target.value)} placeholder={entryType === "adjustment" ? "Amount, e.g. -5000" : "Amount"} required type="number" value={entryAmount} />
					<Button disabled={postEntry.isPending} type="submit">{postEntry.isPending ? "Saving…" : "Record entry"}</Button>
					<input className="ops-input sm:col-span-2 xl:col-span-4" onChange={(event) => setEntryNote(event.target.value)} placeholder="Reason / statement reference" required value={entryNote} />
					{postEntry.isSuccess ? <div className="sm:col-span-2 xl:col-span-4 rounded-sm border border-emerald-300/30 bg-emerald-300/10 px-3 py-2 text-sm text-emerald-100">Entry saved. New {postEntry.data.account.label} balance: {formatAmount(postEntry.data.account.balance)}</div> : null}
					{postEntry.isError ? <div className="sm:col-span-2 xl:col-span-4 text-sm text-destructive">Could not save the entry. Check the amount and account, then retry.</div> : null}
				</div>
			</form>

			<form
				className="border-t border-white/10"
				onSubmit={(event) => {
					event.preventDefault();
					reconcile.mutate({ accountId, statementBalance: Number(statement), note: reconciliationNote || undefined });
				}}
			>
				<div className="px-4 pt-4">
					<div className="text-sm font-semibold">Reconcile with the actual statement</div>
					<p className="mt-1 text-xs text-muted-foreground">This records a check only. It never changes the system balance automatically.</p>
				</div>
				<div className="grid gap-2 p-4 sm:grid-cols-2 xl:grid-cols-4">
					<select className="ops-input" onChange={(event) => setAccountId(event.target.value)} required value={accountId}>
						<option value="">Select account</option>
						{(accounts.data ?? []).map((account) => <option key={account.id} value={account.id}>{account.label}</option>)}
					</select>
					<input className="ops-input" min="0" onChange={(event) => setStatement(event.target.value)} placeholder="Actual statement balance" required type="number" value={statement} />
					<div className={`rounded-sm border px-3 py-2 text-sm ${difference === null || difference === 0 ? "border-white/10" : "border-amber-300/40 text-amber-200"}`}>Difference: {difference === null ? "—" : formatAmount(difference)}</div>
					<Button disabled={reconcile.isPending} type="submit">{reconcile.isPending ? "Saving…" : "Save reconciliation"}</Button>
					<input className="ops-input sm:col-span-2 xl:col-span-4" onChange={(event) => setReconciliationNote(event.target.value)} placeholder="Statement date / reference / note" value={reconciliationNote} />
					{reconcile.isSuccess ? <div className="sm:col-span-2 xl:col-span-4 rounded-sm border border-emerald-300/30 bg-emerald-300/10 px-3 py-2 text-sm text-emerald-100">Saved. System {formatAmount(reconcile.data.systemBalance)} · Statement {formatAmount(reconcile.data.statementBalance)} · Difference {formatAmount(reconcile.data.discrepancy)}</div> : null}
					{reconcile.isError ? <div className="sm:col-span-2 xl:col-span-4 text-sm text-destructive">Could not save reconciliation. Please retry.</div> : null}
				</div>
			</form>

			<section className="border-t border-white/10">
				<div className="flex flex-col gap-3 px-4 py-4 lg:flex-row lg:items-end lg:justify-between">
					<div>
						<div className="text-sm font-semibold">Treasury history</div>
						<p className="mt-1 text-xs text-muted-foreground">Review the latest records here; CSV export includes every matching record, not only this page.</p>
					</div>
					<div className="flex flex-wrap gap-2">
						<select className="ops-input h-9 min-w-44" onChange={(event) => setHistoryAccountId(event.target.value)} value={historyAccountId}>
							<option value="">All accounts</option>
							{(accounts.data ?? []).map((account) => <option key={account.id} value={account.id}>{account.label}</option>)}
						</select>
						<Button onClick={() => void fetchAllPages((offset) => operationsApi.listTreasuryEntries({ accountId: historyAccountId || undefined, limit: 100, offset })).then((rows) => downloadCsv("treasury-entries.csv", ["Recorded at", "Account", "Type", "Amount", "Balance after", "Reference type", "Reference ID", "Note"], rows.map((row) => [row.createdAt, accountLabel(row.accountId), row.type, row.amount, row.balanceAfter, row.referenceType, row.referenceId, row.note])))} size="sm" type="button" variant="outline"><Download className="size-4" /> Entries CSV</Button>
						<Button onClick={() => void fetchAllPages((offset) => operationsApi.listTreasuryReconciliations({ accountId: historyAccountId || undefined, limit: 100, offset })).then((rows) => downloadCsv("treasury-reconciliations.csv", ["Recorded at", "Account", "System balance", "Statement balance", "Difference", "Note", "Recorded by"], rows.map((row) => [row.recordedAt, accountLabel(row.accountId), row.systemBalance, row.statementBalance, row.discrepancy, row.note, row.recordedByUserId])))} size="sm" type="button" variant="outline"><Download className="size-4" /> Reconciliation CSV</Button>
					</div>
				</div>
				<div className="grid gap-4 border-t border-white/10 p-4 xl:grid-cols-2">
					<div className="overflow-x-auto rounded-sm border border-white/10">
						<div className="border-b border-white/10 px-3 py-2 text-sm font-semibold">Cash movement history</div>
						<table className="w-full min-w-[640px] text-left text-xs"><thead className="bg-white/5 text-muted-foreground"><tr><th className="px-3 py-2">Time</th><th className="px-3 py-2">Account</th><th className="px-3 py-2">Type</th><th className="px-3 py-2 text-right">Amount</th><th className="px-3 py-2 text-right">Balance after</th></tr></thead><tbody>{entries.isPending ? <tr><td className="px-3 py-4 text-muted-foreground" colSpan={5}>Loading entries…</td></tr> : entries.data?.length ? entries.data.map((row) => <tr className="border-t border-white/10" key={row.id}><td className="px-3 py-2">{new Date(row.createdAt).toLocaleString()}</td><td className="px-3 py-2">{accountLabel(row.accountId)}</td><td className="px-3 py-2">{row.type}</td><td className={`px-3 py-2 text-right ${row.amount < 0 ? "text-rose-200" : "text-emerald-200"}`}>{formatAmount(row.amount)}</td><td className="px-3 py-2 text-right">{formatAmount(row.balanceAfter)}</td></tr>) : <tr><td className="px-3 py-4 text-muted-foreground" colSpan={5}>No treasury entries yet.</td></tr>}</tbody></table>
					</div>
					<div className="overflow-x-auto rounded-sm border border-white/10">
						<div className="border-b border-white/10 px-3 py-2 text-sm font-semibold">Reconciliation history</div>
						<table className="w-full min-w-[640px] text-left text-xs"><thead className="bg-white/5 text-muted-foreground"><tr><th className="px-3 py-2">Time</th><th className="px-3 py-2">Account</th><th className="px-3 py-2 text-right">System</th><th className="px-3 py-2 text-right">Statement</th><th className="px-3 py-2 text-right">Difference</th></tr></thead><tbody>{reconciliations.isPending ? <tr><td className="px-3 py-4 text-muted-foreground" colSpan={5}>Loading reconciliations…</td></tr> : reconciliations.data?.length ? reconciliations.data.map((row) => <tr className="border-t border-white/10" key={row.id}><td className="px-3 py-2">{new Date(row.recordedAt).toLocaleString()}</td><td className="px-3 py-2">{accountLabel(row.accountId)}</td><td className="px-3 py-2 text-right">{formatAmount(row.systemBalance)}</td><td className="px-3 py-2 text-right">{formatAmount(row.statementBalance)}</td><td className={`px-3 py-2 text-right ${row.discrepancy === 0 ? "text-emerald-200" : "text-amber-200"}`}>{formatAmount(row.discrepancy)}</td></tr>) : <tr><td className="px-3 py-4 text-muted-foreground" colSpan={5}>No reconciliations saved yet.</td></tr>}</tbody></table>
					</div>
				</div>
			</section>
		</section>
	);
}
