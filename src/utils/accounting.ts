import {
  AccountingState,
  ExpenseCategory,
  FeeBill,
  ProgrammeName,
  TransactionRecord,
} from '../types/accounting';
import { EXPENSE_CATEGORIES, PROGRAMMES } from '../data/seedData';

export interface BillBalance {
  bill: FeeBill;
  receivedAmount: number;
  outstandingAmount: number;
  status: 'Paid' | 'Partially Paid' | 'Unpaid';
}

export interface StudentOutstandingRow {
  studentId: string;
  studentName: string;
  studentLedger: string;
  programme: ProgrammeName;
  totalBilled: number;
  totalReceived: number;
  outstanding: number;
  nearestDueDate: string;
  status: 'Paid' | 'Partially Paid' | 'Unpaid';
  invoiceNumbers: string[];
  isBatchSummary?: boolean;
}

export interface DerivedFinancials {
  totalBilled: number;
  totalReceived: number;
  totalOutstanding: number;
  collectionPercentage: number;
  otherIncome: number;
  totalExpenses: number;
  operatingSurplus: number;
  bankInflows: number;
  bankOutflows: number;
  closingBank: number;
  cashInflows: number;
  cashOutflows: number;
  closingCash: number;
  closingCashAndBank: number;
  expenseByCategory: { category: ExpenseCategory; ledger: string; amount: number }[];
  costCentreSummary: {
    programme: ProgrammeName;
    billedRevenue: number;
    collectedRevenue: number;
    totalExpenses: number;
    netContribution: number;
    expenseSharePct: number;
  }[];
  billBalances: BillBalance[];
  studentOutstanding: StudentOutstandingRow[];
  transactions: TransactionRecord[];
}

