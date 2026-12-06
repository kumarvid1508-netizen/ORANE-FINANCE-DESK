import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import {
  AccountingState,
  CashBankLedger,
  ExpenseCategory,
  FeeBill,
  FeeReceipt,
  PaymentMode,
  ProgrammeName,
} from '../types/accounting';
import {
  getExpenseLedgerForCategory,
  getServiceLedgerForProgramme,
  INITIAL_ACCOUNTING_STATE,
} from '../data/seedData';
import { deriveFinancials, DerivedFinancials } from '../utils/accounting';

const STORAGE_KEY = 'orane_finance_desk_state_v1';

interface NewFeeBillInput {
  studentName: string;
  studentLedger: string;
  programme: ProgrammeName;
  invoiceNumber: string;
  invoiceDate: string;
  amount: number;
  dueDate: string;
  notes?: string;
}

interface NewFeeReceiptInput {
  studentName: string;
  studentLedger: string;
  receiptDate: string;
  paymentMode: PaymentMode;
  cashBankLedger: CashBankLedger;
  amount: number;
  againstInvoiceNumber: string;
  notes?: string;
}

interface NewExpenseInput {
  payeeName: string;
  paymentDate: string;
  category: ExpenseCategory;
  paymentMode: PaymentMode;
  amount: number;
  costCentre: ProgrammeName;
  notes?: string;
}

interface AccountingContextValue {
  state: AccountingState;
  derived: DerivedFinancials;
  addFeeBill: (input: NewFeeBillInput) => { ok: true; bill: FeeBill } | { ok: false; error: string };
  addFeeReceipt: (
    input: NewFeeReceiptInput
  ) => { ok: true; receipt: FeeReceipt } | { ok: false; error: string };
  addExpense: (input: NewExpenseInput) => { ok: true } | { ok: false; error: string };
  resetDemoData: () => void;
}

const AccountingContext = createContext<AccountingContextValue | null>(null);

function loadPersistedState(): AccountingState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return INITIAL_ACCOUNTING_STATE;
    const parsed = JSON.parse(raw) as AccountingState;
    if (
      parsed &&
      Array.isArray(parsed.feeBills) &&
      Array.isArray(parsed.feeReceipts) &&
      Array.isArray(parsed.expenses) &&
      Array.isArray(parsed.students)
    ) {
      return parsed;
    }
  } catch {
    // Fallback cleanly if storage is corrupted
  }
  return INITIAL_ACCOUNTING_STATE;
}

