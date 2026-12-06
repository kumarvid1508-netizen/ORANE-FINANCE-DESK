export type ProgrammeName =
  | 'Makeup Programme'
  | 'Hair Design'
  | 'Aesthetics'
  | 'Nail Art'
  | 'Cosmetology';

export type PaymentMode = 'Cash' | 'Bank Transfer' | 'UPI';

export type CashBankLedger =
  | 'HDFC Bank - Current A/c'
  | 'Cash-in-Hand';

export type ExpenseCategory =
  | 'Faculty Salary'
  | 'Rent and Utilities'
  | 'Training Materials'
  | 'Marketing and Administration'
  | 'Other Expenses';

export type ModuleId =
  | 'dashboard'
  | 'fee-billing'
  | 'fee-receipts'
  | 'expenses'
  | 'outstanding'
  | 'reports'
  | 'cost-centres'
  | 'transactions'
  | 'workflow';

export interface StudentLedger {
  id: string;
  studentName: string;
  ledgerName: string;
  programme: ProgrammeName;
  isBatchSummary?: boolean;
}

export interface FeeBill {
  id: string;
  invoiceNumber: string;
  studentId: string;
  studentName: string;
  studentLedger: string;
  programme: ProgrammeName;
  serviceLedger: string;
  invoiceDate: string; // YYYY-MM-DD
  dueDate: string; // YYYY-MM-DD
  amount: number;
  isBatchSummary?: boolean;
  notes?: string;
}

export interface FeeReceipt {
  id: string;
  receiptNumber: string;
  studentId: string;
  studentName: string;
  studentLedger: string;
  receiptDate: string; // YYYY-MM-DD
  paymentMode: PaymentMode;
  cashBankLedger: CashBankLedger;
  amount: number;
  againstInvoiceNumber: string;
  isBatchSummary?: boolean;
  notes?: string;
}

export interface ExpenseEntry {
  id: string;
  voucherNumber: string;
  payeeName: string;
  paymentDate: string; // YYYY-MM-DD
  category: ExpenseCategory;
  expenseLedger: string;
  paymentMode: PaymentMode;
  cashBankLedger: CashBankLedger;
  amount: number;
  costCentre: ProgrammeName;
  isBatchSummary?: boolean;
  notes?: string;
}

export type TransactionType = 'Fee Bill (Sales)' | 'Fee Receipt' | 'Expense Payment' | 'Other Income';

export interface TransactionRecord {
  id: string;
  date: string;
  partyName: string;
  type: TransactionType;
  debit: number;
  credit: number;
  paymentMode: string;
  referenceNumber: string;
  ledgerAccount: string;
  programme?: ProgrammeName;
  isBatchSummary?: boolean;
}

export interface AccountingState {
  students: StudentLedger[];
  feeBills: FeeBill[];
  feeReceipts: FeeReceipt[];
  expenses: ExpenseEntry[];
  otherIncome: number; // ₹30,000 illustrative other income from PDF
  openingBankBalance: number;
  openingCashBalance: number;
  openingFixedAssets: number;
  openingCapital: number;
}
