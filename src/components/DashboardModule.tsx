import { useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ArrowRight, FileText, Printer } from 'lucide-react';
import { useAccounting } from '../context/AccountingContext';
import { FeeBill, FeeReceipt, ModuleId } from '../types/accounting';
import { formatDisplayDate, formatINR } from '../utils/format';
import { PrintableInvoiceModal, PrintableReceiptModal } from './PrintableDocuments';

interface DashboardModuleProps {
  onNavigate: (module: ModuleId, prefill?: { studentId?: string; invoiceNumber?: string }) => void;
}

interface CustomTooltipProps {
  active?: boolean;
  payload?: { value?: number; payload?: { sharePct?: string } }[];
  label?: string;
}

function FinancialChartTooltip({ active, payload, label }: CustomTooltipProps) {
  if (!active || !payload || payload.length === 0) return null;
  const val = Number(payload[0]?.value ?? 0);
  const share = payload[0]?.payload?.sharePct;
  return (
    <div className="bg-white border border-slate-200 rounded-md px-3 py-2 shadow-sm text-xs">
      <p className="font-semibold text-slate-900">{label}</p>
      <p className="font-mono font-bold text-[#0F2647] mt-0.5 tabular-nums">{formatINR(val)}</p>
      {share && <p className="text-[11px] text-slate-500 mt-0.5 tabular-nums">{share}</p>}
    </div>
  );
}