export function AccountingProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<AccountingState>(() => loadPersistedState());

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore quota errors
    }
  }, [state]);

  const derived = useMemo(() => deriveFinancials(state), [state]);

  const addFeeBill = (
    input: NewFeeBillInput
  ): { ok: true; bill: FeeBill } | { ok: false; error: string } => {
    const trimmedInvoice = input.invoiceNumber.trim();
    const trimmedStudent = input.studentName.trim();
    const trimmedLedger = input.studentLedger.trim();

    if (!trimmedStudent || !trimmedLedger) {
      return { ok: false, error: 'Student Name and Student Ledger are required.' };
    }
    if (!trimmedInvoice) {
      return { ok: false, error: 'Invoice Number is required.' };
    }
    if (
      state.feeBills.some(
        (b) => b.invoiceNumber.toLowerCase() === trimmedInvoice.toLowerCase()
      )
    ) {
      return {
        ok: false,
        error: `Invoice number "${trimmedInvoice}" already exists. Use a unique invoice reference.`,
      };
    }
    if (!input.invoiceDate || !input.dueDate) {
      return { ok: false, error: 'Invoice Date and Payment Due Date are required.' };
    }
    if (input.dueDate < input.invoiceDate) {
      return { ok: false, error: 'Payment Due Date cannot be earlier than Invoice Date.' };
    }
    if (!Number.isFinite(input.amount) || input.amount <= 0) {
      return { ok: false, error: 'Fee Amount must be greater than ₹0.' };
    }

    const existingStudent = state.students.find(
      (s) => s.ledgerName.toLowerCase() === trimmedLedger.toLowerCase()
    );
    const studentId = existingStudent ? existingStudent.id : `stu-${Date.now()}`;

    const newBill: FeeBill = {
      id: `bill-${Date.now()}`,
      invoiceNumber: trimmedInvoice,
      studentId,
      studentName: trimmedStudent,
      studentLedger: trimmedLedger,
      programme: input.programme,
      serviceLedger: getServiceLedgerForProgramme(input.programme),
      invoiceDate: input.invoiceDate,
      dueDate: input.dueDate,
      amount: Math.round(input.amount),
      notes: input.notes?.trim() || undefined,
    };

    setState((prev) => ({
      ...prev,
      students: existingStudent
        ? prev.students
        : [
            ...prev.students,
            {
              id: studentId,
              studentName: trimmedStudent,
              ledgerName: trimmedLedger,
              programme: input.programme,
            },
          ],
      feeBills: [newBill, ...prev.feeBills],
    }));

    return { ok: true, bill: newBill };
  };

  const addFeeReceipt = (
    input: NewFeeReceiptInput
  ): { ok: true; receipt: FeeReceipt } | { ok: false; error: string } => {
    if (!input.studentName.trim() || !input.againstInvoiceNumber.trim()) {
      return { ok: false, error: 'Select a Student and Invoice Reference.' };
    }
    if (!input.receiptDate) {
      return { ok: false, error: 'Receipt Date is required.' };
    }
    if (!Number.isFinite(input.amount) || input.amount <= 0) {
      return { ok: false, error: 'Amount Received must be greater than ₹0.' };
    }

    const targetBillBalance = derived.billBalances.find(
      (bb) => bb.bill.invoiceNumber === input.againstInvoiceNumber
    );
    if (!targetBillBalance) {
      return { ok: false, error: 'Selected invoice reference could not be found.' };
    }
    if (input.amount > targetBillBalance.outstandingAmount) {
      return {
        ok: false,
        error: `Amount exceeds remaining balance of ₹${targetBillBalance.outstandingAmount.toLocaleString('en-IN')} on ${input.againstInvoiceNumber}.`,
      };
    }

    const nextSeq = state.feeReceipts.length + 92;
    const receiptNumber = `RCP/2026/${String(nextSeq).padStart(4, '0')}`;

    const resolvedLedger: CashBankLedger =
      input.paymentMode === 'Cash' ? 'Cash-in-Hand' : input.cashBankLedger;

    const newReceipt: FeeReceipt = {
      id: `rcp-${Date.now()}`,
      receiptNumber,
      studentId: targetBillBalance.bill.studentId,
      studentName: targetBillBalance.bill.studentName,
      studentLedger: targetBillBalance.bill.studentLedger,
      receiptDate: input.receiptDate,
      paymentMode: input.paymentMode,
      cashBankLedger: resolvedLedger,
      amount: Math.round(input.amount),
      againstInvoiceNumber: input.againstInvoiceNumber,
      notes: input.notes?.trim() || undefined,
    };

    setState((prev) => ({
      ...prev,
      feeReceipts: [newReceipt, ...prev.feeReceipts],
    }));

    return { ok: true, receipt: newReceipt };
  };

  const addExpense = (input: NewExpenseInput): { ok: true } | { ok: false; error: string } => {
    if (!input.payeeName.trim()) {
      return { ok: false, error: 'Supplier / Payee Name is required.' };
    }
    if (!input.paymentDate) {
      return { ok: false, error: 'Payment Date is required.' };
    }
    if (!Number.isFinite(input.amount) || input.amount <= 0) {
      return { ok: false, error: 'Expense Amount must be greater than ₹0.' };
    }

    const nextSeq = state.expenses.length + 214;
    const cashBankLedger: CashBankLedger =
      input.paymentMode === 'Cash' ? 'Cash-in-Hand' : 'HDFC Bank - Current A/c';

    setState((prev) => ({
      ...prev,
      expenses: [
        {
          id: `exp-${Date.now()}`,
          voucherNumber: `PMT/2026/${String(nextSeq).padStart(4, '0')}`,
          payeeName: input.payeeName.trim(),
          paymentDate: input.paymentDate,
          category: input.category,
          expenseLedger: getExpenseLedgerForCategory(input.category),
          paymentMode: input.paymentMode,
          cashBankLedger,
          amount: Math.round(input.amount),
          costCentre: input.costCentre,
          notes: input.notes?.trim() || undefined,
        },
        ...prev.expenses,
      ],
    }));

    return { ok: true };
  };

  const resetDemoData = () => {
    setState(INITIAL_ACCOUNTING_STATE);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(INITIAL_ACCOUNTING_STATE));
    } catch {
      // Ignore
    }
  };

  return (
    <AccountingContext.Provider
      value={{ state, derived, addFeeBill, addFeeReceipt, addExpense, resetDemoData }}
    >
      {children}
    </AccountingContext.Provider>
  );
}

export function useAccounting() {
  const ctx = useContext(AccountingContext);
  if (!ctx) {
    throw new Error('useAccounting must be used inside AccountingProvider');
  }
  return ctx;
}
