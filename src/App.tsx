import { useState } from 'react';
import {
  BarChart3,
  BookOpen,
  ChevronRight,
  FileSpreadsheet,
  GitBranch,
  History,
  LayoutDashboard,
  Layers,
  Menu,
  Receipt,
  RotateCcw,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import { AccountingProvider, useAccounting } from './context/AccountingContext';
import { ModuleId } from './types/accounting';
import { formatINR } from './utils/format';
import { DashboardModule } from './components/DashboardModule';
import { FeeBillingModule } from './components/FeeBillingModule';
import { FeeReceiptsModule } from './components/FeeReceiptsModule';
import { ExpenseManagementModule } from './components/ExpenseManagementModule';
import { OutstandingFeesModule } from './components/OutstandingFeesModule';
import { FinancialReportsModule } from './components/FinancialReportsModule';
import { CostCentreModule } from './components/CostCentreModule';
import { TransactionHistoryModule } from './components/TransactionHistoryModule';
import { AccountingWorkflowModule } from './components/AccountingWorkflowModule';

interface NavItem {
  id: ModuleId;
  label: string;
  section: 'Operations' | 'Control & Reporting' | 'Reference';
  icon: typeof LayoutDashboard;
}

const NAV_ITEMS: NavItem[] = [
  { id: 'dashboard', label: 'Dashboard', section: 'Operations', icon: LayoutDashboard },
  { id: 'fee-billing', label: 'Student Fee Billing', section: 'Operations', icon: FileSpreadsheet },
  { id: 'fee-receipts', label: 'Fee Receipts', section: 'Operations', icon: Receipt },
  { id: 'expenses', label: 'Expense Management', section: 'Operations', icon: Wallet },
  { id: 'outstanding', label: 'Outstanding Fees', section: 'Control & Reporting', icon: Users },
  { id: 'reports', label: 'Financial Reports', section: 'Control & Reporting', icon: BarChart3 },
  { id: 'cost-centres', label: 'Cost Centres', section: 'Control & Reporting', icon: Layers },
  { id: 'transactions', label: 'Transaction History', section: 'Control & Reporting', icon: History },
  { id: 'workflow', label: 'TallyPrime Workflow', section: 'Reference', icon: GitBranch },
];

const MODULE_META: Record<
  ModuleId,
  { section: string; title: string; subtitle: string }
> = {
  dashboard: {
    section: 'Operations',
    title: 'Finance & Fee Collection Dashboard',
    subtitle: 'Smart Fee Collection & Financial Accounting Management System',
  },
  'fee-billing': {
    section: 'Operations',
    title: 'Student Fee Billing',
    subtitle: 'Issue course fee invoices using TallyPrime service Sales vouchers',
  },
  'fee-receipts': {
    section: 'Operations',
    title: 'Fee Receipt Vouchers',
    subtitle: 'Record fee collections, adjust against bills, and print receipt acknowledgements',
  },
  expenses: {
    section: 'Operations',
    title: 'Expense Management',
    subtitle: 'Post operating payment vouchers and allocate to programme cost centres',
  },
  outstanding: {
    section: 'Control & Reporting',
    title: 'Student Fee Outstanding Register',
    subtitle: 'Track billed fees, part-payments, unpaid dues, and upcoming due dates',
  },
  reports: {
    section: 'Control & Reporting',
    title: 'Financial Reports',
    subtitle: 'Profit & Loss, Balance Sheet, Trial Balance, Cash/Bank Book & Statutory Registers',
  },
  'cost-centres': {
    section: 'Control & Reporting',
    title: 'Cost Centre Management',
    subtitle: 'Compare programme-wise revenue and allocated operating expenses',
  },
  transactions: {
    section: 'Control & Reporting',
    title: 'Transaction History Register',
    subtitle: 'Complete Day Book of billing, receipt, and payment vouchers',
  },
  workflow: {
    section: 'Reference',
    title: 'TallyPrime Accounting Workflow',
    subtitle: 'End-to-end course fee accounting sequence and MBA Finance prototype scope',
  },
};

function ErpWorkspace() {
  const { derived, resetDemoData } = useAccounting();
  const [activeModule, setActiveModule] = useState<ModuleId>('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);
  const [prefill, setPrefill] = useState<{ studentId?: string; invoiceNumber?: string }>({});

  const handleNavigate = (
    module: ModuleId,
    nextPrefill?: { studentId?: string; invoiceNumber?: string }
  ) => {
    setPrefill(nextPrefill ?? {});
    setActiveModule(module);
    setMobileMenuOpen(false);
  };

  const handleConfirmReset = () => {
    resetDemoData();
    setConfirmResetOpen(false);
  };

  const currentMeta = MODULE_META[activeModule];

  const pendingStudentCount = derived.studentOutstanding.filter(
    (s) => !s.isBatchSummary && s.outstanding > 0
  ).length;
  const visibleTxnCount = derived.transactions.filter((t) => !t.isBatchSummary).length;

  const getCountHint = (id: ModuleId): string | null => {
    if (id === 'outstanding') return String(pendingStudentCount);
    if (id === 'transactions') return String(visibleTxnCount);
    if (id === 'reports') return '8';
    return null;
  };

  const renderNavSection = (section: NavItem['section']) => (
    <div className="space-y-1">
      <p className="px-3 pb-1 text-[11px] font-semibold tracking-wider text-slate-400">
        {section}
      </p>
      {NAV_ITEMS.filter((item) => item.section === section).map((item) => {
        const Icon = item.icon;
        const isActive = activeModule === item.id;
        const countHint = getCountHint(item.id);
        return (
          <button
            key={item.id}
            type="button"
            onClick={() => handleNavigate(item.id)}
            aria-current={isActive ? 'page' : undefined}
            className={`w-full flex items-center justify-between gap-2 px-3 py-2 text-xs font-medium rounded-md transition-colors duration-150 whitespace-nowrap cursor-pointer ${
              isActive
                ? 'bg-[#1B3A6B] text-white shadow-xs'
                : 'text-slate-700 hover:bg-slate-100 hover:text-[#0F2647]'
            }`}
          >
            <span className="flex items-center gap-2.5 min-w-0">
              <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-white' : 'text-slate-500'}`} />
              <span className="truncate">{item.label}</span>
            </span>
            {countHint !== null && (
              <span
                className={`font-mono text-[11px] tabular-nums ${
                  isActive ? 'text-slate-200' : 'text-slate-400'
                }`}
              >
                {countHint}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );

  return (
    <div className="min-h-screen flex flex-col bg-[#F3F6FA] text-slate-900">
      {/* Enterprise Navy Top Bar (strict 3-zone contract) */}
      <header className="no-print sticky top-0 z-30 h-14 bg-[#0B1E3B] text-white border-b border-[#071429] px-4 lg:px-6 flex items-center justify-between gap-8">
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            className="lg:hidden p-2 -ml-2 text-slate-200 hover:text-white rounded-md cursor-pointer"
            aria-label="Toggle navigation menu"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
          <button
            type="button"
            onClick={() => handleNavigate('dashboard')}
            className="font-display text-base font-bold tracking-tight text-white whitespace-nowrap shrink-0 cursor-pointer"
          >
            ORANE | FINANCE DESK
          </button>
        </div>

        <nav className="hidden md:flex items-center gap-6 text-xs font-medium text-slate-300">
          {(
            [
              ['dashboard', 'Overview'],
              ['fee-billing', 'Fee Billing'],
              ['fee-receipts', 'Receipts'],
              ['outstanding', 'Outstanding'],
              ['reports', 'Reports'],
            ] as [ModuleId, string][]
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => handleNavigate(id)}
              className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeModule === id
                  ? 'border-white text-white'
                  : 'border-transparent hover:text-white hover:border-slate-400'
              }`}
            >
              {label}
            </button>
          ))}
        </nav>

        <div className="shrink-0">
          <button
            type="button"
            onClick={() => setConfirmResetOpen(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium text-slate-100 bg-white/10 hover:bg-white/20 border border-white/15 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset Demo Data
          </button>
        </div>
      </header>

      <div className="flex-1 flex relative">
        {/* Desktop Enterprise Sidebar */}
        <aside className="no-print hidden lg:flex lg:w-64 lg:shrink-0 flex-col justify-between bg-white border-r border-slate-200 p-4">
          <div className="space-y-6">
            <div className="px-3 py-3 bg-[#F8FAFC] border border-slate-200 rounded-md">
              <p className="font-display text-xs font-bold text-[#0F2647]">
                Orane International
              </p>
              <p className="text-[11px] text-slate-500 mt-0.5 leading-snug">
                Dehradun Campus · Fiscal Period Dec 2026
              </p>
            </div>

            {renderNavSection('Operations')}
            {renderNavSection('Control & Reporting')}
            {renderNavSection('Reference')}
          </div>

          <div className="space-y-4 pt-4 border-t border-slate-200">
            {/* Live Liquidity Snapshot */}
            <div className="px-3 py-2.5 bg-[#F8FAFC] border border-slate-200 rounded-md space-y-1.5 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-slate-500">Cash & Bank</span>
                <span className="font-mono font-semibold text-[#0F2647] tabular-nums">
                  {formatINR(derived.closingCashAndBank)}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-500">Collection Rate</span>
                <span className="font-mono font-semibold text-emerald-700 tabular-nums">
                  {derived.collectionPercentage.toFixed(1)}%
                </span>
              </div>
            </div>

            <div className="px-2 text-[11px] text-slate-500 space-y-0.5">
              <p className="font-semibold text-slate-700 flex items-center gap-1.5">
                <BookOpen className="w-3.5 h-3.5 text-[#1B3A6B]" />
                TallyPrime Prototype
              </p>
              <p>Manish Kumar · ERP ID 0251MBA325</p>
              <p className="text-slate-400">Illustrative academic dataset</p>
            </div>
          </div>
        </aside>

        {/* Mobile / Tablet Slide-over Sidebar */}
        {mobileMenuOpen && (
          <div className="no-print fixed inset-0 z-40 lg:hidden flex">
            <div
              className="fixed inset-0 bg-slate-900/40"
              onClick={() => setMobileMenuOpen(false)}
            />
            <aside className="relative z-50 w-72 max-w-[85vw] bg-white border-r border-slate-200 p-4 flex flex-col justify-between overflow-y-auto">
              <div className="space-y-6">
                <div className="flex items-center justify-between pb-3 border-b border-slate-200">
                  <span className="font-display text-sm font-bold text-[#0F2647]">
                    Finance Modules
                  </span>
                  <button
                    type="button"
                    onClick={() => setMobileMenuOpen(false)}
                    className="p-1.5 text-slate-500 hover:text-slate-900"
                    aria-label="Close navigation menu"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
                {renderNavSection('Operations')}
                {renderNavSection('Control & Reporting')}
                {renderNavSection('Reference')}
              </div>
              <div className="pt-4 border-t border-slate-200 text-[11px] text-slate-500">
                <p className="font-medium text-slate-700">Orane International Prototype</p>
                <p>Illustrative academic data</p>
              </div>
            </aside>
          </div>
        )}

        {/* Main Content Viewport */}
        <main className="flex-1 min-w-0 flex flex-col">
          <div className="max-w-[1380px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6 flex-1">
            {/* Contextual Workspace Breadcrumb & Page Header */}
            <div className="no-print flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-slate-200 pb-4">
              <div>
                <div className="flex items-center gap-1.5 text-xs text-slate-500 mb-1">
                  <span>Finance Desk</span>
                  <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
                  <span>{currentMeta.section}</span>
                  <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
                  <span className="font-medium text-[#0F2647]">{currentMeta.title}</span>
                </div>
                <h1 className="font-display text-xl sm:text-2xl font-bold text-[#0F2647] tracking-tight">
                  {currentMeta.title}
                </h1>
                <p className="text-xs text-slate-500 mt-0.5">{currentMeta.subtitle}</p>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                {activeModule !== 'fee-billing' && (
                  <button
                    type="button"
                    onClick={() => handleNavigate('fee-billing')}
                    className="px-3.5 py-2 text-xs font-semibold text-[#1B3A6B] bg-white border border-slate-300 rounded-md hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    New Fee Bill
                  </button>
                )}
                {activeModule !== 'fee-receipts' && (
                  <button
                    type="button"
                    onClick={() => handleNavigate('fee-receipts')}
                    className="px-3.5 py-2 text-xs font-semibold text-white bg-[#1B3A6B] rounded-md hover:bg-[#142D54] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Record Receipt
                  </button>
                )}
              </div>
            </div>

            {/* Active Module */}
            {activeModule === 'dashboard' && <DashboardModule onNavigate={handleNavigate} />}
            {activeModule === 'fee-billing' && <FeeBillingModule />}
            {activeModule === 'fee-receipts' && (
              <FeeReceiptsModule
                prefillStudentId={prefill.studentId}
                prefillInvoiceNumber={prefill.invoiceNumber}
              />
            )}
            {activeModule === 'expenses' && <ExpenseManagementModule />}
            {activeModule === 'outstanding' && (
              <OutstandingFeesModule onNavigate={handleNavigate} />
            )}
            {activeModule === 'reports' && <FinancialReportsModule />}
            {activeModule === 'cost-centres' && <CostCentreModule onNavigate={handleNavigate} />}
            {activeModule === 'transactions' && <TransactionHistoryModule />}
            {activeModule === 'workflow' && (
              <AccountingWorkflowModule onNavigate={handleNavigate} />
            )}
          </div>

          <footer className="no-print border-t border-slate-200 bg-white px-6 py-3.5 text-xs text-slate-500 flex flex-wrap items-center justify-between gap-2">
            <span>
              ORANE | FINANCE DESK · Smart Fee Collection & Financial Accounting Management System
            </span>
            <span>
              Illustrative academic demonstration based on TallyPrime workflow · Not live Orane records
            </span>
          </footer>
        </main>
      </div>

      {/* Reset Demo Data Confirmation Dialog */}
      {confirmResetOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Reset Demo Data"
        >
          <div className="bg-white border border-slate-200 rounded-lg max-w-md w-full p-6 shadow-xl space-y-4">
            <h2 className="text-base font-semibold text-slate-900">Reset Demo Data?</h2>
            <p className="text-xs text-slate-600 leading-relaxed">
              This clears custom fee bills, receipt vouchers, and expense entries stored in your browser and restores the illustrative MBA Finance baseline figures (₹12,00,000 billed, ₹9,20,000 received, ₹2,80,000 outstanding, ₹7,30,000 expenses).
            </p>
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setConfirmResetOpen(false)}
                className="px-4 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmReset}
                className="px-4 py-2 text-xs font-semibold text-white bg-[#1B3A6B] rounded-md hover:bg-[#142D54] cursor-pointer"
              >
                Confirm Reset
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <AccountingProvider>
      <ErpWorkspace />
    </AccountingProvider>
  );
}
