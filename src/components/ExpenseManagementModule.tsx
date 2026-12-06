import React, { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Plus } from 'lucide-react';
import { useAccounting } from '../context/AccountingContext';
import { EXPENSE_CATEGORIES, PROGRAMMES } from '../data/seedData';
import { ExpenseCategory, PaymentMode, ProgrammeName } from '../types/accounting';
import { formatDisplayDate, formatINR } from '../utils/format';

function ExpenseTooltip({
  active,
  payload,
  label,
}: {
  active?: boolean;
  payload?: { value?: number }[];
  label?: string;
}) {
  if (!active || !payload || payload.length === 0) return null;
  return (
    <div className="bg-white border border-slate-200 rounded-md px-3 py-2 shadow-sm text-xs">
      <p className="font-semibold text-slate-900">{label}</p>
      <p className="font-mono font-bold text-[#0F2647] mt-0.5 tabular-nums">
        {formatINR(Number(payload[0]?.value ?? 0))}
      </p>
    </div>
  );
}

export function ExpenseManagementModule() {
  const { state, derived, addExpense } = useAccounting();

  const [payeeName, setPayeeName] = useState('');
  const [paymentDate, setPaymentDate] = useState('2026-12-06');
  const [category, setCategory] = useState<ExpenseCategory>('Training Materials');
  const [paymentMode, setPaymentMode] = useState<PaymentMode>('Bank Transfer');
  const [amount, setAmount] = useState('');
  const [costCentre, setCostCentre] = useState<ProgrammeName>('Makeup Programme');
  const [notes, setNotes] = useState('');

  const [filterCategory, setFilterCategory] = useState<string>('ALL');
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const handleClear = () => {
    setPayeeName('');
    setPaymentDate('2026-12-06');
    setCategory('Training Materials');
    setPaymentMode('Bank Transfer');
    setAmount('');
    setCostCentre('Makeup Programme');
    setNotes('');
    setError(null);
    setSuccessMsg(null);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);

    const result = addExpense({
      payeeName,
      paymentDate,
      category,
      paymentMode,
      amount: Number(amount),
      costCentre,
      notes,
    });

    if (!result.ok) {
      setError(result.error);
      return;
    }

    setSuccessMsg(
      `Expense payment to ${payeeName.trim()} (${formatINR(Number(amount))}) posted to ${category} under ${costCentre}.`
    );
    setPayeeName('');
    setAmount('');
    setNotes('');
  };

  const filteredExpenses = useMemo(() => {
    if (filterCategory === 'ALL') return state.expenses;
    return state.expenses.filter((e) => e.category === filterCategory);
  }, [state.expenses, filterCategory]);

  const chartData = derived.expenseByCategory.map((c) => ({
    name:
      c.category === 'Marketing and Administration'
        ? 'Marketing & Admin'
        : c.category === 'Rent and Utilities'
        ? 'Rent & Utilities'
        : c.category,
    amount: c.amount,
  }));

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Expense Payment Form (PDF Screen 3) */}
        <section className="lg:col-span-7 bg-white border border-slate-200 rounded-lg p-6">
          <div className="border-b border-slate-200 pb-4 mb-5">
            <h2 className="text-lg font-semibold text-[#0F2647]">Expense Payment Entry</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Record operating expenses via Payment Voucher and allocate to a Cost Centre
            </p>
          </div>

          {error && (
            <div
              role="alert"
              className="mb-4 p-3 rounded-md bg-red-50 border border-red-200 text-xs text-red-800"
            >
              {error}
            </div>
          )}

          {successMsg && (
            <div
              role="status"
              className="mb-4 p-3 rounded-md bg-emerald-50 border border-emerald-200 text-xs text-emerald-800"
            >
              {successMsg}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="exp-payee" className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Supplier / Payee Name *
                </label>
                <input
                  id="exp-payee"
                  type="text"
                  value={payeeName}
                  onChange={(e) => setPayeeName(e.target.value)}
                  placeholder="e.g. ABC Training Materials"
                  className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-md focus:border-[#1B3A6B]"
                  required
                />
              </div>

              <div>
                <label htmlFor="exp-date" className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Payment Date *
                </label>
                <input
                  id="exp-date"
                  type="date"
                  value={paymentDate}
                  onChange={(e) => setPaymentDate(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-md focus:border-[#1B3A6B]"
                  required
                />
              </div>

              <div>
                <label htmlFor="exp-category" className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Expense Category (Ledger) *
                </label>
                <select
                  id="exp-category"
                  value={category}
                  onChange={(e) => setCategory(e.target.value as ExpenseCategory)}
                  className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-md focus:border-[#1B3A6B]"
                >
                  {EXPENSE_CATEGORIES.map((c) => (
                    <option key={c.category} value={c.category}>
                      {c.category}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="exp-mode" className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Payment Mode *
                </label>
                <select
                  id="exp-mode"
                  value={paymentMode}
                  onChange={(e) => setPaymentMode(e.target.value as PaymentMode)}
                  className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-md focus:border-[#1B3A6B]"
                >
                  <option value="Bank Transfer">Bank Transfer</option>
                  <option value="UPI">UPI</option>
                  <option value="Cash">Cash</option>
                </select>
              </div>

              <div>
                <label htmlFor="exp-amount" className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Amount (INR) *
                </label>
                <input
                  id="exp-amount"
                  type="number"
                  min="1"
                  step="1"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  placeholder="18500"
                  className="w-full px-3.5 py-2.5 text-sm font-mono bg-white border border-slate-300 rounded-md focus:border-[#1B3A6B]"
                  required
                />
              </div>

              <div>
                <label htmlFor="exp-cost-centre" className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Cost Centre / Programme *
                </label>
                <select
                  id="exp-cost-centre"
                  value={costCentre}
                  onChange={(e) => setCostCentre(e.target.value as ProgrammeName)}
                  className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-md focus:border-[#1B3A6B]"
                >
                  {PROGRAMMES.map((p) => (
                    <option key={p.name} value={p.name}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="exp-notes" className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Voucher Narration (Optional)
                </label>
                <input
                  id="exp-notes"
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="e.g. Supplier invoice reference and purpose"
                  className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-md focus:border-[#1B3A6B]"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button
                type="submit"
                className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold text-white bg-[#1B3A6B] rounded-md hover:bg-[#142D54] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                Save Payment
              </button>
              <button
                type="button"
                onClick={handleClear}
                className="px-5 py-2.5 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Cancel
              </button>
            </div>
          </form>
        </section>

        {/* Expense Analysis Chart */}
        <section className="lg:col-span-5 bg-white border border-slate-200 rounded-lg p-6 flex flex-col justify-between">
          <div>
            <h3 className="text-base font-semibold text-[#0F2647]">Expense Analysis</h3>
            <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
              Total Operating Expenses: <span className="font-mono font-semibold text-slate-900">{formatINR(derived.totalExpenses)}</span>
            </p>
          </div>

          <div className="h-64 w-full my-4">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 8, right: 8, left: 0, bottom: 24 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis
                  dataKey="name"
                  tick={{ fontSize: 10, fill: '#475569' }}
                  interval={0}
                  angle={-18}
                  textAnchor="end"
                  height={50}
                />
                <YAxis
                  tickFormatter={(v) => `₹${(Number(v) / 1000).toFixed(0)}k`}
                  tick={{ fontSize: 11, fill: '#475569' }}
                />
                <Tooltip content={<ExpenseTooltip />} />
                <Bar dataKey="amount" fill="#1B3A6B" radius={[4, 4, 0, 0]} barSize={32} />
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="border-t border-slate-100 pt-3 space-y-1.5 text-xs">
            {derived.expenseByCategory.map((c) => (
              <div key={c.category} className="flex items-center justify-between">
                <span className="text-slate-600">{c.category}</span>
                <span className="font-mono font-medium text-slate-900 tabular-nums">
                  {formatINR(c.amount)}
                </span>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* Expense History Table */}
      <section className="bg-white border border-slate-200 rounded-lg p-6">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
          <div>
            <h3 className="text-base font-semibold text-[#0F2647]">Expense Payment History</h3>
            <p className="text-xs text-slate-500">
              All Payment Vouchers posted to expense ledgers and programme cost centres
            </p>
          </div>
          <div className="flex items-center gap-2">
            <label htmlFor="exp-filter-cat" className="text-xs text-slate-600 font-medium">
              Category:
            </label>
            <select
              id="exp-filter-cat"
              value={filterCategory}
              onChange={(e) => setFilterCategory(e.target.value)}
              className="px-3 py-1.5 text-xs bg-white border border-slate-300 rounded-md focus:border-[#1B3A6B]"
            >
              <option value="ALL">All Expense Categories</option>
              {EXPENSE_CATEGORIES.map((c) => (
                <option key={c.category} value={c.category}>
                  {c.category}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 border-y border-slate-200 text-slate-600">
                <th className="py-2.5 px-3 font-semibold">Voucher No.</th>
                <th className="py-2.5 px-3 font-semibold">Date</th>
                <th className="py-2.5 px-3 font-semibold">Payee / Supplier</th>
                <th className="py-2.5 px-3 font-semibold">Expense Category</th>
                <th className="py-2.5 px-3 font-semibold">Cost Centre</th>
                <th className="py-2.5 px-3 font-semibold">Mode</th>
                <th className="py-2.5 px-3 text-right font-semibold">Amount (INR)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredExpenses.map((exp) => (
                <tr key={exp.id} className="hover:bg-slate-50/70">
                  <td className="py-3 px-3 font-mono font-semibold text-[#0F2647] whitespace-nowrap">
                    {exp.voucherNumber}
                  </td>
                  <td className="py-3 px-3 text-slate-600 tabular-nums whitespace-nowrap">
                    {formatDisplayDate(exp.paymentDate)}
                  </td>
                  <td className="py-3 px-3">
                    <p className="font-medium text-slate-900">{exp.payeeName}</p>
                    {exp.notes && <p className="text-[11px] text-slate-500">{exp.notes}</p>}
                  </td>
                  <td className="py-3 px-3 text-slate-700">{exp.category}</td>
                  <td className="py-3 px-3 text-slate-700">{exp.costCentre}</td>
                  <td className="py-3 px-3 text-slate-600">{exp.paymentMode}</td>
                  <td className="py-3 px-3 text-right font-mono font-semibold text-slate-900 tabular-nums">
                    {formatINR(exp.amount)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
