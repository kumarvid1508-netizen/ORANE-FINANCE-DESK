import { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import { useAccounting } from '../context/AccountingContext';
import { PROGRAMMES } from '../data/seedData';
import { FeeBill, ModuleId } from '../types/accounting';
import { formatDisplayDate, formatINR } from '../utils/format';
import { PrintableInvoiceModal } from './PrintableDocuments';

interface OutstandingFeesModuleProps {
  onNavigate: (module: ModuleId, prefill?: { studentId?: string; invoiceNumber?: string }) => void;
}

export function OutstandingFeesModule({ onNavigate }: OutstandingFeesModuleProps) {
  const { state, derived } = useAccounting();

  const [search, setSearch] = useState('');
  const [courseFilter, setCourseFilter] = useState<string>('ALL');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [includeBatchControl, setIncludeBatchControl] = useState<boolean>(false);
  const [inspectBill, setInspectBill] = useState<FeeBill | null>(null);

  const filteredRows = useMemo(() => {
    return derived.studentOutstanding.filter((row) => {
      if (!includeBatchControl && row.isBatchSummary) return false;
      if (courseFilter !== 'ALL' && row.programme !== courseFilter) return false;
      if (statusFilter !== 'ALL' && row.status !== statusFilter) return false;
      if (search.trim()) {
        const q = search.trim().toLowerCase();
        const matchesName = row.studentName.toLowerCase().includes(q);
        const matchesCourse = row.programme.toLowerCase().includes(q);
        const matchesInvoice = row.invoiceNumbers.some((inv) => inv.toLowerCase().includes(q));
        if (!matchesName && !matchesCourse && !matchesInvoice) return false;
      }
      return true;
    });
  }, [derived.studentOutstanding, includeBatchControl, courseFilter, statusFilter, search]);

  const totals = useMemo(() => {
    return filteredRows.reduce(
      (acc, r) => ({
        billed: acc.billed + r.totalBilled,
        received: acc.received + r.totalReceived,
        outstanding: acc.outstanding + r.outstanding,
      }),
      { billed: 0, received: 0, outstanding: 0 }
    );
  }, [filteredRows]);

  const openInvoicePreview = (invoiceNo: string) => {
    const found = state.feeBills.find((b) => b.invoiceNumber === invoiceNo);
    if (found) setInspectBill(found);
  };

  return (
    <div className="space-y-6">
      <section className="bg-white border border-slate-200 rounded-lg p-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-200 pb-4 mb-5">
          <div>
            <h2 className="text-lg font-semibold text-[#0F2647]">
              Student Fee Outstanding Register
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Review billed fees, receipts adjusted against invoices, and remaining student balances
            </p>
          </div>

          <label className="inline-flex items-center gap-2 text-xs text-slate-700 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={includeBatchControl}
              onChange={(e) => setIncludeBatchControl(e.target.checked)}
              className="rounded border-slate-300 text-[#1B3A6B] focus:ring-[#1B3A6B]"
            />
            Include Illustrative Branch Batch Control Ledgers (₹12,00,000 reconciliation)
          </label>
        </div>

        {/* Search & Filters */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-4 mb-5">
          <div className="md:col-span-5 relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search student name or invoice number..."
              aria-label="Search student"
              className="w-full pl-9 pr-3.5 py-2 text-xs bg-white border border-slate-300 rounded-md focus:border-[#1B3A6B]"
            />
          </div>

          <div className="md:col-span-4">
            <select
              value={courseFilter}
              onChange={(e) => setCourseFilter(e.target.value)}
              aria-label="Filter by course"
              className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-md focus:border-[#1B3A6B]"
            >
              <option value="ALL">All Courses / Programmes</option>
              {PROGRAMMES.map((p) => (
                <option key={p.name} value={p.name}>
                  {p.name}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-3">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              aria-label="Filter by payment status"
              className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-md focus:border-[#1B3A6B]"
            >
              <option value="ALL">All Payment Statuses</option>
              <option value="Paid">Paid</option>
              <option value="Partially Paid">Partially Paid</option>
              <option value="Unpaid">Unpaid</option>
            </select>
          </div>
        </div>

        {/* Register Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 border-y border-slate-200 text-slate-600">
                <th className="py-3 px-3 font-semibold">Student Name</th>
                <th className="py-3 px-3 font-semibold">Course / Programme</th>
                <th className="py-3 px-3 font-semibold">Invoice Ref.</th>
                <th className="py-3 px-3 font-semibold text-right">Fee Billed</th>
                <th className="py-3 px-3 font-semibold text-right">Received</th>
                <th className="py-3 px-3 font-semibold text-right">Balance Due</th>
                <th className="py-3 px-3 font-semibold">Due Date</th>
                <th className="py-3 px-3 font-semibold">Payment Status</th>
                <th className="py-3 px-3 text-right font-semibold">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredRows.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-10 text-center text-slate-500">
                    No student fee records match the selected filters.
                  </td>
                </tr>
              ) : (
                filteredRows.map((row) => (
                  <tr
                    key={`${row.studentLedger}-${row.programme}`}
                    className={`hover:bg-slate-50/70 ${row.isBatchSummary ? 'bg-slate-50/40' : ''}`}
                  >
                    <td className="py-3 px-3">
                      <p className="font-semibold text-slate-900">{row.studentName}</p>
                      <p className="text-[11px] font-mono text-slate-500">{row.studentLedger}</p>
                    </td>
                    <td className="py-3 px-3 text-slate-700">{row.programme}</td>
                    <td className="py-3 px-3 font-mono text-slate-600">
                      <div className="flex flex-wrap gap-x-2 gap-y-1">
                        {row.invoiceNumbers.map((inv) =>
                          row.isBatchSummary ? (
                            <span key={inv}>{inv}</span>
                          ) : (
                            <button
                              key={inv}
                              type="button"
                              onClick={() => openInvoicePreview(inv)}
                              className="text-[#1B3A6B] hover:underline cursor-pointer"
                            >
                              {inv}
                            </button>
                          )
                        )}
                      </div>
                    </td>
                    <td className="py-3 px-3 text-right font-mono text-slate-900 tabular-nums">
                      {formatINR(row.totalBilled)}
                    </td>
                    <td className="py-3 px-3 text-right font-mono text-emerald-700 tabular-nums">
                      {formatINR(row.totalReceived)}
                    </td>
                    <td className="py-3 px-3 text-right font-mono font-bold text-[#0F2647] tabular-nums">
                      {formatINR(row.outstanding)}
                    </td>
                    <td className="py-3 px-3 text-slate-600 tabular-nums whitespace-nowrap">
                      {row.nearestDueDate === 'Paid'
                        ? 'Paid'
                        : formatDisplayDate(row.nearestDueDate)}
                    </td>
                    <td className="py-3 px-3 whitespace-nowrap">
                      <span
                        className={`font-semibold ${
                          row.status === 'Paid'
                            ? 'text-emerald-700'
                            : row.status === 'Partially Paid'
                            ? 'text-amber-700'
                            : 'text-red-700'
                        }`}
                      >
                        {row.status}
                      </span>
                    </td>
                    <td className="py-3 px-3 text-right whitespace-nowrap">
                      {row.outstanding > 0 && !row.isBatchSummary ? (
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
                          Record Receipt
                        </button>
                      ) : (
                        <span className="text-slate-400">—</span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
            <tfoot className="bg-slate-50 border-t-2 border-slate-200 font-semibold">
              <tr>
                <td colSpan={3} className="py-3 px-3 text-slate-900">
                  Register Total ({filteredRows.length} entries)
                </td>
                <td className="py-3 px-3 text-right font-mono text-slate-900 tabular-nums">
                  {formatINR(totals.billed)}
                </td>
                <td className="py-3 px-3 text-right font-mono text-emerald-700 tabular-nums">
                  {formatINR(totals.received)}
                </td>
                <td className="py-3 px-3 text-right font-mono text-[#0F2647] tabular-nums">
                  {formatINR(totals.outstanding)}
                </td>
                <td colSpan={3} />
              </tr>
            </tfoot>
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
    </div>
  );
}
