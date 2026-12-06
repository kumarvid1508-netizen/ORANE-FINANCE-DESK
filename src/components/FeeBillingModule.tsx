import React, { useMemo, useState } from 'react';
import { FileText, Plus } from 'lucide-react';
import { useAccounting } from '../context/AccountingContext';
import { getServiceLedgerForProgramme, PROGRAMMES } from '../data/seedData';
import { FeeBill, ProgrammeName } from '../types/accounting';
import { formatDisplayDate, formatINR } from '../utils/format';
import { PrintableInvoiceModal } from './PrintableDocuments';

export function FeeBillingModule() {
  const { state, derived, addFeeBill } = useAccounting();

  const nextSuggestedInvoice = useMemo(() => {
    const seq = 149 + state.feeBills.filter((b) => !b.isBatchSummary).length - 5;
    return `FEE/2026/${String(Math.max(149, seq)).padStart(4, '0')}`;
  }, [state.feeBills]);

  const [studentName, setStudentName] = useState('');
  const [studentLedger, setStudentLedger] = useState('');
  const [ledgerManuallyEdited, setLedgerManuallyEdited] = useState(false);
  const [programme, setProgramme] = useState<ProgrammeName>('Makeup Programme');
  const [invoiceNumber, setInvoiceNumber] = useState(nextSuggestedInvoice);
  const [invoiceDate, setInvoiceDate] = useState('2026-12-06');
  const [dueDate, setDueDate] = useState('2026-12-16');
  const [amount, setAmount] = useState('');
  const [notes, setNotes] = useState('');

  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [previewBill, setPreviewBill] = useState<FeeBill | null>(null);

  const existingStudents = useMemo(
    () => state.students.filter((s) => !s.isBatchSummary),
    [state.students]
  );

  const handleStudentNameChange = (val: string) => {
    setStudentName(val);
    const matched = existingStudents.find(
      (s) => s.studentName.toLowerCase() === val.trim().toLowerCase()
    );
    if (matched) {
      setStudentLedger(matched.ledgerName);
      setProgramme(matched.programme);
      setLedgerManuallyEdited(false);
    } else if (!ledgerManuallyEdited) {
      setStudentLedger(val.trim() ? `${val.trim()} - Student` : '');
    }
  };

  const handleClear = () => {
    setStudentName('');
    setStudentLedger('');
    setLedgerManuallyEdited(false);
    setProgramme('Makeup Programme');
    setInvoiceNumber(nextSuggestedInvoice);
    setInvoiceDate('2026-12-06');
    setDueDate('2026-12-16');
    setAmount('');
    setNotes('');
    setError(null);
    setSuccessMsg(null);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);

    const parsedAmount = Number(amount);
    const result = addFeeBill({
      studentName,
      studentLedger,
      programme,
      invoiceNumber,
      invoiceDate,
      dueDate,
      amount: parsedAmount,
      notes,
    });

    if (!result.ok) {
      setError(result.error);
      return;
    }

    setSuccessMsg(
      `Fee Bill ${result.bill.invoiceNumber} recorded for ${result.bill.studentName} (${formatINR(result.bill.amount)}).`
    );
    setPreviewBill(result.bill);

    const nextSeqNum = 150 + state.feeBills.filter((b) => !b.isBatchSummary).length - 5;
    setStudentName('');
    setStudentLedger('');
    setLedgerManuallyEdited(false);
    setAmount('');
    setNotes('');
    setInvoiceNumber(`FEE/2026/${String(Math.max(150, nextSeqNum)).padStart(4, '0')}`);
  };

  const numericAmount = Number(amount) > 0 ? Math.round(Number(amount)) : 0;
  const serviceLedger = getServiceLedgerForProgramme(programme);
  const individualBills = derived.billBalances.filter((bb) => !bb.bill.isBatchSummary);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Service Sales Voucher Form (PDF Screen 1) */}
        <section className="lg:col-span-7 bg-white border border-slate-200 rounded-lg p-6">
          <div className="border-b border-slate-200 pb-4 mb-5">
            <h2 className="text-lg font-semibold text-[#0F2647]">Course Fee Bill Entry</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Service Sales voucher creating a Student Receivable and recognising Course Fee Income
            </p>
          </div>

          {error && (
            <div
              role="alert"
              className="mb-5 p-3.5 rounded-md bg-red-50 border border-red-200 text-xs text-red-800"
            >
              {error}
            </div>
          )}

          {successMsg && (
            <div
              role="status"
              className="mb-5 p-3.5 rounded-md bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 flex items-center justify-between gap-4"
            >
              <span>{successMsg}</span>
              {previewBill && (
                <button
                  type="button"
                  onClick={() => setPreviewBill(previewBill)}
                  className="font-semibold underline whitespace-nowrap cursor-pointer"
                >
                  Open Generated Invoice
                </button>
              )}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="bill-student-name" className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Student Name *
                </label>
                <input
                  id="bill-student-name"
                  list="orane-student-names"
                  type="text"
                  value={studentName}
                  onChange={(e) => handleStudentNameChange(e.target.value)}
                  placeholder="e.g. Aarav Sharma"
                  className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-md focus:border-[#1B3A6B]"
                  required
                />
                <datalist id="orane-student-names">
                  {existingStudents.map((s) => (
                    <option key={s.id} value={s.studentName} />
                  ))}
                </datalist>
              </div>

              <div>
                <label htmlFor="bill-student-ledger" className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Student / Party Ledger *
                </label>
                <input
                  id="bill-student-ledger"
                  type="text"
                  value={studentLedger}
                  onChange={(e) => {
                    setLedgerManuallyEdited(true);
                    setStudentLedger(e.target.value);
                  }}
                  placeholder="e.g. Aarav Sharma - Student"
                  className="w-full px-3.5 py-2.5 text-sm font-mono bg-white border border-slate-300 rounded-md focus:border-[#1B3A6B]"
                  required
                />
              </div>

              <div>
                <label htmlFor="bill-programme" className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Course / Programme *
                </label>
                <select
                  id="bill-programme"
                  value={programme}
                  onChange={(e) => setProgramme(e.target.value as ProgrammeName)}
                  className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-md focus:border-[#1B3A6B]"
                >
                  {PROGRAMMES.map((p) => (
                    <option key={p.name} value={p.name}>
                      {p.serviceLedger} ({p.name})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="bill-invoice-no" className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Invoice / Reference Number *
                </label>
                <input
                  id="bill-invoice-no"
                  type="text"
                  value={invoiceNumber}
                  onChange={(e) => setInvoiceNumber(e.target.value)}
                  placeholder="FEE/2026/0149"
                  className="w-full px-3.5 py-2.5 text-sm font-mono bg-white border border-slate-300 rounded-md focus:border-[#1B3A6B]"
                  required
                />
              </div>

              <div>
                <label htmlFor="bill-invoice-date" className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Invoice Date *
                </label>
                <input
                  id="bill-invoice-date"
                  type="date"
                  value={invoiceDate}
                  onChange={(e) => setInvoiceDate(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-md focus:border-[#1B3A6B]"
                  required
                />
              </div>

              <div>
                <label htmlFor="bill-due-date" className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Payment Due Date *
                </label>
                <input
                  id="bill-due-date"
                  type="date"
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-md focus:border-[#1B3A6B]"
                  required
                />
              </div>

              <div>
                <label htmlFor="bill-amount" className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Fee Amount (INR) *
                </label>
                <input
                  id="bill-amount"
                  type="number"
                  min="1"
                  step="1"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  placeholder="48000"
                  className="w-full px-3.5 py-2.5 text-sm font-mono bg-white border border-slate-300 rounded-md focus:border-[#1B3A6B]"
                  required
                />
              </div>

              <div>
                <label htmlFor="bill-notes" className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Narration / Remarks (Optional)
                </label>
                <input
                  id="bill-notes"
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="e.g. Term tuition & practical kit fee"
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
                Save Fee Bill
              </button>
              <button
                type="button"
                onClick={handleClear}
                className="px-5 py-2.5 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Clear Form
              </button>
            </div>
          </form>
        </section>

        {/* Live Double-Entry Voucher Impact Preview */}
        <section className="lg:col-span-5 bg-white border border-slate-200 rounded-lg p-6 flex flex-col justify-between space-y-5">
          <div>
            <h3 className="text-base font-semibold text-[#0F2647]">
              Live Voucher & Ledger Impact
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Preview of TallyPrime accounting entry before posting
            </p>

            <div className="mt-4 border border-slate-200 rounded-md overflow-hidden text-xs">
              <div className="bg-slate-50 px-4 py-2.5 border-b border-slate-200 flex justify-between font-semibold text-slate-700">
                <span>Ledger Account</span>
                <span>Effect (INR)</span>
              </div>
              <div className="divide-y divide-slate-100">
                <div className="px-4 py-3 flex justify-between gap-2">
                  <div>
                    <p className="font-semibold text-slate-900">
                      Dr. {studentLedger.trim() || 'Student Party Ledger'}
                    </p>
                    <p className="text-[11px] text-slate-500">Sundry Debtors (Receivable)</p>
                  </div>
                  <span className="font-mono font-bold text-[#0F2647] tabular-nums">
                    +{formatINR(numericAmount)}
                  </span>
                </div>
                <div className="px-4 py-3 flex justify-between gap-2">
                  <div>
                    <p className="font-semibold text-slate-900">Cr. {serviceLedger}</p>
                    <p className="text-[11px] text-slate-500">Direct Income · {programme}</p>
                  </div>
                  <span className="font-mono font-bold text-emerald-700 tabular-nums">
                    +{formatINR(numericAmount)}
                  </span>
                </div>
              </div>
            </div>
          </div>

          <div className="border-t border-slate-200 pt-4 space-y-2.5 text-xs">
            <p className="font-semibold text-slate-800">Projected Branch Totals After Posting</p>
            <div className="flex justify-between">
              <span className="text-slate-500">Total Course Fees Billed</span>
              <span className="font-mono font-semibold text-slate-900 tabular-nums">
                {formatINR(derived.totalBilled + numericAmount)}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Total Outstanding Fees</span>
              <span className="font-mono font-semibold text-amber-700 tabular-nums">
                {formatINR(derived.totalOutstanding + numericAmount)}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Projected Operating Surplus</span>
              <span className="font-mono font-semibold text-[#1B3A6B] tabular-nums">
                {formatINR(derived.operatingSurplus + numericAmount)}
              </span>
            </div>
          </div>
        </section>
      </div>

      {/* Issued Fee Invoices Register */}
      <section className="bg-white border border-slate-200 rounded-lg p-6">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="text-base font-semibold text-[#0F2647]">Issued Fee Invoices</h3>
            <p className="text-xs text-slate-500">
              Individual student service sales vouchers ({individualBills.length} invoices)
            </p>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 border-y border-slate-200 text-slate-600">
                <th className="py-2.5 px-3 font-semibold">Invoice No.</th>
                <th className="py-2.5 px-3 font-semibold">Date</th>
                <th className="py-2.5 px-3 font-semibold">Student Ledger</th>
                <th className="py-2.5 px-3 font-semibold">Course / Programme</th>
                <th className="py-2.5 px-3 font-semibold text-right">Billed (INR)</th>
                <th className="py-2.5 px-3 font-semibold text-right">Received</th>
                <th className="py-2.5 px-3 font-semibold text-right">Balance</th>
                <th className="py-2.5 px-3 font-semibold">Due Date</th>
                <th className="py-2.5 px-3 text-right font-semibold">Invoice</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {individualBills.map(({ bill, receivedAmount, outstandingAmount }) => (
                <tr key={bill.id} className="hover:bg-slate-50/70">
                  <td className="py-3 px-3 font-mono font-semibold text-[#0F2647] whitespace-nowrap">
                    {bill.invoiceNumber}
                  </td>
                  <td className="py-3 px-3 text-slate-600 tabular-nums whitespace-nowrap">
                    {formatDisplayDate(bill.invoiceDate)}
                  </td>
                  <td className="py-3 px-3">
                    <p className="font-medium text-slate-900">{bill.studentName}</p>
                    <p className="text-[11px] font-mono text-slate-500">{bill.studentLedger}</p>
                  </td>
                  <td className="py-3 px-3 text-slate-700">{bill.programme}</td>
                  <td className="py-3 px-3 text-right font-mono font-semibold text-slate-900 tabular-nums">
                    {formatINR(bill.amount)}
                  </td>
                  <td className="py-3 px-3 text-right font-mono text-emerald-700 tabular-nums">
                    {formatINR(receivedAmount)}
                  </td>
                  <td className="py-3 px-3 text-right font-mono font-semibold text-slate-900 tabular-nums">
                    {formatINR(outstandingAmount)}
                  </td>
                  <td className="py-3 px-3 text-slate-600 tabular-nums whitespace-nowrap">
                    {formatDisplayDate(bill.dueDate)}
                  </td>
                  <td className="py-3 px-3 text-right">
                    <button
                      type="button"
                      onClick={() => setPreviewBill(bill)}
                      className="inline-flex items-center gap-1.5 text-xs font-medium text-[#1B3A6B] hover:underline whitespace-nowrap cursor-pointer"
                    >
                      <FileText className="w-3.5 h-3.5" />
                      View / Print
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {previewBill && (
        <PrintableInvoiceModal
          bill={previewBill}
          receivedAgainstBill={
            derived.billBalances.find((bb) => bb.bill.id === previewBill.id)?.receivedAmount ?? 0
          }
          onClose={() => setPreviewBill(null)}
        />
      )}
    </div>
  );
}