export function DashboardModule({ onNavigate }: DashboardModuleProps) {
  const { state, derived } = useAccounting();
  const [inspectBill, setInspectBill] = useState<FeeBill | null>(null);
  const [inspectReceipt, setInspectReceipt] = useState<FeeReceipt | null>(null);

  const totalIncome = derived.totalBilled + derived.otherIncome;
  const operatingMarginPct = totalIncome > 0 ? (derived.operatingSurplus / totalIncome) * 100 : 0;
  const outstandingPct =
    derived.totalBilled > 0 ? (derived.totalOutstanding / derived.totalBilled) * 100 : 0;

  const expenseChartData = derived.expenseByCategory.map((item) => {
    const pct =
      derived.totalExpenses > 0 ? ((item.amount / derived.totalExpenses) * 100).toFixed(1) : '0.0';
    return {
      name:
        item.category === 'Marketing and Administration'
          ? 'Marketing & Admin'
          : item.category === 'Rent and Utilities'
          ? 'Rent & Utilities'
          : item.category,
      amount: item.amount,
      sharePct: `${pct}% of total expenses`,
    };
  });

  const monthlyOverviewData = [
    {
      metric: 'Fees Billed',
      amount: derived.totalBilled,
      fill: '#1B3A6B',
      sharePct: 'Accrual service sales',
    },
    {
      metric: 'Fees Received',
      amount: derived.totalReceived,
      fill: '#15803D',
      sharePct: `${derived.collectionPercentage.toFixed(2)}% collected`,
    },
    {
      metric: 'Outstanding',
      amount: derived.totalOutstanding,
      fill: '#B45309',
      sharePct: `${outstandingPct.toFixed(2)}% receivable`,
    },
    {
      metric: 'Expenses',
      amount: derived.totalExpenses,
      fill: '#475569',
      sharePct: '5 expense ledgers',
    },
    {
      metric: 'Surplus',
      amount: Math.max(0, derived.operatingSurplus),
      fill: '#0F2647',
      sharePct: `${operatingMarginPct.toFixed(1)}% operating margin`,
    },
  ];

  const pendingStudents = derived.studentOutstanding
    .filter((s) => !s.isBatchSummary && s.outstanding > 0)
    .sort((a, b) => b.outstanding - a.outstanding);

  const highestExpense = [...derived.expenseByCategory].sort((a, b) => b.amount - a.amount)[0];
  const recentTransactions = derived.transactions.filter((t) => !t.isBatchSummary).slice(0, 6);

  const openVoucherForRef = (type: string, refNo: string) => {
    if (type === 'Fee Bill (Sales)') {
      const found = state.feeBills.find((b) => b.invoiceNumber === refNo);
      if (found) setInspectBill(found);
    } else if (type === 'Fee Receipt') {
      const rcpNo = refNo.split(' ')[0];
      const found = state.feeReceipts.find((r) => r.receiptNumber === rcpNo);
      if (found) setInspectReceipt(found);
    }
  };

  return (
    <div className="space-y-6">
      {/* KPI Strip — 5 Primary Financial Indicators */}
      <section aria-label="Key Financial Indicators">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          <div className="bg-white border border-slate-200 rounded-lg p-5 flex flex-col justify-between">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-medium text-slate-500">Total Course Fees Billed</p>
            </div>
            <p className="mt-2.5 text-[22px] xl:text-2xl font-bold text-[#0F2647] font-mono tabular-nums tracking-tight">
              {formatINR(derived.totalBilled)}
            </p>
            <p className="mt-2.5 text-[11px] text-slate-500">
              Service Sales Vouchers · Accrual
            </p>
          </div>

          <div className="bg-white border border-slate-200 rounded-lg p-5 flex flex-col justify-between">
            <p className="text-xs font-medium text-slate-500">Total Fees Received</p>
            <p className="mt-2.5 text-[22px] xl:text-2xl font-bold text-emerald-700 font-mono tabular-nums tracking-tight">
              {formatINR(derived.totalReceived)}
            </p>
            <p className="mt-2.5 text-[11px] font-medium text-emerald-700 tabular-nums">
              {derived.collectionPercentage.toFixed(2)}% collection ratio
            </p>
          </div>

          <div className="bg-white border border-slate-200 rounded-lg p-5 flex flex-col justify-between">
            <p className="text-xs font-medium text-slate-500">Outstanding Fees</p>
            <p className="mt-2.5 text-[22px] xl:text-2xl font-bold text-amber-700 font-mono tabular-nums tracking-tight">
              {formatINR(derived.totalOutstanding)}
            </p>
            <p className="mt-2.5 text-[11px] text-slate-500 tabular-nums">
              {outstandingPct.toFixed(1)}% pending · {pendingStudents.length} named accounts
            </p>
          </div>

          <div className="bg-white border border-slate-200 rounded-lg p-5 flex flex-col justify-between">
            <p className="text-xs font-medium text-slate-500">Total Expenses</p>
            <p className="mt-2.5 text-[22px] xl:text-2xl font-bold text-slate-900 font-mono tabular-nums tracking-tight">
              {formatINR(derived.totalExpenses)}
            </p>
            <p className="mt-2.5 text-[11px] text-slate-500">
              Across 5 operating cost centres
            </p>
          </div>

          <div className="bg-white border border-slate-200 rounded-lg p-5 flex flex-col justify-between">
            <p className="text-xs font-medium text-slate-500">Operating Surplus</p>
            <p
              className={`mt-2.5 text-[22px] xl:text-2xl font-bold font-mono tabular-nums tracking-tight ${
                derived.operatingSurplus >= 0 ? 'text-[#1B3A6B]' : 'text-red-700'
              }`}
            >
              {formatINR(derived.operatingSurplus)}
            </p>
            <p className="mt-2.5 text-[11px] text-slate-500 tabular-nums">
              {operatingMarginPct.toFixed(1)}% margin · incl. {formatINR(derived.otherIncome)} other income
            </p>
          </div>
        </div>
      </section>

      {/* Fee Collection Progress & Liquidity Breakdown Strip */}
      <section className="bg-white border border-slate-200 rounded-lg p-5 sm:p-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <h2 className="text-sm font-semibold text-[#0F2647]">
              Fee Collection Performance & Cash/Bank Liquidity
            </h2>
            <p className="text-xs text-slate-500 tabular-nums">
              Collection Rate = ({formatINR(derived.totalReceived)} ÷ {formatINR(derived.totalBilled)}) × 100 ={' '}
              <span className="font-mono font-semibold text-slate-900">
                {derived.collectionPercentage.toFixed(2)}%
              </span>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs">
            <div>
              <span className="text-slate-500">HDFC Bank Current A/c: </span>
              <span className="font-mono font-semibold text-slate-900 tabular-nums">
                {formatINR(derived.closingBank)}
              </span>
            </div>
            <span className="hidden sm:inline text-slate-300" aria-hidden="true">|</span>
            <div>
              <span className="text-slate-500">Cash-in-Hand: </span>
              <span className="font-mono font-semibold text-slate-900 tabular-nums">
                {formatINR(derived.closingCash)}
              </span>
            </div>
            <span className="hidden sm:inline text-slate-300" aria-hidden="true">|</span>
            <div>
              <span className="text-slate-500">Total Liquidity: </span>
              <span className="font-mono font-bold text-[#1B3A6B] tabular-nums">
                {formatINR(derived.closingCashAndBank)}
              </span>
            </div>
          </div>
        </div>

        <div className="mt-4 w-full h-2.5 bg-slate-100 rounded-sm overflow-hidden">
          <div
            className="h-full bg-[#1B3A6B] transition-all duration-300"
            style={{ width: `${Math.min(100, Math.max(0, derived.collectionPercentage))}%` }}
          />
        </div>
      </section>

      {/* Primary Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="bg-white border border-slate-200 rounded-lg p-6">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h2 className="text-base font-semibold text-[#0F2647]">
                Expense Breakdown by Ledger Head
              </h2>
              <p className="text-xs text-slate-500 tabular-nums">
                Payment Vouchers · Total {formatINR(derived.totalExpenses)}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('expenses')}
              className="text-xs font-semibold text-[#1B3A6B] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
            >
              Manage Expenses
            </button>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={expenseChartData}
                layout="vertical"
                margin={{ top: 4, right: 24, left: 12, bottom: 4 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" horizontal={false} />
                <XAxis
                  type="number"
                  tickFormatter={(v) => `₹${(Number(v) / 1000).toFixed(0)}k`}
                  tick={{ fontSize: 11, fill: '#475569' }}
                />
                <YAxis
                  type="category"
                  dataKey="name"
                  width={125}
                  tick={{ fontSize: 11, fill: '#0F172A' }}
                />
                <Tooltip content={<FinancialChartTooltip />} />
                <Bar dataKey="amount" fill="#1B3A6B" radius={[0, 4, 4, 0]} barSize={22} />
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="mt-4 pt-3 border-t border-slate-100 grid grid-cols-2 sm:grid-cols-3 gap-x-4 gap-y-2 text-[11px]">
            {derived.expenseByCategory.map((e) => (
              <div key={e.category} className="flex items-center justify-between gap-2">
                <span className="text-slate-500 truncate">{e.category}</span>
                <span className="font-mono font-semibold text-slate-900 tabular-nums shrink-0">
                  {formatINR(e.amount)}
                </span>
              </div>
            ))}
          </div>
        </section>

        <section className="bg-white border border-slate-200 rounded-lg p-6">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h2 className="text-base font-semibold text-[#0F2647]">
                Monthly Financial Overview
              </h2>
              <p className="text-xs text-slate-500">
                Billing, collections, operating cost & accrual surplus (INR)
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('reports')}
              className="text-xs font-semibold text-[#1B3A6B] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
            >
              Open Reports
            </button>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={monthlyOverviewData}
                margin={{ top: 8, right: 16, left: 8, bottom: 4 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis dataKey="metric" tick={{ fontSize: 11, fill: '#0F172A' }} />
                <YAxis
                  tickFormatter={(v) => `₹${(Number(v) / 100000).toFixed(1)}L`}
                  tick={{ fontSize: 11, fill: '#475569' }}
                />
                <Tooltip content={<FinancialChartTooltip />} />
                <Bar dataKey="amount" radius={[4, 4, 0, 0]} barSize={38}>
                  {monthlyOverviewData.map((entry) => (
                    <Cell key={entry.metric} fill={entry.fill} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="mt-4 pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3 text-[11px] text-slate-500">
            <span>Accrual Income: <strong className="font-mono text-slate-800 tabular-nums">{formatINR(totalIncome)}</strong></span>
            <span>Expenses: <strong className="font-mono text-slate-800 tabular-nums">{formatINR(derived.totalExpenses)}</strong></span>
            <span>Surplus: <strong className="font-mono text-[#0F2647] tabular-nums">{formatINR(derived.operatingSurplus)}</strong></span>
          </div>
        </section>
      </div>

      {/* Outstanding Fee Alerts + Management Insights */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <section className="lg:col-span-2 bg-white border border-slate-200 rounded-lg p-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-semibold text-[#0F2647]">
                Outstanding Fee Alerts
              </h2>
              <p className="text-xs text-slate-500">
                Named student accounts requiring instalment follow-up
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('outstanding')}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#1B3A6B] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
            >
              View Full Register
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {pendingStudents.length === 0 ? (
            <div className="py-10 text-center text-xs text-slate-500 border border-dashed border-slate-200 rounded-md">
              All named student fee bills are settled in full.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 border-y border-slate-200 text-slate-600">
                    <th className="py-2.5 px-3 font-semibold">Student</th>
                    <th className="py-2.5 px-3 font-semibold">Programme</th>
                    <th className="py-2.5 px-3 font-semibold text-right">Billed</th>
                    <th className="py-2.5 px-3 font-semibold text-right">Balance Due</th>
                    <th className="py-2.5 px-3 font-semibold">Due Date</th>
                    <th className="py-2.5 px-3 font-semibold">Status</th>
                    <th className="py-2.5 px-3 text-right font-semibold">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {pendingStudents.map((row) => (
                    <tr key={row.studentLedger} className="hover:bg-slate-50/70">
                      <td className="py-3 px-3 font-medium text-slate-900">{row.studentName}</td>
                      <td className="py-3 px-3 text-slate-600">{row.programme}</td>
                      <td className="py-3 px-3 text-right font-mono text-slate-600 tabular-nums">
                        {formatINR(row.totalBilled)}
                      </td>
                      <td className="py-3 px-3 text-right font-mono font-bold text-[#0F2647] tabular-nums">
                        {formatINR(row.outstanding)}
                      </td>
                      <td className="py-3 px-3 text-slate-600 tabular-nums whitespace-nowrap">
                        {formatDisplayDate(row.nearestDueDate)}
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap">
                        <span
                          className={`font-semibold ${
                            row.status === 'Unpaid' ? 'text-red-700' : 'text-amber-700'
                          }`}
                        >
                          {row.status}
                        </span>
                      </td>
                      <td className="py-3 px-3 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() =>
                            onNavigate('fee-receipts', {
                              studentId: row.studentId,
                              invoiceNumber: row.invoiceNumbers[0],
                            })
                          }
                          className="text-xs font-semibold text-[#1B3A6B] hover:underline cursor-pointer"
                        >
                          Collect Fee
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section className="bg-white border border-slate-200 rounded-lg p-6 space-y-4">
          <div>
            <h2 className="text-base font-semibold text-[#0F2647]">Management Insights</h2>
            <p className="text-xs text-slate-500">
              Branch decision-support checks (TallyPrime Review)
            </p>
          </div>

          <ul className="space-y-3 text-xs text-slate-700 divide-y divide-slate-100">
            <li className="pt-1">
              <p className="font-semibold text-slate-900">Fee Collection Efficiency</p>
              <p className="mt-0.5 text-slate-600 tabular-nums">
                {derived.collectionPercentage.toFixed(1)}% of billed course fees collected ({formatINR(derived.totalReceived)} of {formatINR(derived.totalBilled)}).
              </p>
            </li>
            <li className="pt-3">
              <p className="font-semibold text-slate-900">Primary Expense Driver</p>
              <p className="mt-0.5 text-slate-600 tabular-nums">
                {highestExpense.category} accounts for {formatINR(highestExpense.amount)} (
                {derived.totalExpenses > 0
                  ? ((highestExpense.amount / derived.totalExpenses) * 100).toFixed(1)
                  : '0.0'}
                % of operating expenditure).
              </p>
            </li>
            <li className="pt-3">
              <p className="font-semibold text-slate-900">Accrual Surplus vs. Cash Flow</p>
              <p className="mt-0.5 text-slate-600 tabular-nums">
                Operating surplus stands at {formatINR(derived.operatingSurplus)}, while {formatINR(derived.totalOutstanding)} remains in Student Receivables pending collection.
              </p>
            </li>
            <li className="pt-3">
              <p className="font-semibold text-slate-900">Priority Receivable Follow-up</p>
              <p className="mt-0.5 text-slate-600">
                {pendingStudents[0]
                  ? `${pendingStudents[0].studentName} carries the highest individual balance (${formatINR(pendingStudents[0].outstanding)} due ${formatDisplayDate(pendingStudents[0].nearestDueDate)}).`
                  : 'No overdue individual student balances recorded.'}
              </p>
            </li>
          </ul>
        </section>
      </div>

      {/* Recent Voucher Activity */}
      <section className="bg-white border border-slate-200 rounded-lg p-6">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-base font-semibold text-[#0F2647]">Recent Voucher Activity</h2>
            <p className="text-xs text-slate-500">
              Latest Sales, Receipt, and Payment entries in the Day Book
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('transactions')}
            className="inline-flex items-center gap-1 text-xs font-semibold text-[#1B3A6B] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
          >
            Full Transaction Register
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 border-y border-slate-200 text-slate-600">
                <th className="py-2.5 px-3 font-semibold">Date</th>
                <th className="py-2.5 px-3 font-semibold">Party / Payee</th>
                <th className="py-2.5 px-3 font-semibold">Voucher Type</th>
                <th className="py-2.5 px-3 font-semibold">Reference</th>
                <th className="py-2.5 px-3 font-semibold">Mode</th>
                <th className="py-2.5 px-3 text-right font-semibold">Amount (INR)</th>
                <th className="py-2.5 px-3 text-right font-semibold">Voucher</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {recentTransactions.map((tx) => {
                const amount = tx.debit > 0 ? tx.debit : tx.credit;
                const canInspect = tx.type === 'Fee Bill (Sales)' || tx.type === 'Fee Receipt';
                return (
                  <tr key={tx.id} className="hover:bg-slate-50/70">
                    <td className="py-2.5 px-3 text-slate-600 tabular-nums whitespace-nowrap">
                      {formatDisplayDate(tx.date)}
                    </td>
                    <td className="py-2.5 px-3 font-medium text-slate-900">{tx.partyName}</td>
                    <td className="py-2.5 px-3 text-slate-600 whitespace-nowrap">{tx.type}</td>
                    <td className="py-2.5 px-3 font-mono text-slate-600 whitespace-nowrap">
                      {tx.referenceNumber}
                    </td>
                    <td className="py-2.5 px-3 text-slate-600 whitespace-nowrap">{tx.paymentMode}</td>
                    <td className="py-2.5 px-3 text-right font-mono font-semibold text-slate-900 tabular-nums whitespace-nowrap">
                      {formatINR(amount)}
                    </td>
                    <td className="py-2.5 px-3 text-right whitespace-nowrap">
                      {canInspect ? (
                        <button
                          type="button"
                          onClick={() => openVoucherForRef(tx.type, tx.referenceNumber)}
                          className="inline-flex items-center gap-1 text-xs font-medium text-[#1B3A6B] hover:underline cursor-pointer"
                        >
                          {tx.type === 'Fee Receipt' ? (
                            <Printer className="w-3.5 h-3.5" />
                          ) : (
                            <FileText className="w-3.5 h-3.5" />
                          )}
                          View
                        </button>
                      ) : (
                        <span className="text-slate-400">—</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {inspectBill && (
        <PrintableInvoiceModal
          bill={inspectBill}
          receivedAgainstBill={
            derived.billBalances.find((bb) => bb.bill.id === inspectBill.id)?.receivedAmount ?? 0
          }
          onClose={() => setInspectBill(null)}
        />
      )}

      {inspectReceipt && (
        <PrintableReceiptModal
          receipt={inspectReceipt}
          billAmount={
            derived.billBalances.find((bb) => bb.bill.invoiceNumber === inspectReceipt.againstInvoiceNumber)
              ?.bill.amount
          }
          totalReceivedForBill={
            derived.billBalances.find((bb) => bb.bill.invoiceNumber === inspectReceipt.againstInvoiceNumber)
              ?.receivedAmount
          }
          onClose={() => setInspectReceipt(null)}
        />
      )}
    </div>
  );
}
