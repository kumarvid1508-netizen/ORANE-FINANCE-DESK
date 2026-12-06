import { useMemo, useState } from 'react';
import { ArrowUpDown, Download, Search } from 'lucide-react';
import { useAccounting } from '../context/AccountingContext';
import { FeeBill, FeeReceipt, TransactionType } from '../types/accounting';
import { exportToCSV, formatDisplayDate, formatINR } from '../utils/format';
import { PrintableInvoiceModal, PrintableReceiptModal } from './PrintableDocuments';

type SortField = 'date' | 'amount' | 'type';

export function TransactionHistoryModule() {
  const { state, derived } = useAccounting();

  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<string>('ALL');
  const [modeFilter, setModeFilter] = useState<string>('ALL');
  const [includeBatchControl, setIncludeBatchControl] = useState(false);
  const [sortField, setSortField] = useState<SortField>('date');
  const [sortAsc, setSortAsc] = useState(false);

  const [inspectBill, setInspectBill] = useState<FeeBill | null>(null);
  const [inspectReceipt, setInspectReceipt] = useState<FeeReceipt | null>(null);

  const filtered = useMemo(() => {
    const base = derived.transactions.filter((tx) => {
      if (!includeBatchControl && tx.isBatchSummary) return false;
      if (typeFilter !== 'ALL' && tx.type !== typeFilter) return false;
      if (modeFilter !== 'ALL' && !tx.paymentMode.includes(modeFilter)) return false;
      if (search.trim()) {
        const q = search.trim().toLowerCase();
        if (
          !tx.partyName.toLowerCase().includes(q) &&
          !tx.referenceNumber.toLowerCase().includes(q) &&
          !tx.id.toLowerCase().includes(q) &&
          !tx.ledgerAccount.toLowerCase().includes(q)
        ) {
          return false;
        }
      }
      return true;
    });

    return [...base].sort((a, b) => {
      let cmp = 0;
      if (sortField === 'date') {
        cmp = a.date.localeCompare(b.date);
      } else if (sortField === 'amount') {
        const amtA = a.debit > 0 ? a.debit : a.credit;
        const amtB = b.debit > 0 ? b.debit : b.credit;
        cmp = amtA - amtB;
      } else {
        cmp = a.type.localeCompare(b.type);
      }
      return sortAsc ? cmp : -cmp;
    });
  }, [derived.transactions, includeBatchControl, typeFilter, modeFilter, search, sortField, sortAsc]);

  const toggleSort = (field: SortField) => {
    if (sortField === field) {
      setSortAsc((prev) => !prev);
    } else {
      setSortField(field);
      setSortAsc(false);
    }
  };

  const openVoucherForRef = (type: TransactionType, refNo: string) => {
    if (type === 'Fee Bill (Sales)') {
      const found = state.feeBills.find((b) => b.invoiceNumber === refNo);
      if (found) setInspectBill(found);
    } else if (type === 'Fee Receipt') {
      const rcpNo = refNo.split(' ')[0];
      const found = state.feeReceipts.find((r) => r.receiptNumber === rcpNo);
      if (found) setInspectReceipt(found);
    }
  };

  const handleExport = () => {
    exportToCSV(
      'Orane_Transaction_History.csv',
      [
        'Transaction ID',
        'Date',
        'Student / Supplier Name',
        'Transaction Type',
        'Debit (INR)',
        'Credit (INR)',
        'Payment Mode',
        'Reference Number',
      ],
      filtered.map((tx) => [
        tx.id,
        tx.date,
        tx.partyName,
        tx.type,
        tx.debit,
        tx.credit,
        tx.paymentMode,
        tx.referenceNumber,
      ])
    );
  };

  const transactionTypes: TransactionType[] = [
    'Fee Bill (Sales)',
    'Fee Receipt',
    'Expense Payment',
    'Other Income',
  ];

  return (
    <div className="space-y-6">
      <section className="bg-white border border-slate-200 rounded-lg p-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-200 pb-4 mb-5">
          <div>
            <h2 className="text-lg font-semibold text-[#0F2647]">
              Transaction History Register (Day Book)
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Complete audit log of Fee Bills, Receipt Vouchers, and Expense Payments
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-4">
            <label className="inline-flex items-center gap-2 text-xs text-slate-700 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={includeBatchControl}
                onChange={(e) => setIncludeBatchControl(e.target.checked)}
                className="rounded border-slate-300 text-[#1B3A6B] focus:ring-[#1B3A6B]"
              />
              Show Branch Baseline Control Entries
            </label>

            <button
              type="button"
              onClick={handleExport}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#1B3A6B] rounded-md hover:bg-[#142D54] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              Export CSV
            </button>
          </div>
        </div>

        {/* Search & Filters */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-4 mb-5">
          <div className="md:col-span-6 relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search party name, reference number, or transaction ID..."
              aria-label="Search transactions"
              className="w-full pl-9 pr-3.5 py-2 text-xs bg-white border border-slate-300 rounded-md focus:border-[#1B3A6B]"
            />
          </div>

          <div className="md:col-span-3">
            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              aria-label="Filter by transaction type"
              className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-md focus:border-[#1B3A6B]"
            >
              <option value="ALL">All Voucher Types</option>
              {transactionTypes.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-3">
            <select
              value={modeFilter}
              onChange={(e) => setModeFilter(e.target.value)}
              aria-label="Filter by payment mode"
              className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-md focus:border-[#1B3A6B]"
            >
              <option value="ALL">All Payment Modes</option>
              <option value="Bank Transfer">Bank Transfer</option>
              <option value="UPI">UPI</option>
              <option value="Cash">Cash</option>
              <option value="Credit">Credit / Receivable</option>
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 border-y border-slate-200 text-slate-600">
                <th className="py-3 px-3 font-semibold">Transaction ID</th>
                <th className="py-3 px-3 font-semibold">
                  <button
                    type="button"
                    onClick={() => toggleSort('date')}
                    className="inline-flex items-center gap-1 hover:text-slate-900 cursor-pointer"
                  >
                    Date
                    <ArrowUpDown className="w-3 h-3" />
                  </button>
                </th>
                <th className="py-3 px-3 font-semibold">Student / Supplier Name</th>
                <th className="py-3 px-3 font-semibold">
                  <button
                    type="button"
                    onClick={() => toggleSort('type')}
                    className="inline-flex items-center gap-1 hover:text-slate-900 cursor-pointer"
                  >
                    Transaction Type
                    <ArrowUpDown className="w-3 h-3" />
                  </button>
                </th>
                <th className="py-3 px-3 font-semibold text-right">
                  <button
                    type="button"
                    onClick={() => toggleSort('amount')}
                    className="inline-flex items-center gap-1 hover:text-slate-900 cursor-pointer"
                  >
                    Debit (INR)
                    <ArrowUpDown className="w-3 h-3" />
                  </button>
                </th>
                <th className="py-3 px-3 font-semibold text-right">Credit (INR)</th>
                <th className="py-3 px-3 font-semibold">Payment Mode</th>
                <th className="py-3 px-3 font-semibold">Reference Number</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-10 text-center text-slate-500">
                    No transactions match the active search or filter criteria.
                  </td>
                </tr>
              ) : (
                filtered.map((tx) => {
                  const canInspect =
                    !tx.isBatchSummary &&
                    (tx.type === 'Fee Bill (Sales)' || tx.type === 'Fee Receipt');
                  return (
                    <tr key={tx.id} className="hover:bg-slate-50/70">
                      <td className="py-3 px-3 font-mono text-[11px] text-slate-500 whitespace-nowrap">
                        {tx.id}
                      </td>
                      <td className="py-3 px-3 text-slate-600 tabular-nums whitespace-nowrap">
                        {formatDisplayDate(tx.date)}
                      </td>
                      <td className="py-3 px-3">
                        <p className="font-medium text-slate-900">{tx.partyName}</p>
                        <p className="text-[11px] text-slate-500">{tx.ledgerAccount}</p>
                      </td>
                      <td className="py-3 px-3 text-slate-700 whitespace-nowrap">{tx.type}</td>
                      <td className="py-3 px-3 text-right font-mono text-slate-900 tabular-nums whitespace-nowrap">
                        {tx.debit > 0 ? formatINR(tx.debit) : '—'}
                      </td>
                      <td className="py-3 px-3 text-right font-mono text-emerald-700 tabular-nums whitespace-nowrap">
                        {tx.credit > 0 ? formatINR(tx.credit) : '—'}
                      </td>
                      <td className="py-3 px-3 text-slate-600 whitespace-nowrap">
                        {tx.paymentMode}
                      </td>
                      <td className="py-3 px-3 font-mono whitespace-nowrap">
                        {canInspect ? (
                          <button
                            type="button"
                            onClick={() => openVoucherForRef(tx.type, tx.referenceNumber)}
                            className="text-[#1B3A6B] font-medium hover:underline cursor-pointer"
                          >
                            {tx.referenceNumber}
                          </button>
                        ) : (
                          <span className="text-[#0F2647]">{tx.referenceNumber}</span>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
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
