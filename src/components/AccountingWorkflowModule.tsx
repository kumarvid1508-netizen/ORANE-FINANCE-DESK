import { ArrowRight } from 'lucide-react';
import { ModuleId } from '../types/accounting';

interface AccountingWorkflowModuleProps {
  onNavigate: (module: ModuleId) => void;
}

const WORKFLOW_STEPS: {
  step: string;
  title: string;
  voucher: string;
  accountingEffect: string;
  targetModule?: ModuleId;
}[] = [
  {
    step: '01',
    title: 'Set Up Accounts & Ledgers',
    voucher: 'Chart of Accounts (Masters)',
    accountingEffect: 'Define Fee Income, Cash-in-Hand, HDFC Bank, Expense & Cost Centre ledgers.',
  },
  {
    step: '02',
    title: 'Create Student / Party Ledger',
    voucher: 'Sundry Debtors Group',
    accountingEffect: 'Maintain individual student party accounts with bill-wise tracking enabled.',
    targetModule: 'outstanding',
  },
  {
    step: '03',
    title: 'Record Course Fee Bill',
    voucher: 'Service Sales Voucher',
    accountingEffect: 'Dr. Student Receivable · Cr. Course Fee Income (records billed revenue).',
    targetModule: 'fee-billing',
  },
  {
    step: '04',
    title: 'Receive Fee Payment & Adjust Bill',
    voucher: 'Receipt Voucher (Agst Ref)',
    accountingEffect: 'Dr. Cash / Bank Ledger · Cr. Student Receivable (reduces outstanding balance).',
    targetModule: 'fee-receipts',
  },
  {
    step: '05',
    title: 'Record Operating Expenses',
    voucher: 'Payment Voucher',
    accountingEffect: 'Dr. Expense Ledger · Cr. Cash / Bank Ledger across 5 operating expense heads.',
    targetModule: 'expenses',
  },
  {
    step: '06',
    title: 'Allocate Costs to Programmes',
    voucher: 'Cost Centre Allocation',
    accountingEffect: 'Assign expenses to Makeup, Hair Design, Aesthetics, Nail Art, or Cosmetology.',
    targetModule: 'cost-centres',
  },
  {
    step: '07',
    title: 'Review Financial Reports',
    voucher: 'P&L, Balance Sheet, Trial Balance, Cash/Bank',
    accountingEffect: 'Verify balanced ledgers, liquidity movement, and student ageing schedules.',
    targetModule: 'reports',
  },
  {
    step: '08',
    title: 'Manager Review & Follow-up Action',
    voucher: 'Executive Decision Support',
    accountingEffect: 'Follow up pending fees, inspect major cost drivers, and plan cash commitments.',
    targetModule: 'dashboard',
  },
];

export function AccountingWorkflowModule({ onNavigate }: AccountingWorkflowModuleProps) {
  return (
    <div className="space-y-6">
      <section className="bg-white border border-slate-200 rounded-lg p-6">
        <div className="border-b border-slate-200 pb-4 mb-6">
          <h2 className="text-lg font-semibold text-[#0F2647]">
            TallyPrime End-to-End Accounting Workflow
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Academic prototype reference mapping Orane International fee collection and expense operations to TallyPrime vouchers
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {WORKFLOW_STEPS.map((item) => (
            <div
              key={item.step}
              className="p-4 border border-slate-200 rounded-md bg-slate-50/40 flex flex-col justify-between gap-3"
            >
              <div className="space-y-1.5">
                <p className="text-xs font-mono font-semibold text-[#1B3A6B]">Step {item.step}</p>
                <h3 className="text-sm font-semibold text-slate-900">{item.title}</h3>
                <p className="text-[11px] font-medium text-slate-500">{item.voucher}</p>
                <p className="text-xs text-slate-600 leading-relaxed">{item.accountingEffect}</p>
              </div>
              {item.targetModule && (
                <button
                  type="button"
                  onClick={() => onNavigate(item.targetModule!)}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#1B3A6B] hover:underline self-start cursor-pointer"
                >
                  Open Module
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          ))}
        </div>
      </section>

      <section className="bg-white border border-slate-200 rounded-lg p-6">
        <h3 className="text-base font-semibold text-slate-900 mb-3">
          Prototype Scope & Academic Attribution
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-xs text-slate-600 leading-relaxed">
          <div className="space-y-2">
            <p className="font-semibold text-slate-900">Assignment Context</p>
            <p>
              Prepared for MBA Finance evaluation: <span className="font-medium text-slate-800">"A TallyPrime-Based Fee Collection and Financial Accounting Prototype for Orane International"</span> (Submitted by Manish Kumar, ERP ID: 0251MBA325).
            </p>
            <p>
              Demonstrates how an institute offering Makeup, Hair Design, Aesthetics, Nail Art, and Combo Cosmetology manages fee billing, bill-wise receipts, expense vouchers, cost centres, and financial statements.
            </p>
          </div>
          <div className="space-y-2">
            <p className="font-semibold text-slate-900">Academic Integrity & Data Notice</p>
            <p>
              All student names, ledger balances, invoice references, and financial amounts seeded in this application are illustrative academic examples derived from the assignment prototype and must not be treated as live company records.
            </p>
            <p>
              TallyPrime handles accounting ledgers, vouchers, and financial reporting; academic attendance, examinations, and admissions sit outside this financial accounting scope.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
