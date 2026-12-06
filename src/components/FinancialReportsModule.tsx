import { useMemo, useState } from 'react';
import { Download, Printer } from 'lucide-react';
import { useAccounting } from '../context/AccountingContext';
import { EXPENSE_CATEGORIES, PROGRAMMES } from '../data/seedData';
import { deriveFinancials } from '../utils/accounting';
import { exportToCSV, formatDisplayDate, formatINR } from '../utils/format';

type ReportTab =
  | 'pnl'
  | 'balance-sheet'
  | 'trial-balance'
  | 'cash-bank'
  | 'receivables'
  | 'payables'
  | 'receipts-payments'
  | 'cost-centre';

const REPORT_TABS: { id: ReportTab; label: string }[] = [
  { id: 'pnl', label: 'Profit & Loss' },
  { id: 'balance-sheet', label: 'Balance Sheet' },
  { id: 'trial-balance', label: 'Trial Balance' },
  { id: 'cash-bank', label: 'Cash & Bank Book' },
  { id: 'receivables', label: 'Receivables' },
  { id: 'payables', label: 'Payables' },
  { id: 'receipts-payments', label: 'Receipts & Payments' },
  { id: 'cost-centre', label: 'Cost Centre Report' },
];

export function FinancialReportsModule() {
  const { state } = useAccounting();
  const [activeReport, setActiveReport] = useState<ReportTab>('pnl');
  const [fromDate, setFromDate] = useState('2026-11-01');
  const [toDate, setToDate] = useState('2026-12-31');

  const periodState = useMemo(() => {
    const inRange = (d: string) => (!fromDate || d >= fromDate) && (!toDate || d <= toDate);
    return {
      ...state,
      feeBills: state.feeBills.filter((b) => inRange(b.invoiceDate)),
      feeReceipts: state.feeReceipts.filter((r) => inRange(r.receiptDate)),
      expenses: state.expenses.filter((e) => inRange(e.paymentDate)),
    };
  }, [state, fromDate, toDate]);

  const periodDerived = useMemo(() => deriveFinancials(periodState), [periodState]);

  const totalIncome = periodDerived.totalBilled + periodDerived.otherIncome;
  const advanceFromStudents = Math.max(
    0,
    periodDerived.totalReceived - periodDerived.totalBilled
  );

  // Trial Balance rows (double-entry guaranteed balanced under any date range)
  const trialBalanceRows = useMemo(() => {
    const rows: { ledger: string; group: string; debit: number; credit: number }[] = [
      {
        ledger: 'Capital & Institute Reserve',
        group: 'Capital Account',
        debit: 0,
        credit: periodState.openingCapital,
      },
      {
        ledger: 'Studio & Training Equipment (Opening)',
        group: 'Fixed Assets',
        debit: periodState.openingFixedAssets,
        credit: 0,
      },
      {
        ledger: 'HDFC Bank - Current A/c',
        group: 'Bank Accounts',
        debit: Math.max(0, periodDerived.closingBank),
        credit: periodDerived.closingBank < 0 ? Math.abs(periodDerived.closingBank) : 0,
      },
      {
        ledger: 'Cash-in-Hand',
        group: 'Cash-in-Hand',
        debit: Math.max(0, periodDerived.closingCash),
        credit: periodDerived.closingCash < 0 ? Math.abs(periodDerived.closingCash) : 0,
      },
      {
        ledger: 'Student Fee Receivables (Sundry Debtors)',
        group: 'Current Assets',
        debit: periodDerived.totalOutstanding,
        credit: advanceFromStudents,
      },
      {
        ledger: 'Course Fee Income (Service Sales)',
        group: 'Direct Incomes',
        debit: 0,
        credit: periodDerived.totalBilled,
      },
      {
        ledger: 'Other Income Recognised',
        group: 'Indirect Incomes',
        debit: 0,
        credit: periodDerived.otherIncome,
      },
      ...periodDerived.expenseByCategory.map((e) => ({
        ledger: e.ledger,
        group: 'Indirect Expenses',
        debit: e.amount,
        credit: 0,
      })),
    ];

    const totalDebit = rows.reduce((s, r) => s + r.debit, 0);
    const totalCredit = rows.reduce((s, r) => s + r.credit, 0);
    return { rows, totalDebit, totalCredit };
  }, [periodState, periodDerived, advanceFromStudents]);

  // Cash & Bank ledger voucher movements for Cash & Bank Book detail table
  const cashBankEntries = useMemo(() => {
    const entries: {
      date: string;
      voucher: string;
      party: string;
      ledger: string;
      inflow: number;
      outflow: number;
    }[] = [];

    for (const r of periodState.feeReceipts) {
      if (!r.isBatchSummary) {
        entries.push({
          date: r.receiptDate,
          voucher: r.receiptNumber,
          party: r.studentName,
          ledger: r.cashBankLedger,
          inflow: r.amount,
          outflow: 0,
        });
      }
    }

    for (const e of periodState.expenses) {
      entries.push({
        date: e.paymentDate,
        voucher: e.voucherNumber,
        party: e.payeeName,
        ledger: e.cashBankLedger,
        inflow: 0,
        outflow: e.amount,
      });
    }

    return entries.sort((a, b) => b.date.localeCompare(a.date));
  }, [periodState]);

  const handleExportCSV = () => {
    const dateSuffix = `${fromDate}_to_${toDate}`;
    if (activeReport === 'pnl') {
      exportToCSV(
        `Orane_Profit_And_Loss_${dateSuffix}.csv`,
        ['Particulars', 'Classification', 'Amount (INR)'],
        [
          ['Course Fee Income (Accrual)', 'Direct Income', periodDerived.totalBilled],
          ['Other Income Recognised', 'Indirect Income', periodDerived.otherIncome],
          ['Total Income', 'Summary', totalIncome],
          ...periodDerived.expenseByCategory.map((e) => [e.ledger, 'Operating Expense', e.amount]),
          ['Total Expenses', 'Summary', periodDerived.totalExpenses],
          ['Operating Surplus (Net Profit)', 'Net Result', periodDerived.operatingSurplus],
        ]
      );
      return;
    }

    if (activeReport === 'balance-sheet') {
      const totalAssets =
        periodState.openingFixedAssets +
        periodDerived.totalOutstanding +
        periodDerived.closingBank +
        periodDerived.closingCash;
      exportToCSV(
        `Orane_Balance_Sheet_${dateSuffix}.csv`,
        ['Side', 'Ledger / Group', 'Amount (INR)'],
        [
          ['Liabilities & Capital', 'Capital & Institute Reserve', periodState.openingCapital],
          ['Liabilities & Capital', 'Operating Surplus (P&L)', periodDerived.operatingSurplus],
          ['Liabilities & Capital', 'Advance Receipts / Unbilled Collections', advanceFromStudents],
          ['Liabilities & Capital', 'Sundry Creditors (Payables)', 0],
          [
            'Liabilities & Capital',
            'Total Liabilities',
            periodState.openingCapital + periodDerived.operatingSurplus + advanceFromStudents,
          ],
          ['Assets', 'Studio & Training Equipment (Illustrative Opening)', periodState.openingFixedAssets],
          ['Assets', 'Student Fee Receivables (Sundry Debtors)', periodDerived.totalOutstanding],
          ['Assets', 'HDFC Bank - Current A/c', periodDerived.closingBank],
          ['Assets', 'Cash-in-Hand', periodDerived.closingCash],
          ['Assets', 'Total Assets', totalAssets],
        ]
      );
      return;
    }

    if (activeReport === 'trial-balance') {
      exportToCSV(
        `Orane_Trial_Balance_${dateSuffix}.csv`,
        ['Ledger Account', 'Under Group', 'Debit (INR)', 'Credit (INR)'],
        [
          ...trialBalanceRows.rows.map((r) => [r.ledger, r.group, r.debit, r.credit]),
          ['Grand Total', '', trialBalanceRows.totalDebit, trialBalanceRows.totalCredit],
        ]
      );
      return;
    }

    if (activeReport === 'cash-bank') {
      exportToCSV(
        `Orane_Cash_Bank_Book_${dateSuffix}.csv`,
        ['Account Ledger', 'Opening Balance', 'Inflows', 'Outflows', 'Closing Balance'],
        [
          [
            'HDFC Bank - Current A/c',
            periodState.openingBankBalance,
            periodDerived.bankInflows,
            periodDerived.bankOutflows,
            periodDerived.closingBank,
          ],
          [
            'Cash-in-Hand',
            periodState.openingCashBalance,
            periodDerived.cashInflows,
            periodDerived.cashOutflows,
            periodDerived.closingCash,
          ],
        ]
      );
      return;
    }

    if (activeReport === 'receivables') {
      exportToCSV(
        `Orane_Receivables_Report_${dateSuffix}.csv`,
        ['Student Name', 'Programme', 'Invoices', 'Billed (INR)', 'Received (INR)', 'Outstanding (INR)', 'Due Date', 'Status'],
        periodDerived.studentOutstanding.map((s) => [
          s.studentName,
          s.programme,
          s.invoiceNumbers.join('; '),
          s.totalBilled,
          s.totalReceived,
          s.outstanding,
          s.nearestDueDate,
          s.status,
        ])
      );
      return;
    }

    if (activeReport === 'payables') {
      exportToCSV(
        `Orane_Payables_Report_${dateSuffix}.csv`,
        ['Supplier / Payee', 'Expense Category', 'Voucher Ref', 'Status', 'Unpaid Balance (INR)'],
        [['No unpaid supplier bills recorded (all Payment Vouchers settled via Cash/Bank)', '-', '-', 'Settled', 0]]
      );
      return;
    }

    if (activeReport === 'receipts-payments') {
      exportToCSV(
        `Orane_Receipts_And_Payments_${dateSuffix}.csv`,
        ['Flow Type', 'Particulars', 'Amount (INR)'],
        [
          ['Opening Balance', 'Opening Cash & Bank', periodState.openingBankBalance + periodState.openingCashBalance],
          ['Receipt', 'Course Fee Collections', periodDerived.totalReceived],
          ['Receipt', 'Other Income Recognised', periodDerived.otherIncome],
          ...periodDerived.expenseByCategory.map((e) => ['Payment', e.ledger, e.amount]),
          ['Closing Balance', 'Closing Cash & Bank', periodDerived.closingCashAndBank],
        ]
      );
      return;
    }

    if (activeReport === 'cost-centre') {
      exportToCSV(
        `Orane_Cost_Centre_Report_${dateSuffix}.csv`,
        ['Programme / Cost Centre', 'Fees Billed (INR)', 'Fees Collected (INR)', 'Expenses (INR)', 'Net Contribution (INR)', 'Expense Share (%)'],
        periodDerived.costCentreSummary.map((c) => [
          c.programme,
          c.billedRevenue,
          c.collectedRevenue,
          c.totalExpenses,
          c.netContribution,
          c.expenseSharePct.toFixed(2),
        ])
      );
    }
  };

  const totalAssets =
    periodState.openingFixedAssets +
    periodDerived.totalOutstanding +
    periodDerived.closingBank +
    periodDerived.closingCash;
  const totalLiabilities =
    periodState.openingCapital + periodDerived.operatingSurplus + advanceFromStudents;

  return (
    <div className="space-y-6">
      {/* Report Selector & Date Filter Bar */}
      <section className="no-print bg-white border border-slate-200 rounded-lg p-6 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-200 pb-4">
          <div>
            <h2 className="text-lg font-semibold text-[#0F2647]">
              Financial Accounting Reports
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              TallyPrime-aligned statutory and management statements derived from recorded vouchers
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="flex items-center gap-1.5 text-xs">
              <label htmlFor="rep-from" className="text-slate-600 font-medium">
                From:
              </label>
              <input
                id="rep-from"
                type="date"
                value={fromDate}
                onChange={(e) => setFromDate(e.target.value)}
                className="px-2.5 py-1.5 border border-slate-300 rounded-md text-xs bg-white"
              />
            </div>
            <div className="flex items-center gap-1.5 text-xs">
              <label htmlFor="rep-to" className="text-slate-600 font-medium">
                To:
              </label>
              <input
                id="rep-to"
                type="date"
                value={toDate}
                onChange={(e) => setToDate(e.target.value)}
                className="px-2.5 py-1.5 border border-slate-300 rounded-md text-xs bg-white"
              />
            </div>
            {(fromDate !== '2026-11-01' || toDate !== '2026-12-31') && (
              <button
                type="button"
                onClick={() => {
                  setFromDate('2026-11-01');
                  setToDate('2026-12-31');
                }}
                className="px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 underline cursor-pointer"
              >
                Reset Dates
              </button>
            )}
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              Print
            </button>
            <button
              type="button"
              onClick={handleExportCSV}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#1B3A6B] rounded-md hover:bg-[#142D54] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              Export CSV
            </button>
          </div>
        </div>

        {/* Report Navigation Tabs */}
        <div className="flex flex-wrap items-center gap-1.5 bg-slate-100 p-1.5 rounded-md">
          {REPORT_TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveReport(tab.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeReport === tab.id
                  ? 'bg-white text-[#0F2647] font-semibold shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Summary Cards for Active Period */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="p-4 bg-slate-50 border border-slate-200 rounded-md">
            <p className="text-xs text-slate-500">Period Total Income</p>
            <p className="mt-1 text-lg font-bold font-mono text-[#0F2647] tabular-nums">
              {formatINR(totalIncome)}
            </p>
          </div>
          <div className="p-4 bg-slate-50 border border-slate-200 rounded-md">
            <p className="text-xs text-slate-500">Period Total Expenses</p>
            <p className="mt-1 text-lg font-bold font-mono text-slate-900 tabular-nums">
              {formatINR(periodDerived.totalExpenses)}
            </p>
          </div>
          <div className="p-4 bg-slate-50 border border-slate-200 rounded-md">
            <p className="text-xs text-slate-500">Net Operating Surplus</p>
            <p className="mt-1 text-lg font-bold font-mono text-emerald-700 tabular-nums">
              {formatINR(periodDerived.operatingSurplus)}
            </p>
          </div>
          <div className="p-4 bg-slate-50 border border-slate-200 rounded-md">
            <p className="text-xs text-slate-500">Closing Cash & Bank</p>
            <p className="mt-1 text-lg font-bold font-mono text-[#1B3A6B] tabular-nums">
              {formatINR(periodDerived.closingCashAndBank)}
            </p>
          </div>
        </div>
      </section>

      {/* Active Report Sheet */}
      <section className="bg-white border border-slate-200 rounded-lg p-6 print-sheet">
        {/* 1. PROFIT AND LOSS ACCOUNT */}
        {activeReport === 'pnl' && (
          <div className="space-y-4">
            <div className="border-b border-slate-200 pb-3">
              <h3 className="text-base font-semibold text-[#0F2647]">
                Profit and Loss Account (Accrual Basis)
              </h3>
              <p className="text-xs text-slate-500">
                Period: {formatDisplayDate(fromDate)} to {formatDisplayDate(toDate)} · Illustrative Academic Figures
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="border border-slate-200 rounded-md overflow-hidden">
                <div className="bg-slate-50 px-4 py-2.5 border-b border-slate-200 flex justify-between text-xs font-semibold text-slate-700">
                  <span>Expenditure (Dr.)</span>
                  <span>Amount (INR)</span>
                </div>
                <div className="divide-y divide-slate-100 text-xs">
                  {periodDerived.expenseByCategory.map((e) => (
                    <div key={e.category} className="px-4 py-3 flex justify-between">
                      <span className="text-slate-700">{e.ledger}</span>
                      <span className="font-mono text-slate-900 tabular-nums">
                        {formatINR(e.amount)}
                      </span>
                    </div>
                  ))}
                  {periodDerived.operatingSurplus >= 0 && (
                    <div className="px-4 py-3 flex justify-between bg-emerald-50/50 font-semibold text-emerald-800">
                      <span>Net Operating Surplus (Profit)</span>
                      <span className="font-mono tabular-nums">
                        {formatINR(periodDerived.operatingSurplus)}
                      </span>
                    </div>
                  )}
                  <div className="px-4 py-3 flex justify-between bg-slate-50 font-bold text-slate-900 border-t border-slate-200">
                    <span>Total</span>
                    <span className="font-mono tabular-nums">
                      {formatINR(
                        periodDerived.totalExpenses + Math.max(0, periodDerived.operatingSurplus)
                      )}
                    </span>
                  </div>
                </div>
              </div>

              <div className="border border-slate-200 rounded-md overflow-hidden">
                <div className="bg-slate-50 px-4 py-2.5 border-b border-slate-200 flex justify-between text-xs font-semibold text-slate-700">
                  <span>Income (Cr.)</span>
                  <span>Amount (INR)</span>
                </div>
                <div className="divide-y divide-slate-100 text-xs">
                  <div className="px-4 py-3 flex justify-between">
                    <span className="text-slate-700">Course Fee Income (Service Sales Vouchers)</span>
                    <span className="font-mono text-slate-900 tabular-nums">
                      {formatINR(periodDerived.totalBilled)}
                    </span>
                  </div>
                  <div className="px-4 py-3 flex justify-between">
                    <span className="text-slate-700">
                      Other Income Recognised (Illustrative Baseline)
                    </span>
                    <span className="font-mono text-slate-900 tabular-nums">
                      {formatINR(periodDerived.otherIncome)}
                    </span>
                  </div>
                  {periodDerived.operatingSurplus < 0 && (
                    <div className="px-4 py-3 flex justify-between bg-red-50/50 font-semibold text-red-800">
                      <span>Net Operating Deficit</span>
                      <span className="font-mono tabular-nums">
                        {formatINR(Math.abs(periodDerived.operatingSurplus))}
                      </span>
                    </div>
                  )}
                  <div className="px-4 py-3 flex justify-between bg-slate-50 font-bold text-slate-900 border-t border-slate-200">
                    <span>Total</span>
                    <span className="font-mono tabular-nums">
                      {formatINR(
                        totalIncome +
                          (periodDerived.operatingSurplus < 0
                            ? Math.abs(periodDerived.operatingSurplus)
                            : 0)
                      )}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* 2. BALANCE SHEET */}
        {activeReport === 'balance-sheet' && (
          <div className="space-y-4">
            <div className="border-b border-slate-200 pb-3">
              <h3 className="text-base font-semibold text-[#0F2647]">
                Balance Sheet (As at {formatDisplayDate(toDate)})
              </h3>
              <p className="text-xs text-slate-500">
                Includes illustrative academic opening balances (Capital {formatINR(periodState.openingCapital)}, Equipment {formatINR(periodState.openingFixedAssets)}, Opening Cash/Bank {formatINR(periodState.openingBankBalance + periodState.openingCashBalance)})
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="border border-slate-200 rounded-md overflow-hidden">
                <div className="bg-slate-50 px-4 py-2.5 border-b border-slate-200 flex justify-between text-xs font-semibold text-slate-700">
                  <span>Capital & Liabilities</span>
                  <span>Amount (INR)</span>
                </div>
                <div className="divide-y divide-slate-100 text-xs">
                  <div className="px-4 py-3 flex justify-between">
                    <span className="text-slate-700">Capital & Institute Reserve (Opening)</span>
                    <span className="font-mono text-slate-900 tabular-nums">
                      {formatINR(periodState.openingCapital)}
                    </span>
                  </div>
                  <div className="px-4 py-3 flex justify-between">
                    <span className="text-slate-700">Add: Current Period Operating Surplus</span>
                    <span className="font-mono text-emerald-700 tabular-nums">
                      {formatINR(periodDerived.operatingSurplus)}
                    </span>
                  </div>
                  {advanceFromStudents > 0 && (
                    <div className="px-4 py-3 flex justify-between">
                      <span className="text-slate-700">Advance Receipts / Unbilled Collections</span>
                      <span className="font-mono text-slate-900 tabular-nums">
                        {formatINR(advanceFromStudents)}
                      </span>
                    </div>
                  )}
                  <div className="px-4 py-3 flex justify-between">
                    <span className="text-slate-700">Sundry Creditors (Unpaid Payables)</span>
                    <span className="font-mono text-slate-900 tabular-nums">{formatINR(0)}</span>
                  </div>
                  <div className="px-4 py-3 flex justify-between bg-slate-50 font-bold text-slate-900 border-t border-slate-200">
                    <span>Total Liabilities</span>
                    <span className="font-mono tabular-nums">{formatINR(totalLiabilities)}</span>
                  </div>
                </div>
              </div>

              <div className="border border-slate-200 rounded-md overflow-hidden">
                <div className="bg-slate-50 px-4 py-2.5 border-b border-slate-200 flex justify-between text-xs font-semibold text-slate-700">
                  <span>Assets</span>
                  <span>Amount (INR)</span>
                </div>
                <div className="divide-y divide-slate-100 text-xs">
                  <div className="px-4 py-3 flex justify-between">
                    <span className="text-slate-700">Studio & Training Equipment (Opening)</span>
                    <span className="font-mono text-slate-900 tabular-nums">
                      {formatINR(periodState.openingFixedAssets)}
                    </span>
                  </div>
                  <div className="px-4 py-3 flex justify-between">
                    <span className="text-slate-700">Student Fee Receivables (Sundry Debtors)</span>
                    <span className="font-mono text-amber-700 tabular-nums">
                      {formatINR(periodDerived.totalOutstanding)}
                    </span>
                  </div>
                  <div className="px-4 py-3 flex justify-between">
                    <span className="text-slate-700">HDFC Bank - Current A/c</span>
                    <span className="font-mono text-slate-900 tabular-nums">
                      {formatINR(periodDerived.closingBank)}
                    </span>
                  </div>
                  <div className="px-4 py-3 flex justify-between">
                    <span className="text-slate-700">Cash-in-Hand</span>
                    <span className="font-mono text-slate-900 tabular-nums">
                      {formatINR(periodDerived.closingCash)}
                    </span>
                  </div>
                  <div className="px-4 py-3 flex justify-between bg-slate-50 font-bold text-slate-900 border-t border-slate-200">
                    <span>Total Assets</span>
                    <span className="font-mono tabular-nums">{formatINR(totalAssets)}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* 3. TRIAL BALANCE */}
        {activeReport === 'trial-balance' && (
          <div className="space-y-4">
            <div className="border-b border-slate-200 pb-3">
              <h3 className="text-base font-semibold text-[#0F2647]">Trial Balance</h3>
              <p className="text-xs text-slate-500">
                Ledger-wise closing debit and credit balances verifying double-entry equality
              </p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 border-y border-slate-200 text-slate-600">
                    <th className="py-2.5 px-4 font-semibold">Ledger Account</th>
                    <th className="py-2.5 px-4 font-semibold">Primary Group</th>
                    <th className="py-2.5 px-4 font-semibold text-right">Debit (INR)</th>
                    <th className="py-2.5 px-4 font-semibold text-right">Credit (INR)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {trialBalanceRows.rows.map((r) => (
                    <tr key={r.ledger} className="hover:bg-slate-50/70">
                      <td className="py-3 px-4 font-medium text-slate-900">{r.ledger}</td>
                      <td className="py-3 px-4 text-slate-600">{r.group}</td>
                      <td className="py-3 px-4 text-right font-mono text-slate-900 tabular-nums">
                        {r.debit > 0 ? formatINR(r.debit) : '—'}
                      </td>
                      <td className="py-3 px-4 text-right font-mono text-slate-900 tabular-nums">
                        {r.credit > 0 ? formatINR(r.credit) : '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot className="bg-slate-50 border-t-2 border-slate-200 font-bold">
                  <tr>
                    <td colSpan={2} className="py-3 px-4 text-slate-900">
                      Grand Total (Balanced)
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-[#0F2647] tabular-nums">
                      {formatINR(trialBalanceRows.totalDebit)}
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-[#0F2647] tabular-nums">
                      {formatINR(trialBalanceRows.totalCredit)}
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </div>
        )}

        {/* 4. CASH AND BANK BOOK */}
        {activeReport === 'cash-bank' && (
          <div className="space-y-6">
            <div className="border-b border-slate-200 pb-3">
              <h3 className="text-base font-semibold text-[#0F2647]">Cash and Bank Book Summary</h3>
              <p className="text-xs text-slate-500">
                Opening balance, period inflows/outflows, and closing liquidity per cash/bank ledger
              </p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 border-y border-slate-200 text-slate-600">
                    <th className="py-2.5 px-4 font-semibold">Cash / Bank Ledger</th>
                    <th className="py-2.5 px-4 font-semibold text-right">Opening Balance</th>
                    <th className="py-2.5 px-4 font-semibold text-right">Total Receipts (Dr.)</th>
                    <th className="py-2.5 px-4 font-semibold text-right">Total Payments (Cr.)</th>
                    <th className="py-2.5 px-4 font-semibold text-right">Closing Balance</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  <tr>
                    <td className="py-3 px-4 font-medium text-slate-900">HDFC Bank - Current A/c</td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums">
                      {formatINR(periodState.openingBankBalance)}
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-emerald-700 tabular-nums">
                      {formatINR(periodDerived.bankInflows)}
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-red-700 tabular-nums">
                      {formatINR(periodDerived.bankOutflows)}
                    </td>
                    <td className="py-3 px-4 text-right font-mono font-bold text-[#0F2647] tabular-nums">
                      {formatINR(periodDerived.closingBank)}
                    </td>
                  </tr>
                  <tr>
                    <td className="py-3 px-4 font-medium text-slate-900">Cash-in-Hand</td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums">
                      {formatINR(periodState.openingCashBalance)}
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-emerald-700 tabular-nums">
                      {formatINR(periodDerived.cashInflows)}
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-red-700 tabular-nums">
                      {formatINR(periodDerived.cashOutflows)}
                    </td>
                    <td className="py-3 px-4 text-right font-mono font-bold text-[#0F2647] tabular-nums">
                      {formatINR(periodDerived.closingCash)}
                    </td>
                  </tr>
                </tbody>
                <tfoot className="bg-slate-50 border-t-2 border-slate-200 font-bold">
                  <tr>
                    <td className="py-3 px-4 text-slate-900">Total Cash & Bank Position</td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums">
                      {formatINR(periodState.openingBankBalance + periodState.openingCashBalance)}
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-emerald-700 tabular-nums">
                      {formatINR(periodDerived.bankInflows + periodDerived.cashInflows)}
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-red-700 tabular-nums">
                      {formatINR(periodDerived.bankOutflows + periodDerived.cashOutflows)}
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-[#0F2647] tabular-nums">
                      {formatINR(periodDerived.closingCashAndBank)}
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>

            <div>
              <h4 className="text-xs font-semibold text-slate-700 mb-2">
                Recorded Cash & Bank Voucher Entries ({cashBankEntries.length})
              </h4>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-50 border-y border-slate-200 text-slate-600">
                      <th className="py-2 px-3 font-semibold">Date</th>
                      <th className="py-2 px-3 font-semibold">Voucher No.</th>
                      <th className="py-2 px-3 font-semibold">Party / Payee</th>
                      <th className="py-2 px-3 font-semibold">Cash / Bank Ledger</th>
                      <th className="py-2 px-3 font-semibold text-right">Receipt (Dr.)</th>
                      <th className="py-2 px-3 font-semibold text-right">Payment (Cr.)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {cashBankEntries.map((item) => (
                      <tr key={item.voucher} className="hover:bg-slate-50/70">
                        <td className="py-2.5 px-3 text-slate-600 tabular-nums whitespace-nowrap">
                          {formatDisplayDate(item.date)}
                        </td>
                        <td className="py-2.5 px-3 font-mono text-[#0F2647] whitespace-nowrap">
                          {item.voucher}
                        </td>
                        <td className="py-2.5 px-3 text-slate-900 font-medium">{item.party}</td>
                        <td className="py-2.5 px-3 font-mono text-slate-600">{item.ledger}</td>
                        <td className="py-2.5 px-3 text-right font-mono text-emerald-700 tabular-nums">
                          {item.inflow > 0 ? formatINR(item.inflow) : '—'}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono text-red-700 tabular-nums">
                          {item.outflow > 0 ? formatINR(item.outflow) : '—'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* 5. RECEIVABLES REPORT */}
        {activeReport === 'receivables' && (
          <div className="space-y-4">
            <div className="border-b border-slate-200 pb-3">
              <h3 className="text-base font-semibold text-[#0F2647]">
                Bill-wise Receivables Report (Sundry Debtors)
              </h3>
              <p className="text-xs text-slate-500">
                Pending fee bills requiring collection follow-up ({formatINR(periodDerived.totalOutstanding)} total receivable)
              </p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 border-y border-slate-200 text-slate-600">
                    <th className="py-2.5 px-4 font-semibold">Invoice Ref</th>
                    <th className="py-2.5 px-4 font-semibold">Student Ledger</th>
                    <th className="py-2.5 px-4 font-semibold">Programme</th>
                    <th className="py-2.5 px-4 font-semibold">Due Date</th>
                    <th className="py-2.5 px-4 font-semibold text-right">Billed</th>
                    <th className="py-2.5 px-4 font-semibold text-right">Adjusted</th>
                    <th className="py-2.5 px-4 font-semibold text-right">Pending</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {periodDerived.billBalances
                    .filter((b) => b.outstandingAmount > 0)
                    .map(({ bill, receivedAmount, outstandingAmount }) => (
                      <tr key={bill.id} className="hover:bg-slate-50/70">
                        <td className="py-3 px-4 font-mono text-[#0F2647] font-semibold">
                          {bill.invoiceNumber}
                        </td>
                        <td className="py-3 px-4 text-slate-900 font-medium">{bill.studentName}</td>
                        <td className="py-3 px-4 text-slate-600">{bill.programme}</td>
                        <td className="py-3 px-4 text-slate-600 tabular-nums">
                          {formatDisplayDate(bill.dueDate)}
                        </td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums">
                          {formatINR(bill.amount)}
                        </td>
                        <td className="py-3 px-4 text-right font-mono text-emerald-700 tabular-nums">
                          {formatINR(receivedAmount)}
                        </td>
                        <td className="py-3 px-4 text-right font-mono font-bold text-amber-700 tabular-nums">
                          {formatINR(outstandingAmount)}
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* 6. PAYABLES REPORT */}
        {activeReport === 'payables' && (
          <div className="space-y-4">
            <div className="border-b border-slate-200 pb-3">
              <h3 className="text-base font-semibold text-[#0F2647]">
                Payables Report (Sundry Creditors)
              </h3>
              <p className="text-xs text-slate-500">
                Demonstration of TallyPrime supplier payables tracking — actual recorded unpaid supplier bills: ₹0
              </p>
            </div>

            <div className="p-4 bg-slate-50 border border-slate-200 rounded-md text-xs text-slate-700 space-y-1">
              <p className="font-semibold text-slate-900">
                Accounting Status: All {periodState.expenses.length} Payment Vouchers are Settled
              </p>
              <p>
                In the current prototype, all operating expenses ({formatINR(periodDerived.totalExpenses)}) were posted directly via Payment Vouchers against Cash/Bank ledgers, resulting in ₹0 unpaid Sundry Creditors. The table below provides a clearly labelled demonstration schedule illustrating how supplier accounts appear when Purchase Vouchers are enabled in TallyPrime.
              </p>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 border-y border-slate-200 text-slate-600">
                    <th className="py-2.5 px-4 font-semibold">Supplier / Creditor Ledger</th>
                    <th className="py-2.5 px-4 font-semibold">Nature of Supply</th>
                    <th className="py-2.5 px-4 font-semibold">Recorded Status</th>
                    <th className="py-2.5 px-4 font-semibold text-right">Paid to Date</th>
                    <th className="py-2.5 px-4 font-semibold text-right">Pending Payable</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {periodState.expenses.slice(0, 6).map((exp) => (
                    <tr key={exp.id}>
                      <td className="py-3 px-4 font-medium text-slate-900">{exp.payeeName}</td>
                      <td className="py-3 px-4 text-slate-600">{exp.category}</td>
                      <td className="py-3 px-4 text-emerald-700 font-medium">
                        Settled ({exp.voucherNumber})
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums">
                        {formatINR(exp.amount)}
                      </td>
                      <td className="py-3 px-4 text-right font-mono font-semibold text-slate-900 tabular-nums">
                        {formatINR(0)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* 7. RECEIPTS AND PAYMENTS REPORT */}
        {activeReport === 'receipts-payments' && (
          <div className="space-y-4">
            <div className="border-b border-slate-200 pb-3">
              <h3 className="text-base font-semibold text-[#0F2647]">
                Receipts and Payments Account (Cash Basis Summary)
              </h3>
              <p className="text-xs text-slate-500">
                Summarises actual cash and bank inflows vs. outflows during the selected period
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="border border-slate-200 rounded-md overflow-hidden">
                <div className="bg-slate-50 px-4 py-2.5 border-b border-slate-200 flex justify-between text-xs font-semibold text-slate-700">
                  <span>Receipts (Cash & Bank Inflows)</span>
                  <span>Amount (INR)</span>
                </div>
                <div className="divide-y divide-slate-100 text-xs">
                  <div className="px-4 py-3 flex justify-between">
                    <span className="text-slate-700">Opening Cash & Bank Balances</span>
                    <span className="font-mono tabular-nums">
                      {formatINR(periodState.openingBankBalance + periodState.openingCashBalance)}
                    </span>
                  </div>
                  <div className="px-4 py-3 flex justify-between">
                    <span className="text-slate-700">Course Fee Receipts Collected</span>
                    <span className="font-mono text-emerald-700 tabular-nums">
                      {formatINR(periodDerived.totalReceived)}
                    </span>
                  </div>
                  <div className="px-4 py-3 flex justify-between">
                    <span className="text-slate-700">Other Income Receipts</span>
                    <span className="font-mono text-emerald-700 tabular-nums">
                      {formatINR(periodDerived.otherIncome)}
                    </span>
                  </div>
                  <div className="px-4 py-3 flex justify-between bg-slate-50 font-bold text-slate-900 border-t border-slate-200">
                    <span>Total Cash Inflow Pool</span>
                    <span className="font-mono tabular-nums">
                      {formatINR(
                        periodState.openingBankBalance +
                          periodState.openingCashBalance +
                          periodDerived.totalReceived +
                          periodDerived.otherIncome
                      )}
                    </span>
                  </div>
                </div>
              </div>

              <div className="border border-slate-200 rounded-md overflow-hidden">
                <div className="bg-slate-50 px-4 py-2.5 border-b border-slate-200 flex justify-between text-xs font-semibold text-slate-700">
                  <span>Payments (Cash & Bank Outflows)</span>
                  <span>Amount (INR)</span>
                </div>
                <div className="divide-y divide-slate-100 text-xs">
                  {EXPENSE_CATEGORIES.map(({ category, ledger }) => {
                    const amt =
                      periodDerived.expenseByCategory.find((c) => c.category === category)?.amount ??
                      0;
                    return (
                      <div key={category} className="px-4 py-3 flex justify-between">
                        <span className="text-slate-700">{ledger}</span>
                        <span className="font-mono text-slate-900 tabular-nums">
                          {formatINR(amt)}
                        </span>
                      </div>
                    );
                  })}
                  <div className="px-4 py-3 flex justify-between font-semibold text-[#0F2647] bg-slate-50/50">
                    <span>Closing Cash & Bank Balances</span>
                    <span className="font-mono tabular-nums">
                      {formatINR(periodDerived.closingCashAndBank)}
                    </span>
                  </div>
                  <div className="px-4 py-3 flex justify-between bg-slate-50 font-bold text-slate-900 border-t border-slate-200">
                    <span>Total Outflows & Closing Balance</span>
                    <span className="font-mono tabular-nums">
                      {formatINR(periodDerived.totalExpenses + periodDerived.closingCashAndBank)}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* 8. COST CENTRE REPORT */}
        {activeReport === 'cost-centre' && (
          <div className="space-y-4">
            <div className="border-b border-slate-200 pb-3">
              <h3 className="text-base font-semibold text-[#0F2647]">
                Programme Cost Centre Summary Report
              </h3>
              <p className="text-xs text-slate-500">
                Programme-wise fee revenue billed, collections, allocated expenses, and net contribution
              </p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 border-y border-slate-200 text-slate-600">
                    <th className="py-2.5 px-4 font-semibold">Programme Cost Centre</th>
                    <th className="py-2.5 px-4 font-semibold text-right">Fees Billed</th>
                    <th className="py-2.5 px-4 font-semibold text-right">Fees Collected</th>
                    <th className="py-2.5 px-4 font-semibold text-right">Allocated Expenses</th>
                    <th className="py-2.5 px-4 font-semibold text-right">Expense Share</th>
                    <th className="py-2.5 px-4 font-semibold text-right">Net Contribution</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {PROGRAMMES.map(({ name }) => {
                    const row = periodDerived.costCentreSummary.find((c) => c.programme === name)!;
                    return (
                      <tr key={name} className="hover:bg-slate-50/70">
                        <td className="py-3 px-4 font-semibold text-slate-900">{name}</td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums">
                          {formatINR(row.billedRevenue)}
                        </td>
                        <td className="py-3 px-4 text-right font-mono text-emerald-700 tabular-nums">
                          {formatINR(row.collectedRevenue)}
                        </td>
                        <td className="py-3 px-4 text-right font-mono text-slate-900 tabular-nums">
                          {formatINR(row.totalExpenses)}
                        </td>
                        <td className="py-3 px-4 text-right font-mono text-slate-600 tabular-nums">
                          {row.expenseSharePct.toFixed(1)}%
                        </td>
                        <td className="py-3 px-4 text-right font-mono font-bold text-[#0F2647] tabular-nums">
                          {formatINR(row.netContribution)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
