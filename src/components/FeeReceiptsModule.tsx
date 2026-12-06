import React, { useEffect, useMemo, useState } from 'react';
import { Check, Printer } from 'lucide-react';
import { useAccounting } from '../context/AccountingContext';
import { CashBankLedger, FeeReceipt, PaymentMode } from '../types/accounting';
import { formatDisplayDate, formatINR } from '../utils/format';
import { PrintableReceiptModal } from './PrintableDocuments';

interface FeeReceiptsModuleProps {
  prefillStudentId?: string;
  prefillInvoiceNumber?: string;
}

export function FeeReceiptsModule({
  prefillStudentId,
  prefillInvoiceNumber,
}: FeeReceiptsModuleProps) {
  const { state, derived, addFeeReceipt } = useAccounting();

  const openBillBalances = useMemo(
    () => derived.billBalances.filter((bb) => !bb.bill.isBatchSummary && bb.outstandingAmount > 0),
    [derived.billBalances]
  );

  const billableStudents = useMemo(() => {
    const map = new Map<string, { studentId: string; studentName: string; studentLedger: string }>();
    for (const bb of derived.billBalances) {
      if (!bb.bill.isBatchSummary && !map.has(bb.bill.studentLedger)) {
        map.set(bb.bill.studentLedger, {
          studentId: bb.bill.studentId,
          studentName: bb.bill.studentName,
          studentLedger: bb.bill.studentLedger,
        });
      }
    }
    return Array.from(map.values());
  }, [derived.billBalances]);

  const [selectedStudentLedger, setSelectedStudentLedger] = useState<string>(() => {
    if (prefillStudentId) {
      const found = billableStudents.find((s) => s.studentId === prefillStudentId);
      if (found) return found.studentLedger;
    }
    return openBillBalances[0]?.bill.studentLedger ?? billableStudents[0]?.studentLedger ?? '';
  });

  const invoicesForStudent = useMemo(
    () =>
      derived.billBalances.filter(
        (bb) => !bb.bill.isBatchSummary && bb.bill.studentLedger === selectedStudentLedger
      ),
    [derived.billBalances, selectedStudentLedger]
  );

  const [againstInvoiceNumber, setAgainstInvoiceNumber] = useState<string>(() => {
    if (prefillInvoiceNumber) return prefillInvoiceNumber;
    return openBillBalances[0]?.bill.invoiceNumber ?? '';
  });

  const [receiptDate, setReceiptDate] = useState('2026-12-06');
  const [paymentMode, setPaymentMode] = useState<PaymentMode>('Bank Transfer');
  const [cashBankLedger, setCashBankLedger] = useState<CashBankLedger>('HDFC Bank - Current A/c');
  const [amount, setAmount] = useState('');
  const [notes, setNotes] = useState('');

  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [lastSavedReceipt, setLastSavedReceipt] = useState<FeeReceipt | null>(null);
  const [printReceipt, setPrintReceipt] = useState<FeeReceipt | null>(null);

  useEffect(() => {
    if (prefillStudentId) {
      const found = billableStudents.find((s) => s.studentId === prefillStudentId);
      if (found) {
        setSelectedStudentLedger(found.studentLedger);
      }
    }
    if (prefillInvoiceNumber) {
      setAgainstInvoiceNumber(prefillInvoiceNumber);
    }
  }, [prefillStudentId, prefillInvoiceNumber, billableStudents]);

  useEffect(() => {
    const match = invoicesForStudent.find(
      (bb) => bb.bill.invoiceNumber === againstInvoiceNumber
    );
    if (!match) {
      const firstOpen =
        invoicesForStudent.find((bb) => bb.outstandingAmount > 0) ?? invoicesForStudent[0];
      setAgainstInvoiceNumber(firstOpen ? firstOpen.bill.invoiceNumber : '');
    }
  }, [selectedStudentLedger, invoicesForStudent, againstInvoiceNumber]);

  const activeBillBalance = useMemo(
    () => invoicesForStudent.find((bb) => bb.bill.invoiceNumber === againstInvoiceNumber),
    [invoicesForStudent, againstInvoiceNumber]
  );

  const handlePaymentModeChange = (mode: PaymentMode) => {
    setPaymentMode(mode);
    if (mode === 'Cash') {
      setCashBankLedger('Cash-in-Hand');
    } else {
      setCashBankLedger('HDFC Bank - Current A/c');
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);

    const studentObj = billableStudents.find((s) => s.studentLedger === selectedStudentLedger);
    if (!studentObj) {
      setError('Please select a valid student ledger.');
      return;
    }

    const result = addFeeReceipt({
      studentName: studentObj.studentName,
      studentLedger: studentObj.studentLedger,
      receiptDate,
      paymentMode,
      cashBankLedger,
      amount: Number(amount),
      againstInvoiceNumber,
      notes,
    });

    if (!result.ok) {
      setError(result.error);
      return;
    }

    setLastSavedReceipt(result.receipt);
    setSuccessMsg(
      `Receipt ${result.receipt.receiptNumber} saved for ${result.receipt.studentName} (${formatINR(result.receipt.amount)}) against ${result.receipt.againstInvoiceNumber}.`
    );
    setAmount('');
    setNotes('');
  };

  const handlePrintAction = () => {
    if (lastSavedReceipt) {
      setPrintReceipt(lastSavedReceipt);
      return;
    }
    const latest = state.feeReceipts.find((r) => !r.isBatchSummary);
    if (latest) {
      setPrintReceipt(latest);
    }
  };

  const numericAmount = Number(amount) > 0 ? Math.round(Number(amount)) : 0;
  const projectedBalance = activeBillBalance
    ? Math.max(0, activeBillBalance.outstandingAmount - numericAmount)
    : 0;
  const projectedCollectionRate =
    derived.totalBilled > 0
      ? ((derived.totalReceived + numericAmount) / derived.totalBilled) * 100
      : 0;

  const individualReceipts = state.feeReceipts.filter((r) => !r.isBatchSummary);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Fee Receipt Voucher Form (PDF Screen 2) */}
        <section className="lg:col-span-7 bg-white border border-slate-200 rounded-lg p-6">
          <div className="border-b border-slate-200 pb-4 mb-5">
            <h2 className="text-lg font-semibold text-[#0F2647]">Fee Receipt Voucher</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Record money received from a student and adjust against the billed invoice reference
            </p>
          </div>

          {error && (
            <div
              role="alert"
              className="mb-4 p-3.5 rounded-md bg-red-50 border border-red-200 text-xs text-red-800"
            >
              {error}
            </div>
          )}

          {successMsg && (
            <div
              role="status"
              className="mb-4 p-3.5 rounded-md bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 flex items-center justify-between gap-4"
            >
              <span>{successMsg}</span>
              {lastSavedReceipt && (
                <button
                  type="button"
                  onClick={() => setPrintReceipt(lastSavedReceipt)}
                  className="font-semibold underline whitespace-nowrap cursor-pointer"
                >
                  Print Receipt Voucher
                </button>
              )}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="rcp-student" className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Student Name / Ledger *
                </label>
                <select
                  id="rcp-student"
                  value={selectedStudentLedger}
                  onChange={(e) => setSelectedStudentLedger(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-md focus:border-[#1B3A6B]"
                  required
                >
                  {billableStudents.map((s) => (
                    <option key={s.studentLedger} value={s.studentLedger}>
                      {s.studentLedger}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="rcp-date" className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Receipt Date *
                </label>
                <input
                  id="rcp-date"
                  type="date"
                  value={receiptDate}
                  onChange={(e) => setReceiptDate(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-md focus:border-[#1B3A6B]"
                  required
                />
              </div>

              <div>
                <label htmlFor="rcp-mode" className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Mode of Payment *
                </label>
                <select
                  id="rcp-mode"
                  value={paymentMode}
                  onChange={(e) => handlePaymentModeChange(e.target.value as PaymentMode)}
                  className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-md focus:border-[#1B3A6B]"
                >
                  <option value="Bank Transfer">Bank Transfer</option>
                  <option value="UPI">UPI</option>
                  <option value="Cash">Cash</option>
                </select>
              </div>

              <div>
                <label htmlFor="rcp-ledger" className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Bank / Cash Ledger *
                </label>
                <select
                  id="rcp-ledger"
                  value={cashBankLedger}
                  onChange={(e) => setCashBankLedger(e.target.value as CashBankLedger)}
                  disabled={paymentMode === 'Cash'}
                  className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-md focus:border-[#1B3A6B] disabled:bg-slate-50"
                >
                  <option value="HDFC Bank - Current A/c">HDFC Bank - Current A/c</option>
                  <option value="Cash-in-Hand">Cash-in-Hand</option>
                </select>
              </div>

              <div>
                <label htmlFor="rcp-invoice" className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Against Invoice Reference *
                </label>
                <select
                  id="rcp-invoice"
                  value={againstInvoiceNumber}
                  onChange={(e) => setAgainstInvoiceNumber(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm font-mono bg-white border border-slate-300 rounded-md focus:border-[#1B3A6B]"
                  required
                >
                  {invoicesForStudent.map((bb) => (
                    <option key={bb.bill.invoiceNumber} value={bb.bill.invoiceNumber}>
                      {bb.bill.invoiceNumber} — {bb.bill.programme} (Due: {formatINR(bb.outstandingAmount)})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label htmlFor="rcp-amount" className="block text-xs font-semibold text-slate-700">
                    Amount Received (INR) *
                  </label>
                  {activeBillBalance && activeBillBalance.outstandingAmount > 0 && (
                    <button
                      type="button"
                      onClick={() => setAmount(String(activeBillBalance.outstandingAmount))}
                      className="text-[11px] font-semibold text-[#1B3A6B] hover:underline cursor-pointer"
                    >
                      Fill Balance ({formatINR(activeBillBalance.outstandingAmount)})
                    </button>
                  )}
                </div>
                <input
                  id="rcp-amount"
                  type="number"
                  min="1"
                  max={activeBillBalance?.outstandingAmount || undefined}
                  step="1"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  placeholder={
                    activeBillBalance && activeBillBalance.outstandingAmount > 0
                      ? `Up to ${activeBillBalance.outstandingAmount}`
                      : '0'
                  }
                  disabled={!activeBillBalance || activeBillBalance.outstandingAmount === 0}
                  className="w-full px-3.5 py-2.5 text-sm font-mono bg-white border border-slate-300 rounded-md focus:border-[#1B3A6B] disabled:bg-slate-50"
                  required
                />
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="rcp-notes" className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Narration / Payment Reference (Optional)
                </label>
                <input
                  id="rcp-notes"
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="e.g. Second instalment received via NEFT / UPI Ref"
                  className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-md focus:border-[#1B3A6B]"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button
                type="submit"
                disabled={!activeBillBalance || activeBillBalance.outstandingAmount === 0}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold text-white bg-[#1B3A6B] rounded-md hover:bg-[#142D54] transition-colors disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Check className="w-4 h-4" />
                Save Receipt
              </button>
              <button
                type="button"
                onClick={handlePrintAction}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Printer className="w-4 h-4" />
                Print Receipt
              </button>
            </div>
          </form>
        </section>

        {/* Live Bill-Wise Settlement Preview */}
        <section className="lg:col-span-5 bg-white border border-slate-200 rounded-lg p-6 flex flex-col justify-between space-y-5">
          <div>
            <h3 className="text-base font-semibold text-[#0F2647]">
              Bill-Wise Settlement Preview
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Automatic balance adjustment for {againstInvoiceNumber || 'selected invoice'}
            </p>

            {activeBillBalance ? (
              <div className="mt-4 space-y-2.5 text-xs border border-slate-200 rounded-md p-4 bg-slate-50/50">
                <div className="flex justify-between">
                  <span className="text-slate-600">Original Invoice Amount</span>
                  <span className="font-mono font-medium text-slate-900 tabular-nums">
                    {formatINR(activeBillBalance.bill.amount)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-600">Received Prior to Today</span>
                  <span className="font-mono text-emerald-700 tabular-nums">
                    {formatINR(activeBillBalance.receivedAmount)}
                  </span>
                </div>
                <div className="flex justify-between border-t border-slate-200 pt-2">
                  <span className="font-semibold text-slate-700">Current Balance Due</span>
                  <span className="font-mono font-semibold text-amber-700 tabular-nums">
                    {formatINR(activeBillBalance.outstandingAmount)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-600">Less: This Receipt</span>
                  <span className="font-mono text-emerald-700 tabular-nums">
                    -{formatINR(numericAmount)}
                  </span>
                </div>
                <div className="flex justify-between border-t border-slate-200 pt-2">
                  <span className="font-semibold text-[#0F2647]">Post-Receipt Balance</span>
                  <span className="font-mono font-bold text-[#0F2647] tabular-nums">
                    {formatINR(projectedBalance)}
                  </span>
                </div>
              </div>
            ) : (
              <div className="mt-4 p-4 border border-dashed border-slate-200 rounded-md text-xs text-slate-500">
                Select a student and invoice reference to view balance details.
              </div>
            )}
          </div>

          <div className="border-t border-slate-200 pt-4 space-y-2 text-xs">
            <p className="font-semibold text-slate-800">Double-Entry Journal Effect</p>
            <div className="flex justify-between">
              <span className="text-slate-600">Dr. {cashBankLedger}</span>
              <span className="font-mono font-semibold text-emerald-700 tabular-nums">
                +{formatINR(numericAmount)}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-600 truncate pr-2">
                Cr. {selectedStudentLedger || 'Student Ledger'}
              </span>
              <span className="font-mono font-semibold text-slate-900 tabular-nums shrink-0">
                -{formatINR(numericAmount)}
              </span>
            </div>
            <div className="flex justify-between pt-2 border-t border-slate-100">
              <span className="text-slate-500">Projected Collection Rate</span>
              <span className="font-mono font-semibold text-[#1B3A6B] tabular-nums">
                {projectedCollectionRate.toFixed(2)}%
              </span>
            </div>
          </div>
        </section>
      </div>

      {/* Payment History Table */}
      <section className="bg-white border border-slate-200 rounded-lg p-6">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="text-base font-semibold text-[#0F2647]">Student Payment History</h3>
            <p className="text-xs text-slate-500">
              Recorded receipt vouchers adjusted against student fee bills ({individualReceipts.length} receipts)
            </p>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 border-y border-slate-200 text-slate-600">
                <th className="py-2.5 px-3 font-semibold">Receipt No.</th>
                <th className="py-2.5 px-3 font-semibold">Date</th>
                <th className="py-2.5 px-3 font-semibold">Student</th>
                <th className="py-2.5 px-3 font-semibold">Against Invoice</th>
                <th className="py-2.5 px-3 font-semibold">Mode</th>
                <th className="py-2.5 px-3 font-semibold">Bank / Cash Ledger</th>
                <th className="py-2.5 px-3 font-semibold text-right">Amount (INR)</th>
                <th className="py-2.5 px-3 text-right font-semibold">Voucher</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {individualReceipts.map((rcp) => (
                <tr key={rcp.id} className="hover:bg-slate-50/70">
                  <td className="py-3 px-3 font-mono font-semibold text-[#0F2647] whitespace-nowrap">
                    {rcp.receiptNumber}
                  </td>
                  <td className="py-3 px-3 text-slate-600 tabular-nums whitespace-nowrap">
                    {formatDisplayDate(rcp.receiptDate)}
                  </td>
                  <td className="py-3 px-3 font-medium text-slate-900">{rcp.studentName}</td>
                  <td className="py-3 px-3 font-mono text-slate-700">{rcp.againstInvoiceNumber}</td>
                  <td className="py-3 px-3 text-slate-600">{rcp.paymentMode}</td>
                  <td className="py-3 px-3 font-mono text-slate-600">{rcp.cashBankLedger}</td>
                  <td className="py-3 px-3 text-right font-mono font-semibold text-emerald-700 tabular-nums">
                    {formatINR(rcp.amount)}
                  </td>
                  <td className="py-3 px-3 text-right">
                    <button
                      type="button"
                      onClick={() => setPrintReceipt(rcp)}
                      className="inline-flex items-center gap-1 text-xs font-medium text-[#1B3A6B] hover:underline whitespace-nowrap cursor-pointer"
                    >
                      <Printer className="w-3.5 h-3.5" />
                      Print
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {printReceipt && (
        <PrintableReceiptModal
          receipt={printReceipt}
          billAmount={
            derived.billBalances.find((bb) => bb.bill.invoiceNumber === printReceipt.againstInvoiceNumber)
              ?.bill.amount
          }
          totalReceivedForBill={
            derived.billBalances.find((bb) => bb.bill.invoiceNumber === printReceipt.againstInvoiceNumber)
              ?.receivedAmount
          }
          onClose={() => setPrintReceipt(null)}
        />
      )}
    </div>
  );
}