export function deriveFinancials(state: AccountingState): DerivedFinancials {
  const totalBilled = state.feeBills.reduce((sum, b) => sum + b.amount, 0);
  const totalReceived = state.feeReceipts.reduce((sum, r) => sum + r.amount, 0);
  const totalOutstanding = Math.max(0, totalBilled - totalReceived);
  const collectionPercentage = totalBilled > 0 ? (totalReceived / totalBilled) * 100 : 0;

  const totalExpenses = state.expenses.reduce((sum, e) => sum + e.amount, 0);
  const operatingSurplus = totalBilled + state.otherIncome - totalExpenses;

  // Cash & Bank Movement
  const bankReceipts = state.feeReceipts
    .filter((r) => r.cashBankLedger === 'HDFC Bank - Current A/c')
    .reduce((sum, r) => sum + r.amount, 0);
  const cashReceipts = state.feeReceipts
    .filter((r) => r.cashBankLedger === 'Cash-in-Hand')
    .reduce((sum, r) => sum + r.amount, 0);

  const bankOutflows = state.expenses
    .filter((e) => e.cashBankLedger === 'HDFC Bank - Current A/c')
    .reduce((sum, e) => sum + e.amount, 0);
  const cashOutflows = state.expenses
    .filter((e) => e.cashBankLedger === 'Cash-in-Hand')
    .reduce((sum, e) => sum + e.amount, 0);

  const bankInflows = bankReceipts + state.otherIncome;
  const cashInflows = cashReceipts;

  const closingBank = state.openingBankBalance + bankInflows - bankOutflows;
  const closingCash = state.openingCashBalance + cashInflows - cashOutflows;
  const closingCashAndBank = closingBank + closingCash;

  // Expense breakdown by category
  const expenseByCategory = EXPENSE_CATEGORIES.map(({ category, ledger }) => {
    const amount = state.expenses
      .filter((e) => e.category === category)
      .reduce((sum, e) => sum + e.amount, 0);
    return { category, ledger, amount };
  });

  // Bill-wise outstanding calculations
  const receiptSumByInvoice = new Map<string, number>();
  for (const r of state.feeReceipts) {
    receiptSumByInvoice.set(
      r.againstInvoiceNumber,
      (receiptSumByInvoice.get(r.againstInvoiceNumber) ?? 0) + r.amount
    );
  }

  const billBalances: BillBalance[] = state.feeBills.map((bill) => {
    const receivedAmount = receiptSumByInvoice.get(bill.invoiceNumber) ?? 0;
    const outstandingAmount = Math.max(0, bill.amount - receivedAmount);
    let status: 'Paid' | 'Partially Paid' | 'Unpaid' = 'Unpaid';
    if (outstandingAmount === 0 && bill.amount > 0) {
      status = 'Paid';
    } else if (receivedAmount > 0) {
      status = 'Partially Paid';
    }
    return { bill, receivedAmount, outstandingAmount, status };
  });

  // Student-wise outstanding register (aggregated per student ledger)
  const studentMap = new Map<string, StudentOutstandingRow>();
  for (const { bill, receivedAmount, outstandingAmount } of billBalances) {
    const key = bill.isBatchSummary ? `batch-${bill.programme}` : bill.studentLedger;
    const existing = studentMap.get(key);
    if (!existing) {
      studentMap.set(key, {
        studentId: bill.studentId,
        studentName: bill.studentName,
        studentLedger: bill.studentLedger,
        programme: bill.programme,
        totalBilled: bill.amount,
        totalReceived: receivedAmount,
        outstanding: outstandingAmount,
        nearestDueDate: outstandingAmount > 0 ? bill.dueDate : 'Paid',
        status:
          outstandingAmount === 0 ? 'Paid' : receivedAmount > 0 ? 'Partially Paid' : 'Unpaid',
        invoiceNumbers: [bill.invoiceNumber],
        isBatchSummary: bill.isBatchSummary,
      });
    } else {
      existing.totalBilled += bill.amount;
      existing.totalReceived += receivedAmount;
      existing.outstanding = Math.max(0, existing.totalBilled - existing.totalReceived);
      existing.invoiceNumbers.push(bill.invoiceNumber);
      if (outstandingAmount > 0) {
        if (existing.nearestDueDate === 'Paid' || bill.dueDate < existing.nearestDueDate) {
          existing.nearestDueDate = bill.dueDate;
        }
      }
      existing.status =
        existing.outstanding === 0
          ? 'Paid'
          : existing.totalReceived > 0
          ? 'Partially Paid'
          : 'Unpaid';
    }
  }

  const studentOutstanding = Array.from(studentMap.values());

  // Cost Centre Summary (Module 7)
  const costCentreSummary = PROGRAMMES.map(({ name }) => {
    const billedRevenue = state.feeBills
      .filter((b) => b.programme === name)
      .reduce((sum, b) => sum + b.amount, 0);

    const programmeInvoiceSet = new Set(
      state.feeBills.filter((b) => b.programme === name).map((b) => b.invoiceNumber)
    );
    const collectedRevenue = state.feeReceipts
      .filter((r) => programmeInvoiceSet.has(r.againstInvoiceNumber))
      .reduce((sum, r) => sum + r.amount, 0);

    const progExpenses = state.expenses
      .filter((e) => e.costCentre === name)
      .reduce((sum, e) => sum + e.amount, 0);

    return {
      programme: name,
      billedRevenue,
      collectedRevenue,
      totalExpenses: progExpenses,
      netContribution: billedRevenue - progExpenses,
      expenseSharePct: totalExpenses > 0 ? (progExpenses / totalExpenses) * 100 : 0,
    };
  });

  // Unified Transaction Register (Day Book / Ledger Entries)
  const transactions: TransactionRecord[] = [];

  for (const b of state.feeBills) {
    transactions.push({
      id: `TXN-BILL-${b.id}`,
      date: b.invoiceDate,
      partyName: b.studentName,
      type: 'Fee Bill (Sales)',
      debit: b.amount,
      credit: 0,
      paymentMode: 'Credit / Student Receivable',
      referenceNumber: b.invoiceNumber,
      ledgerAccount: `${b.studentLedger} → ${b.serviceLedger}`,
      programme: b.programme,
      isBatchSummary: b.isBatchSummary,
    });
  }

  for (const r of state.feeReceipts) {
    transactions.push({
      id: `TXN-RCP-${r.id}`,
      date: r.receiptDate,
      partyName: r.studentName,
      type: 'Fee Receipt',
      debit: 0,
      credit: r.amount,
      paymentMode: r.paymentMode,
      referenceNumber: `${r.receiptNumber} (Agst ${r.againstInvoiceNumber})`,
      ledgerAccount: `${r.cashBankLedger} ← ${r.studentLedger}`,
      isBatchSummary: r.isBatchSummary,
    });
  }

  for (const e of state.expenses) {
    transactions.push({
      id: `TXN-EXP-${e.id}`,
      date: e.paymentDate,
      partyName: e.payeeName,
      type: 'Expense Payment',
      debit: e.amount,
      credit: 0,
      paymentMode: e.paymentMode,
      referenceNumber: e.voucherNumber,
      ledgerAccount: `${e.expenseLedger} (${e.cashBankLedger})`,
      programme: e.costCentre,
      isBatchSummary: e.isBatchSummary,
    });
  }

  if (state.otherIncome > 0) {
    transactions.push({
      id: 'TXN-OTHER-INC',
      date: '2026-12-05',
      partyName: 'Workshop & Kit Handling Income',
      type: 'Other Income',
      debit: 0,
      credit: state.otherIncome,
      paymentMode: 'Bank Transfer',
      referenceNumber: 'INC/2026/0012',
      ledgerAccount: 'HDFC Bank - Current A/c ← Other Income Recognised',
      isBatchSummary: true,
    });
  }

  transactions.sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));

  return {
    totalBilled,
    totalReceived,
    totalOutstanding,
    collectionPercentage,
    otherIncome: state.otherIncome,
    totalExpenses,
    operatingSurplus,
    bankInflows,
    bankOutflows,
    closingBank,
    cashInflows,
    cashOutflows,
    closingCash,
    closingCashAndBank,
    expenseByCategory,
    costCentreSummary,
    billBalances,
    studentOutstanding,
    transactions,
  };
}
