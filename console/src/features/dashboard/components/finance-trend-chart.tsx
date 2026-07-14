import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Bar, BarChart, CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Button } from "@/components/ui/button";
import { operationsApi } from "@/entities/operations/api";
import { formatAmount } from "../utils/dashboard-formatters";

const periods = [7, 30, 90] as const;
export function FinanceTrendChart() {
	const [days, setDays] = useState<(typeof periods)[number]>(30);
	const trend = useQuery({ queryKey: ["finance-trend", days], queryFn: () => operationsApi.getFinanceTrend(days) });
	return <section className="ops-card overflow-hidden"><div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 px-4 py-3"><div><div className="text-sm font-semibold">Treasury cash flow</div><div className="mt-1 text-xs text-muted-foreground">Approved deposits and withdrawals, grouped by Myanmar business day.</div></div><div className="flex gap-1">{periods.map((period) => <Button key={period} onClick={() => setDays(period)} size="sm" variant={days === period ? "default" : "outline"}>{period}D</Button>)}</div></div>{trend.isPending ? <div className="h-72 animate-pulse bg-white/5" /> : trend.isError ? <div className="p-6 text-sm text-destructive">Financial trend could not be loaded.</div> : <div className="grid gap-4 p-4 xl:grid-cols-2"><div className="h-64"><div className="mb-2 text-xs text-muted-foreground">Deposits vs withdrawals</div><ResponsiveContainer width="100%" height="92%"><BarChart data={trend.data}><CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,.1)" /><XAxis dataKey="date" tick={{ fontSize: 10 }} /><YAxis tickFormatter={formatAmount} width={72} /><Tooltip formatter={(value) => formatAmount(Number(value))} /><Legend /><Bar dataKey="deposits" fill="#38bdf8" radius={[3,3,0,0]} /><Bar dataKey="withdrawals" fill="#fb7185" radius={[3,3,0,0]} /></BarChart></ResponsiveContainer></div><div className="h-64"><div className="mb-2 text-xs text-muted-foreground">Net treasury cash movement</div><ResponsiveContainer width="100%" height="92%"><LineChart data={trend.data}><CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,.1)" /><XAxis dataKey="date" tick={{ fontSize: 10 }} /><YAxis tickFormatter={formatAmount} width={72} /><Tooltip formatter={(value) => formatAmount(Number(value))} /><Line type="monotone" dataKey="netCashFlow" stroke="#34d399" strokeWidth={2} dot={false} /></LineChart></ResponsiveContainer></div></div>}</section>;
}
