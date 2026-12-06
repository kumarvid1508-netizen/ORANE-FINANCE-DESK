import { Printer, X } from 'lucide-react';
import { FeeBill, FeeReceipt } from '../types/accounting';
import { formatDisplayDate, formatINR } from '../utils/format';

interface InvoiceModalProps {
  bill: FeeBill;
  receivedAgainstBill?: number;
  onClose: () => void;
}

export function PrintableInvoiceModal({ bill, receivedAgainstBill = 0, onClose }: InvoiceModalProps) {
  const balance = Math.max(0, bill.amount - receivedAgainstBill);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label="Fee Invoice Voucher"
    >
      <div className="bg-white border border-slate-200 rounded-lg max-w-2xl w-full shadow-xl overflow-hidden print-sheet">
        <div className="no-print flex items-center justify-between px-6 py-4 bg-slate-50 border-b border-slate-200">
          <div>
            <h3 className="text-sm font-semibold text-slate-900">Course Fee Invoice Preview</h3>
            <p className="text-xs text-slate-500">Service Sales Voucher · {bill.invoiceNumber}</p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-white bg-[#1B3A6B] rounded-md hover:bg-[#142D54] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              Print Invoice
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-2 text-slate-500 hover:text-slate-900 rounded-md hover:bg-slate-200/60 transition-colors cursor-pointer"
              aria-label="Close invoice preview"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="p-8 space-y-6 bg-white">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 pb-6">
            <div>
              <p className="text-lg font-bold tracking-tight text-[#0F2647]">ORANE | FINANCE DESK</p>
              <p className="text-xs text-slate-600 mt-1">
                Orane International — Professional Beauty & Cosmetology Institute
              </p>
              <p className="text-xs text-slate-500">
                Dehradun Campus · Illustrative Academic Accounting Prototype
              </p>
            </div>
            <div className="text-left sm:text-right">
              <p className="text-xs font-semibold text-slate-500">TAX / SERVICE FEE INVOICE</p>
              <p className="text-base font-mono font-semibold text-slate-900 mt-0.5">
                {bill.invoiceNumber}
              </p>
              <p className="text-xs text-slate-500 mt-1 tabular-nums">
                Date: {formatDisplayDate(bill.invoiceDate)}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 text-xs">
            <div className="space-y-1">
              <p className="font-semibold text-slate-500">Billed To (Student Party Ledger)</p>
              <p className="text-sm font-semibold text-slate-900">{bill.studentName}</p>
              <p className="text-slate-600 font-mono">{bill.studentLedger}</p>
            </div>
            <div className="space-y-1 sm:text-right">
              <p className="font-semibold text-slate-500">Voucher & Due Terms</p>
              <p className="text-slate-700">Voucher Type: Service Sales (Fee Bill)</p>
              <p className="text-slate-700 tabular-nums">
                Payment Due Date: <span className="font-semibold">{formatDisplayDate(bill.dueDate)}</span>
              </p>
            </div>
          </div>

          <div className="border border-slate-200 rounded-md overflow-hidden">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-600">
                  <th className="py-2.5 px-4 font-semibold">Course / Service Ledger</th>
                  <th className="py-2.5 px-4 font-semibold">Cost Centre</th>
                  <th className="py-2.5 px-4 font-semibold text-right">Amount (INR)</th>
                </tr>
              </thead>
              <tbody>
                <tr className="border-b border-slate-100">
                  <td className="py-3.5 px-4 text-slate-900 font-medium">{bill.serviceLedger}</td>
                  <td className="py-3.5 px-4 text-slate-600">{bill.programme}</td>
                  <td className="py-3.5 px-4 text-right font-mono font-semibold text-slate-900 tabular-nums">
                    {formatINR(bill.amount, true)}
                  </td>
                </tr>
              </tbody>
              <tfoot className="bg-slate-50">
                <tr className="border-b border-slate-200">
                  <td colSpan={2} className="py-2.5 px-4 text-right font-medium text-slate-600">
                    Total Fee Billed
                  </td>
                  <td className="py-2.5 px-4 text-right font-mono font-semibold text-slate-900 tabular-nums">
                    {formatINR(bill.amount, true)}
                  </td>
                </tr>
                <tr className="border-b border-slate-200">
                  <td colSpan={2} className="py-2.5 px-4 text-right font-medium text-slate-600">
                    Amount Received to Date
                  </td>
                  <td className="py-2.5 px-4 text-right font-mono text-emerald-700 tabular-nums">
                    {formatINR(receivedAgainstBill, true)}
                  </td>
                </tr>
                <tr>
                  <td colSpan={2} className="py-2.5 px-4 text-right font-semibold text-slate-900">
                    Balance Receivable
                  </td>
                  <td className="py-2.5 px-4 text-right font-mono font-bold text-[#0F2647] tabular-nums">
                    {formatINR(balance, true)}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>

          {bill.notes && (
            <div className="text-xs text-slate-600 border-t border-slate-200 pt-4">
              <span className="font-semibold text-slate-700">Narration: </span>
              {bill.notes}
            </div>
          )}

          <div className="flex items-end justify-between pt-6 border-t border-slate-200 text-xs text-slate-500">
            <div>
              <p>Accounting Treatment: Dr. {bill.studentLedger} / Cr. {bill.serviceLedger}</p>
              <p className="mt-1">Illustrative MBA Finance Academic Prototype · Not a live tax document</p>
            </div>
            <div className="text-right">
              <div className="w-36 border-b border-slate-300 mb-1 h-6" />
              <p className="font-medium text-slate-700">Authorised Signatory</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

interface ReceiptModalProps {
  receipt: FeeReceipt;
  billAmount?: number;
  totalReceivedForBill?: number;
  onClose: () => void;
}

export function PrintableReceiptModal({
  receipt,
  billAmount,
  totalReceivedForBill,
  onClose,
}: ReceiptModalProps) {
  const remaining =
    billAmount !== undefined && totalReceivedForBill !== undefined
      ? Math.max(0, billAmount - totalReceivedForBill)
      : undefined;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label="Fee Receipt Voucher"
    >
      <div className="bg-white border border-slate-200 rounded-lg max-w-2xl w-full shadow-xl overflow-hidden print-sheet">
        <div className="no-print flex items-center justify-between px-6 py-4 bg-slate-50 border-b border-slate-200">
          <div>
            <h3 className="text-sm font-semibold text-slate-900">Fee Receipt Voucher Preview</h3>
            <p className="text-xs text-slate-500">
              Receipt Voucher · {receipt.receiptNumber}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-white bg-[#1B3A6B] rounded-md hover:bg-[#142D54] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              Print Receipt
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-2 text-slate-500 hover:text-slate-900 rounded-md hover:bg-slate-200/60 transition-colors cursor-pointer"
              aria-label="Close receipt preview"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="p-8 space-y-6 bg-white">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 pb-6">
            <div>
              <p className="text-lg font-bold tracking-tight text-[#0F2647]">ORANE | FINANCE DESK</p>
              <p className="text-xs text-slate-600 mt-1">
                Orane International — Fee Receipt Acknowledgement
              </p>
              <p className="text-xs text-slate-500">
                Dehradun Campus · Illustrative Academic Accounting Prototype
              </p>
            </div>
            <div className="text-left sm:text-right">
              <p className="text-xs font-semibold text-slate-500">RECEIPT VOUCHER</p>
              <p className="text-base font-mono font-semibold text-slate-900 mt-0.5">
                {receipt.receiptNumber}
              </p>
              <p className="text-xs text-slate-500 mt-1 tabular-nums">
                Date: {formatDisplayDate(receipt.receiptDate)}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 text-xs">
            <div className="space-y-1.5">
              <p className="font-semibold text-slate-500">Received With Thanks From</p>
              <p className="text-sm font-semibold text-slate-900">{receipt.studentName}</p>
              <p className="text-slate-600 font-mono">{receipt.studentLedger}</p>
            </div>
            <div className="space-y-1.5 sm:text-right">
              <p className="font-semibold text-slate-500">Settlement Details</p>
              <p className="text-slate-700">Mode: {receipt.paymentMode}</p>
              <p className="text-slate-700 font-mono">Account: {receipt.cashBankLedger}</p>
            </div>
          </div>

          <div className="border border-slate-200 rounded-md overflow-hidden">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-600">
                  <th className="py-2.5 px-4 font-semibold">Particulars / Bill Reference</th>
                  <th className="py-2.5 px-4 font-semibold">Adjustment Type</th>
                  <th className="py-2.5 px-4 font-semibold text-right">Amount Received (INR)</th>
                </tr>
              </thead>
              <tbody>
                <tr className="border-b border-slate-100">
                  <td className="py-3.5 px-4 text-slate-900 font-medium font-mono">
                    Agst Ref: {receipt.againstInvoiceNumber}
                  </td>
                  <td className="py-3.5 px-4 text-slate-600">Bill-wise Fee Receipt</td>
                  <td className="py-3.5 px-4 text-right font-mono font-bold text-slate-900 tabular-nums">
                    {formatINR(receipt.amount, true)}
                  </td>
                </tr>
              </tbody>
              {billAmount !== undefined && remaining !== undefined && (
                <tfoot className="bg-slate-50">
                  <tr className="border-b border-slate-200">
                    <td colSpan={2} className="py-2 px-4 text-right text-slate-600">
                      Original Invoice Billed Amount
                    </td>
                    <td className="py-2 px-4 text-right font-mono text-slate-800 tabular-nums">
                      {formatINR(billAmount, true)}
                    </td>
                  </tr>
                  <tr>
                    <td colSpan={2} className="py-2.5 px-4 text-right font-semibold text-slate-900">
                      Remaining Balance on {receipt.againstInvoiceNumber}
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono font-bold text-[#0F2647] tabular-nums">
                      {formatINR(remaining, true)}
                    </td>
                  </tr>
                </tfoot>
              )}
            </table>
          </div>

          {receipt.notes && (
            <div className="text-xs text-slate-600 border-t border-slate-200 pt-4">
              <span className="font-semibold text-slate-700">Narration: </span>
              {receipt.notes}
            </div>
          )}

          <div className="flex items-end justify-between pt-6 border-t border-slate-200 text-xs text-slate-500">
            <div>
              <p>
                Accounting Entry: Dr. {receipt.cashBankLedger} / Cr. {receipt.studentLedger}
              </p>
              <p className="mt-1">Illustrative MBA Finance Academic Prototype · Subject to Realisation</p>
            </div>
            <div className="text-right">
              <div className="w-36 border-b border-slate-300 mb-1 h-6" />
              <p className="font-medium text-slate-700">Cashier / Accounts Executive</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
