import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Plus } from 'lucide-react';
import { useAccounting } from '../context/AccountingContext';
import { ModuleId } from '../types/accounting';
import { formatINR } from '../utils/format';

interface CostCentreModuleProps {
  onNavigate: (module: ModuleId) => void;
}

function CostCentreTooltip({
  active,
  payload,
  label,
}: {
  active?: boolean;
  payload?: { name?: string; value?: number; color?: string }[];
  label?: string;
}) {
  if (!active || !payload || payload.length === 0) return null;
  return (
    <div className="bg-white border border-slate-200 rounded-md px-3 py-2 shadow-sm text-xs space-y-1">
      <p className="font-semibold text-slate-900">{label}</p>
      {payload.map((entry) => (
        <div key={entry.name} className="flex items-center justify-between gap-4">
          <span className="text-slate-600">{entry.name}:</span>
          <span className="font-mono font-semibold text-[#0F2647] tabular-nums">
            {formatINR(Number(entry.value ?? 0))}
          </span>
        </div>
      ))}
    </div>
  );
}

export function CostCentreModule({ onNavigate }: CostCentreModuleProps) {
  const { state, derived } = useAccounting();

  const chartData = derived.costCentreSummary.map((c) => ({
    programme: c.programme.replace(' Programme', ''),
    'Fees Billed': c.billedRevenue,
    'Allocated Expenses': c.totalExpenses,
  }));

  return (
    <div className="space-y-6">
      <section className="bg-white border border-slate-200 rounded-lg p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-4 mb-6">
          <div>
            <h2 className="text-lg font-semibold text-[#0F2647]">
              Cost Centre Management
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Programme-wise expense allocation and revenue margin comparison across all 5 Orane programmes
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('expenses')}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#1B3A6B] rounded-md hover:bg-[#142D54] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            Allocate New Expense
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          {derived.costCentreSummary.map((cc) => (
            <div key={cc.programme} className="p-4 border border-slate-200 rounded-md bg-slate-50/50">
              <p className="text-xs font-semibold text-[#0F2647]">{cc.programme}</p>
              <div className="mt-3 space-y-1.5 text-xs">
                <div className="flex justify-between">
                  <span className="text-slate-500">Billed</span>
                  <span className="font-mono text-slate-700 tabular-nums">
                    {formatINR(cc.billedRevenue)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Expenses</span>
                  <span className="font-mono font-semibold text-slate-900 tabular-nums">
                    {formatINR(cc.totalExpenses)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Cost Share</span>
                  <span className="font-mono text-slate-600 tabular-nums">
                    {cc.expenseSharePct.toFixed(1)}%
                  </span>
                </div>
                <div className="flex justify-between pt-1.5 border-t border-slate-200">
                  <span className="text-slate-600 font-medium">Margin</span>
                  <span className="font-mono font-semibold text-emerald-700 tabular-nums">
                    {formatINR(cc.netContribution)}
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="bg-white border border-slate-200 rounded-lg p-6">
        <div className="mb-4">
          <h3 className="text-base font-semibold text-[#0F2647]">
            Programme Revenue vs. Cost Centre Expenses
          </h3>
          <p className="text-xs text-slate-500">
            Side-by-side comparison of billed course revenue and allocated operating expenses (INR)
          </p>
        </div>

        <div className="h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData} margin={{ top: 8, right: 16, left: 8, bottom: 8 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
              <XAxis dataKey="programme" tick={{ fontSize: 11, fill: '#0F172A' }} />
              <YAxis
                tickFormatter={(v) => `₹${(Number(v) / 1000).toFixed(0)}k`}
                tick={{ fontSize: 11, fill: '#475569' }}
              />
              <Tooltip content={<CostCentreTooltip />} />
              <Legend wrapperStyle={{ fontSize: '12px' }} />
              <Bar dataKey="Fees Billed" fill="#1B3A6B" radius={[4, 4, 0, 0]} barSize={24} />
              <Bar dataKey="Allocated Expenses" fill="#94A3B8" radius={[4, 4, 0, 0]} barSize={24} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>

      <section className="bg-white border border-slate-200 rounded-lg p-6">
        <div className="mb-4">
          <h3 className="text-base font-semibold text-[#0F2647]">
            Cost Centre Allocation Ledger
          </h3>
          <p className="text-xs text-slate-500">
            Individual Payment Vouchers mapped to each programme cost centre ({state.expenses.length} vouchers)
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 border-y border-slate-200 text-slate-600">
                <th className="py-2.5 px-4 font-semibold">Programme / Cost Centre</th>
                <th className="py-2.5 px-4 font-semibold">Voucher Ref.</th>
                <th className="py-2.5 px-4 font-semibold">Payee / Supplier</th>
                <th className="py-2.5 px-4 font-semibold">Expense Category</th>
                <th className="py-2.5 px-4 font-semibold text-right">Amount (INR)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {state.expenses.map((exp) => (
                <tr key={exp.id} className="hover:bg-slate-50/70">
                  <td className="py-3 px-4 font-semibold text-[#0F2647]">{exp.costCentre}</td>
                  <td className="py-3 px-4 font-mono text-slate-600">{exp.voucherNumber}</td>
                  <td className="py-3 px-4 text-slate-900">{exp.payeeName}</td>
                  <td className="py-3 px-4 text-slate-600">{exp.category}</td>
                  <td className="py-3 px-4 text-right font-mono font-semibold text-slate-900 tabular-nums">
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
