/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Wallet, DollarSign, TrendingUp, TrendingDown, Calendar, 
  Search, Filter, Printer, ArrowDownLeft, ArrowUpRight, 
  Scale, ShieldCheck, FileSpreadsheet, Eye, ChevronRight, 
  AlertCircle, RefreshCw, CheckCircle2, Building, Users, 
  Briefcase, Landmark, CreditCard, Clock, Layers, ArrowRight
} from 'lucide-react';
import { Customer, Supplier, Employee, Expense, Revenue } from '../types';

interface CashMonitorModuleProps {
  customers: Customer[];
  suppliers: Supplier[];
  employees: Employee[];
  expenses: Expense[];
  revenues: Revenue[];
  userRole: string;
  onNavigate?: (moduleName: string) => void;
}

export type MovementType = 'inflow' | 'outflow';
export type MovementCategory = 
  | 'customer_payment'
  | 'general_revenue'
  | 'supplier_payment'
  | 'operating_expense'
  | 'salary_payout'
  | 'worker_advance';

export interface CashMovement {
  id: string;
  date: string;
  type: MovementType;
  category: MovementCategory;
  categoryLabel: string;
  entityName: string;
  entityTypeLabel: string;
  amount: number;
  paymentMethod: 'cash' | 'bank_transfer' | 'check' | 'credit' | string;
  paymentMethodLabel: string;
  notes: string;
  sourceDocId?: string;
}

export default function CashMonitorModule({
  customers,
  suppliers,
  employees,
  expenses,
  revenues,
  userRole,
  onNavigate
}: CashMonitorModuleProps) {
  // Filter States
  const todayStr = useMemo(() => new Date().toISOString().substring(0, 10), []);
  const currentMonthStr = useMemo(() => new Date().toISOString().substring(0, 7), []);

  const [filterMode, setFilterMode] = useState<'daily' | 'monthly' | 'custom' | 'all'>('daily');
  const [selectedDate, setSelectedDate] = useState<string>(todayStr);
  const [selectedMonth, setSelectedMonth] = useState<string>(currentMonthStr);
  const [customStartDate, setCustomStartDate] = useState<string>(todayStr);
  const [customEndDate, setCustomEndDate] = useState<string>(todayStr);

  // Method & Category filters
  const [paymentMethodFilter, setPaymentMethodFilter] = useState<'all' | 'cash' | 'bank_transfer' | 'check'>('all');
  const [movementTypeFilter, setMovementTypeFilter] = useState<'all' | 'inflow' | 'outflow'>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Opening Balance state (stored in local storage for convenience)
  const [openingBalance, setOpeningBalance] = useState<number>(() => {
    try {
      const saved = localStorage.getItem('erp_treasury_opening_balance');
      return saved ? Number(saved) || 0 : 0;
    } catch {
      return 0;
    }
  });
  const [isEditingOpeningBalance, setIsEditingOpeningBalance] = useState(false);
  const [tempOpeningBalance, setTempOpeningBalance] = useState<number>(openingBalance);

  // Print Preview modal
  const [isPrintModalOpen, setIsPrintModalOpen] = useState(false);

  // Save Opening Balance to localStorage
  const handleSaveOpeningBalance = () => {
    setOpeningBalance(tempOpeningBalance);
    try {
      localStorage.setItem('erp_treasury_opening_balance', String(tempOpeningBalance));
    } catch (e) {
      console.error(e);
    }
    setIsEditingOpeningBalance(false);
  };

  // Helper for Payment Method Labels
  const getMethodLabel = (method?: string): string => {
    switch (method) {
      case 'cash': return 'نقداً (كاش الخزنة)';
      case 'bank_transfer': return 'تحويل بنكي / إيداع';
      case 'check': return 'شيك مصرفي';
      case 'credit': return 'آجل / دفتري';
      default: return method || 'نقداً';
    }
  };

  // 1. UNIFY ALL FINANCIAL MOVEMENTS FROM EXISTING DATA SOURCES WITHOUT DOUBLE-COUNTING
  const allMovements: CashMovement[] = useMemo(() => {
    const list: CashMovement[] = [];

    // A. INFLOWS: Customer Payments from customers list
    const customerPaymentIds = new Set<string>();
    customers.forEach((cust) => {
      (cust.paymentsList || []).forEach((pay) => {
        customerPaymentIds.add(pay.id);
        list.push({
          id: `cust-pay-${pay.id}`,
          date: pay.date || todayStr,
          type: 'inflow',
          category: 'customer_payment',
          categoryLabel: 'تحصيل دفعة عميل',
          entityName: cust.name + (cust.companyName ? ` (${cust.companyName})` : ''),
          entityTypeLabel: 'عميل',
          amount: Number(pay.amount) || 0,
          paymentMethod: pay.paymentMethod || 'cash',
          paymentMethodLabel: getMethodLabel(pay.paymentMethod),
          notes: pay.notes || 'سند تحصيل دفعة من العميل',
          sourceDocId: pay.id
        });
      });
    });

    // B. INFLOWS: General Revenues that are not already recorded under customer payments
    revenues.forEach((rev) => {
      if (!customerPaymentIds.has(rev.id) && !rev.id.startsWith('pay-')) {
        list.push({
          id: `rev-${rev.id}`,
          date: rev.date || todayStr,
          type: 'inflow',
          category: 'general_revenue',
          categoryLabel: 'إيراد / تحصيل مباشر',
          entityName: rev.customerName || 'إيراد عام للمصنع',
          entityTypeLabel: 'جهة إيراد',
          amount: Number(rev.amount) || 0,
          paymentMethod: rev.paymentMethod || 'cash',
          paymentMethodLabel: getMethodLabel(rev.paymentMethod),
          notes: rev.notes || 'سند قبض مالي مباشر',
          sourceDocId: rev.id
        });
      }
    });

    // C. OUTFLOWS: Supplier Payments from suppliers list
    const supplierPaymentIds = new Set<string>();
    suppliers.forEach((supp) => {
      (supp.paymentsList || []).forEach((pay) => {
        supplierPaymentIds.add(pay.id);
        list.push({
          id: `supp-pay-${pay.id}`,
          date: pay.date || todayStr,
          type: 'outflow',
          category: 'supplier_payment',
          categoryLabel: 'سداد دفعة مورد خامات',
          entityName: supp.name,
          entityTypeLabel: 'مورد',
          amount: Number(pay.amount) || 0,
          paymentMethod: pay.paymentMethod || 'cash',
          paymentMethodLabel: getMethodLabel(pay.paymentMethod),
          notes: pay.notes || 'سند سداد دفعة للمورد',
          sourceDocId: pay.id
        });
      });
    });

    // D. OUTFLOWS: General Operating Expenses (excluding legacy synced supplier payments to avoid duplication)
    expenses.forEach((exp) => {
      if (supplierPaymentIds.has(exp.id) || exp.id.startsWith('pay-')) {
        return;
      }
      const isSalary = exp.category === 'salaries' || exp.id.startsWith('exp-sal-');
      list.push({
        id: `exp-${exp.id}`,
        date: exp.date || todayStr,
        type: 'outflow',
        category: isSalary ? 'salary_payout' : 'operating_expense',
        categoryLabel: isSalary ? 'صرف مرتبات وأجور عمال' : `مصروف تشغيلي (${exp.category || 'عام'})`,
        entityName: exp.paidTo || 'جهة الصرف',
        entityTypeLabel: isSalary ? 'عمالة ومرتبات' : 'مصروفات',
        amount: Number(exp.amount) || 0,
        paymentMethod: exp.paymentMethod || 'cash',
        paymentMethodLabel: getMethodLabel(exp.paymentMethod),
        notes: exp.notes || (isSalary ? 'مسير صرف رواتب' : 'قيد مصروفات تشغيلية'),
        sourceDocId: exp.id
      });
    });

    // E. OUTFLOWS: Worker Advances (Direct cash outlays to employees)
    employees.forEach((emp) => {
      (emp.advancesList || []).forEach((adv) => {
        list.push({
          id: `emp-adv-${adv.id}`,
          date: adv.date || todayStr,
          type: 'outflow',
          category: 'worker_advance',
          categoryLabel: 'سلفة مالية لعامل',
          entityName: emp.name + ` (${emp.role || 'عامل'})`,
          entityTypeLabel: 'عامل / موظف',
          amount: Number(adv.amount) || 0,
          paymentMethod: 'cash', // Advances are typically cash from treasury
          paymentMethodLabel: 'نقداً (كاش الخزنة)',
          notes: adv.notes || `سلفة مالية للعامل ${emp.name} [الحالة: ${adv.status === 'repaid' ? 'تم استردادها' : 'قائمة'}]`,
          sourceDocId: adv.id
        });
      });
    });

    // Sort by date descending
    return list.sort((a, b) => (b.date || '').localeCompare(a.date || ''));
  }, [customers, suppliers, employees, expenses, revenues, todayStr]);

  // Extract available months for month dropdown
  const availableMonths = useMemo(() => {
    const set = new Set<string>();
    allMovements.forEach(m => {
      if (m.date && m.date.length >= 7) {
        set.add(m.date.substring(0, 7));
      }
    });
    set.add(currentMonthStr);
    return Array.from(set).sort().reverse();
  }, [allMovements, currentMonthStr]);

  // 2. FILTER MOVEMENTS ACCORDING TO USER-SELECTED TIMEFRAME & CRITERIA
  const filteredMovements = useMemo(() => {
    return allMovements.filter(m => {
      // Date timeframe match
      if (filterMode === 'daily') {
        if (m.date !== selectedDate) return false;
      } else if (filterMode === 'monthly') {
        if (!m.date || !m.date.startsWith(selectedMonth)) return false;
      } else if (filterMode === 'custom') {
        if (m.date < customStartDate || m.date > customEndDate) return false;
      }
      // 'all' passes through all dates

      // Payment method match
      if (paymentMethodFilter !== 'all') {
        if (m.paymentMethod !== paymentMethodFilter) return false;
      }

      // Movement Type match
      if (movementTypeFilter !== 'all') {
        if (m.type !== movementTypeFilter) return false;
      }

      // Category match
      if (categoryFilter !== 'all') {
        if (m.category !== categoryFilter) return false;
      }

      // Search Query
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const matchesName = m.entityName.toLowerCase().includes(q);
        const matchesNotes = m.notes.toLowerCase().includes(q);
        const matchesCategory = m.categoryLabel.toLowerCase().includes(q);
        const matchesMethod = m.paymentMethodLabel.toLowerCase().includes(q);
        if (!matchesName && !matchesNotes && !matchesCategory && !matchesMethod) {
          return false;
        }
      }

      return true;
    });
  }, [
    allMovements, filterMode, selectedDate, selectedMonth, 
    customStartDate, customEndDate, paymentMethodFilter, 
    movementTypeFilter, categoryFilter, searchQuery
  ]);

  // 3. CORE FINANCIAL METRICS CALCULATIONS
  const totalInflows = useMemo(() => {
    return filteredMovements
      .filter(m => m.type === 'inflow')
      .reduce((sum, m) => sum + m.amount, 0);
  }, [filteredMovements]);

  const totalOutflows = useMemo(() => {
    return filteredMovements
      .filter(m => m.type === 'outflow')
      .reduce((sum, m) => sum + m.amount, 0);
  }, [filteredMovements]);

  // Formula: Expected Balance = Start Balance + Income - Outcome
  const expectedBalance = openingBalance + totalInflows - totalOutflows;

  // Breakdown metrics for detailed analysis
  const breakdown = useMemo(() => {
    const customerCollections = filteredMovements
      .filter(m => m.category === 'customer_payment')
      .reduce((sum, m) => sum + m.amount, 0);

    const directRevenues = filteredMovements
      .filter(m => m.category === 'general_revenue')
      .reduce((sum, m) => sum + m.amount, 0);

    const supplierPayments = filteredMovements
      .filter(m => m.category === 'supplier_payment')
      .reduce((sum, m) => sum + m.amount, 0);

    const operatingExpenses = filteredMovements
      .filter(m => m.category === 'operating_expense')
      .reduce((sum, m) => sum + m.amount, 0);

    const salariesPaid = filteredMovements
      .filter(m => m.category === 'salary_payout')
      .reduce((sum, m) => sum + m.amount, 0);

    const advancesGranted = filteredMovements
      .filter(m => m.category === 'worker_advance')
      .reduce((sum, m) => sum + m.amount, 0);

    // Method Breakdown
    const cashTotal = filteredMovements
      .filter(m => m.paymentMethod === 'cash')
      .reduce((sum, m) => sum + (m.type === 'inflow' ? m.amount : -m.amount), 0);

    const bankTotal = filteredMovements
      .filter(m => m.paymentMethod === 'bank_transfer')
      .reduce((sum, m) => sum + (m.type === 'inflow' ? m.amount : -m.amount), 0);

    const checkTotal = filteredMovements
      .filter(m => m.paymentMethod === 'check')
      .reduce((sum, m) => sum + (m.type === 'inflow' ? m.amount : -m.amount), 0);

    return {
      customerCollections,
      directRevenues,
      supplierPayments,
      operatingExpenses,
      salariesPaid,
      advancesGranted,
      cashTotal,
      bankTotal,
      checkTotal
    };
  }, [filteredMovements]);

  // Date Quick Selectors
  const setQuickDate = (daysAgo: number) => {
    const d = new Date();
    d.setDate(d.getDate() - daysAgo);
    const str = d.toISOString().substring(0, 10);
    setSelectedDate(str);
    setFilterMode('daily');
  };

  const getTimeframeTitle = () => {
    if (filterMode === 'daily') {
      if (selectedDate === todayStr) return 'حركة اليوم (' + selectedDate + ')';
      return 'حركة يوم ' + selectedDate;
    }
    if (filterMode === 'monthly') {
      return 'حركة شهر ' + selectedMonth;
    }
    if (filterMode === 'custom') {
      return `الفترة من ${customStartDate} إلى ${customEndDate}`;
    }
    return 'كافة الحركات المالية المسجلة بالـ ERP';
  };

  return (
    <div className="space-y-6 text-right max-w-7xl mx-auto font-sans" dir="rtl">
      
      {/* 1. Header Banner */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-5 md:p-6 relative overflow-hidden backdrop-blur-md shadow-xl">
        <div className="absolute top-0 right-0 w-48 h-48 bg-amber-500/10 rounded-full blur-3xl pointer-events-none"></div>
        <div className="absolute bottom-0 left-0 w-48 h-48 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none"></div>
        
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 relative z-10">
          <div>
            <div className="flex items-center gap-3 text-amber-500 font-bold mb-1">
              <div className="p-2 bg-amber-500/15 border border-amber-500/30 rounded-xl text-amber-400">
                <Scale className="w-6 h-6" />
              </div>
              <div>
                <h1 className="text-xl md:text-2xl font-black text-white flex items-center gap-2">
                  <span>مراقب الخزنة</span>
                  <span className="text-xs bg-amber-500/20 border border-amber-500/40 text-amber-300 font-extrabold px-2.5 py-0.5 rounded-full">
                    متابعة وتجميع التدفق النقدي
                  </span>
                </h1>
                <p className="text-xs text-slate-400 mt-0.5">
                  رصد مباشر للمقبوضات والمدفوعات والمصروفات وحساب الرصيد المتوقع بالخزنة بدون تكرار للبيانات
                </p>
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              onClick={() => setIsPrintModalOpen(true)}
              className="px-4 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-200 hover:text-white rounded-xl text-xs font-bold transition flex items-center gap-2 border border-slate-700 cursor-pointer shadow-sm"
              title="طباعة محضر جرد الخزنة"
            >
              <Printer className="w-4 h-4 text-amber-400" />
              <span>محضر جرد الخزنة</span>
            </button>

            {onNavigate && (
              <button
                onClick={() => onNavigate('smartEntry')}
                className="px-4 py-2.5 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-slate-950 rounded-xl text-xs font-extrabold transition flex items-center gap-2 shadow-lg shadow-amber-500/15 cursor-pointer"
              >
                <ArrowDownLeft className="w-4 h-4 text-slate-950" />
                <span>تسجيل عملية بالإدخال الذكي</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* 2. Primary Timeframe Filter & Scope Controls */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 md:p-5 space-y-4 shadow-lg">
        
        {/* Mode Selector Tabs */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-3">
          <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none">
            <button
              onClick={() => setFilterMode('daily')}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 cursor-pointer ${
                filterMode === 'daily'
                  ? 'bg-amber-500 text-slate-950 shadow-md shadow-amber-500/20'
                  : 'bg-slate-800/80 text-slate-300 hover:text-white hover:bg-slate-800'
              }`}
            >
              <Calendar className="w-3.5 h-3.5" />
              <span>عرض يومي</span>
            </button>

            <button
              onClick={() => setFilterMode('monthly')}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 cursor-pointer ${
                filterMode === 'monthly'
                  ? 'bg-amber-500 text-slate-950 shadow-md shadow-amber-500/20'
                  : 'bg-slate-800/80 text-slate-300 hover:text-white hover:bg-slate-800'
              }`}
            >
              <Clock className="w-3.5 h-3.5" />
              <span>عرض شهري</span>
            </button>

            <button
              onClick={() => setFilterMode('custom')}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 cursor-pointer ${
                filterMode === 'custom'
                  ? 'bg-amber-500 text-slate-950 shadow-md shadow-amber-500/20'
                  : 'bg-slate-800/80 text-slate-300 hover:text-white hover:bg-slate-800'
              }`}
            >
              <Filter className="w-3.5 h-3.5" />
              <span>فترة مخصصة</span>
            </button>

            <button
              onClick={() => setFilterMode('all')}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 cursor-pointer ${
                filterMode === 'all'
                  ? 'bg-amber-500 text-slate-950 shadow-md shadow-amber-500/20'
                  : 'bg-slate-800/80 text-slate-300 hover:text-white hover:bg-slate-800'
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              <span>كافة السجلات</span>
            </button>
          </div>

          <div className="text-xs font-bold text-amber-400 bg-amber-500/10 border border-amber-500/20 px-3 py-1.5 rounded-xl flex items-center gap-1.5">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
            <span>{getTimeframeTitle()}</span>
          </div>
        </div>

        {/* Date Inputs according to active Mode */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          
          {filterMode === 'daily' && (
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-bold text-slate-400">التاريخ المحدد:</span>
              <input
                type="date"
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                className="bg-slate-950 border border-slate-700 rounded-xl px-3 py-1.5 text-xs text-white focus:outline-none focus:border-amber-500"
              />
              <div className="flex items-center gap-1">
                <button
                  onClick={() => setQuickDate(0)}
                  className={`px-2.5 py-1.5 rounded-lg text-xs font-medium transition cursor-pointer border ${
                    selectedDate === todayStr 
                      ? 'bg-amber-500/20 border-amber-500 text-amber-300' 
                      : 'bg-slate-800 border-slate-700 text-slate-300 hover:text-white'
                  }`}
                >
                  اليوم
                </button>
                <button
                  onClick={() => setQuickDate(1)}
                  className="px-2.5 py-1.5 rounded-lg text-xs font-medium bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white border border-slate-700 transition cursor-pointer"
                >
                  أمس
                </button>
                <button
                  onClick={() => setQuickDate(2)}
                  className="px-2.5 py-1.5 rounded-lg text-xs font-medium bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white border border-slate-700 transition cursor-pointer"
                >
                  أول أمس
                </button>
              </div>
            </div>
          )}

          {filterMode === 'monthly' && (
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-bold text-slate-400">اختر الشهر:</span>
              <select
                value={selectedMonth}
                onChange={(e) => setSelectedMonth(e.target.value)}
                className="bg-slate-950 border border-slate-700 rounded-xl px-3 py-1.5 text-xs text-white focus:outline-none focus:border-amber-500"
              >
                {availableMonths.map(m => (
                  <option key={m} value={m}>
                    شهر {m}
                  </option>
                ))}
              </select>
            </div>
          )}

          {filterMode === 'custom' && (
            <div className="flex flex-wrap items-center gap-3">
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-slate-400">من:</span>
                <input
                  type="date"
                  value={customStartDate}
                  onChange={(e) => setCustomStartDate(e.target.value)}
                  className="bg-slate-950 border border-slate-700 rounded-xl px-3 py-1.5 text-xs text-white focus:outline-none focus:border-amber-500"
                />
              </div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-slate-400">إلى:</span>
                <input
                  type="date"
                  value={customEndDate}
                  onChange={(e) => setCustomEndDate(e.target.value)}
                  className="bg-slate-950 border border-slate-700 rounded-xl px-3 py-1.5 text-xs text-white focus:outline-none focus:border-amber-500"
                />
              </div>
            </div>
          )}

          {/* Payment Method Filter Pills */}
          <div className="flex items-center gap-1.5 bg-slate-950 p-1 rounded-xl border border-slate-800">
            <span className="text-[11px] text-slate-400 font-bold px-2">الوسيلة:</span>
            {[
              { id: 'all', label: 'الكل' },
              { id: 'cash', label: 'كاش الخزنة' },
              { id: 'bank_transfer', label: 'تحويل بنكي' },
              { id: 'check', label: 'شيك' }
            ].map((m) => (
              <button
                key={m.id}
                onClick={() => setPaymentMethodFilter(m.id as any)}
                className={`px-2.5 py-1 rounded-lg text-xs font-medium transition cursor-pointer ${
                  paymentMethodFilter === m.id
                    ? 'bg-amber-500 text-slate-950 font-bold'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* 3. THE 4 MANDATORY SUMMARY CARDS */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        
        {/* Card 1: Start / Opening Balance (الرصيد الافتتاحي) */}
        <motion.div 
          whileHover={{ y: -2 }}
          className="bg-slate-900/90 border border-slate-800 rounded-2xl p-5 shadow-lg relative overflow-hidden flex flex-col justify-between"
        >
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-xs font-bold">1. الرصيد الافتتاحي</span>
            <div className="p-2 bg-blue-500/10 border border-blue-500/20 text-blue-400 rounded-xl">
              <Landmark className="w-4 h-4" />
            </div>
          </div>

          <div>
            <div className="text-2xl font-black text-white font-mono tracking-tight">
              {openingBalance.toLocaleString()}{' '}
              <span className="text-xs font-normal text-slate-400">جنيه</span>
            </div>
            <div className="flex items-center justify-between mt-2 pt-2 border-t border-slate-800/80">
              <span className="text-[11px] text-slate-400">رصيد بداية الفترة</span>
              <button
                onClick={() => {
                  setTempOpeningBalance(openingBalance);
                  setIsEditingOpeningBalance(true);
                }}
                className="text-[11px] text-amber-400 hover:text-amber-300 font-bold transition cursor-pointer underline"
              >
                تعديل الرصيد
              </button>
            </div>
          </div>
        </motion.div>

        {/* Card 2: Total Inflows / Receipts (إجمالي المقبوضات) */}
        <motion.div 
          whileHover={{ y: -2 }}
          className="bg-slate-900/90 border border-emerald-500/30 rounded-2xl p-5 shadow-lg relative overflow-hidden flex flex-col justify-between"
        >
          <div className="absolute top-0 right-0 w-24 h-24 bg-emerald-500/10 rounded-full blur-2xl pointer-events-none"></div>
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-xs font-bold text-emerald-400 flex items-center gap-1.5">
              <ArrowDownLeft className="w-3.5 h-3.5" />
              <span>2. إجمالي المقبوضات (الوارد)</span>
            </span>
            <div className="p-2 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 rounded-xl">
              <TrendingUp className="w-4 h-4" />
            </div>
          </div>

          <div>
            <div className="text-2xl font-black text-emerald-400 font-mono tracking-tight">
              +{totalInflows.toLocaleString()}{' '}
              <span className="text-xs font-normal text-emerald-300/80">جنيه</span>
            </div>
            <div className="flex items-center justify-between mt-2 pt-2 border-t border-slate-800/80 text-[11px] text-slate-400">
              <span>تحصيلات عملاء وإيرادات</span>
              <span className="font-bold text-emerald-400">{filteredMovements.filter(m => m.type === 'inflow').length} حركة</span>
            </div>
          </div>
        </motion.div>

        {/* Card 3: Total Outflows / Disbursements (إجمالي المدفوعات والمصروفات) */}
        <motion.div 
          whileHover={{ y: -2 }}
          className="bg-slate-900/90 border border-red-500/30 rounded-2xl p-5 shadow-lg relative overflow-hidden flex flex-col justify-between"
        >
          <div className="absolute top-0 right-0 w-24 h-24 bg-red-500/10 rounded-full blur-2xl pointer-events-none"></div>
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-xs font-bold text-red-400 flex items-center gap-1.5">
              <ArrowUpRight className="w-3.5 h-3.5" />
              <span>3. إجمالي المدفوعات (المنصرف)</span>
            </span>
            <div className="p-2 bg-red-500/10 border border-red-500/20 text-red-400 rounded-xl">
              <TrendingDown className="w-4 h-4" />
            </div>
          </div>

          <div>
            <div className="text-2xl font-black text-red-400 font-mono tracking-tight">
              -{totalOutflows.toLocaleString()}{' '}
              <span className="text-xs font-normal text-red-300/80">جنيه</span>
            </div>
            <div className="flex items-center justify-between mt-2 pt-2 border-t border-slate-800/80 text-[11px] text-slate-400">
              <span>موردين ومصروفات وسلف</span>
              <span className="font-bold text-red-400">{filteredMovements.filter(m => m.type === 'outflow').length} حركة</span>
            </div>
          </div>
        </motion.div>

        {/* Card 4: Expected Treasury Balance (الرصيد المتوقع بالخزنة) */}
        <motion.div 
          whileHover={{ y: -2 }}
          className={`bg-slate-900/90 border rounded-2xl p-5 shadow-lg relative overflow-hidden flex flex-col justify-between ${
            expectedBalance >= 0 
              ? 'border-amber-500/50 bg-gradient-to-br from-slate-900 to-amber-950/20' 
              : 'border-red-500/60 bg-gradient-to-br from-slate-900 to-red-950/20'
          }`}
        >
          <div className="absolute top-0 right-0 w-24 h-24 bg-amber-500/15 rounded-full blur-2xl pointer-events-none"></div>
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-xs font-bold text-amber-400 flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>4. الرصيد المتوقع بالخزنة</span>
            </span>
            <div className="p-2 bg-amber-500/10 border border-amber-500/20 text-amber-400 rounded-xl">
              <Wallet className="w-4 h-4" />
            </div>
          </div>

          <div>
            <div className={`text-2xl font-black font-mono tracking-tight ${
              expectedBalance >= 0 ? 'text-amber-400' : 'text-red-400'
            }`}>
              {expectedBalance.toLocaleString()}{' '}
              <span className="text-xs font-normal text-slate-400">جنيه</span>
            </div>
            <div className="mt-2 pt-2 border-t border-slate-800/80 text-[10px] text-slate-400">
              المعادلة: <strong className="font-mono text-slate-300">{openingBalance.toLocaleString()} + {totalInflows.toLocaleString()} - {totalOutflows.toLocaleString()}</strong>
            </div>
          </div>
        </motion.div>

      </div>

      {/* 4. Financial Distribution Summary Panels */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        
        {/* Outflow Breakdown */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 space-y-3">
          <div className="flex items-center justify-between border-b border-slate-800 pb-2">
            <h3 className="text-xs font-bold text-slate-300 flex items-center gap-2">
              <TrendingDown className="w-4 h-4 text-red-400" />
              <span>توزيع المنصرفات والمدفوعات</span>
            </h3>
            <span className="text-xs font-mono font-bold text-red-400">-{totalOutflows.toLocaleString()} ج</span>
          </div>

          <div className="space-y-2 text-xs">
            <div className="flex justify-between items-center bg-slate-950 p-2 rounded-xl">
              <span className="text-slate-400 flex items-center gap-1.5">
                <Briefcase className="w-3.5 h-3.5 text-amber-500" />
                <span>سداد دفعات الموردين:</span>
              </span>
              <span className="font-mono font-bold text-slate-200">{breakdown.supplierPayments.toLocaleString()} ج</span>
            </div>

            <div className="flex justify-between items-center bg-slate-950 p-2 rounded-xl">
              <span className="text-slate-400 flex items-center gap-1.5">
                <Landmark className="w-3.5 h-3.5 text-blue-400" />
                <span>المصروفات التشغيلية:</span>
              </span>
              <span className="font-mono font-bold text-slate-200">{breakdown.operatingExpenses.toLocaleString()} ج</span>
            </div>

            <div className="flex justify-between items-center bg-slate-950 p-2 rounded-xl">
              <span className="text-slate-400 flex items-center gap-1.5">
                <Users className="w-3.5 h-3.5 text-emerald-400" />
                <span>مرتبات ومسيرات الأجور:</span>
              </span>
              <span className="font-mono font-bold text-slate-200">{breakdown.salariesPaid.toLocaleString()} ج</span>
            </div>

            <div className="flex justify-between items-center bg-slate-950 p-2 rounded-xl">
              <span className="text-slate-400 flex items-center gap-1.5">
                <DollarSign className="w-3.5 h-3.5 text-purple-400" />
                <span>سلفيات العمال:</span>
              </span>
              <span className="font-mono font-bold text-slate-200">{breakdown.advancesGranted.toLocaleString()} ج</span>
            </div>
          </div>
        </div>

        {/* Inflow Breakdown */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 space-y-3">
          <div className="flex items-center justify-between border-b border-slate-800 pb-2">
            <h3 className="text-xs font-bold text-slate-300 flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-emerald-400" />
              <span>توزيع المقبوضات والوارد</span>
            </h3>
            <span className="text-xs font-mono font-bold text-emerald-400">+{totalInflows.toLocaleString()} ج</span>
          </div>

          <div className="space-y-2 text-xs">
            <div className="flex justify-between items-center bg-slate-950 p-2.5 rounded-xl">
              <span className="text-slate-400 flex items-center gap-1.5">
                <Building className="w-3.5 h-3.5 text-amber-500" />
                <span>تحصيلات ودفعات العملاء:</span>
              </span>
              <span className="font-mono font-bold text-slate-200">{breakdown.customerCollections.toLocaleString()} ج</span>
            </div>

            <div className="flex justify-between items-center bg-slate-950 p-2.5 rounded-xl">
              <span className="text-slate-400 flex items-center gap-1.5">
                <Landmark className="w-3.5 h-3.5 text-emerald-400" />
                <span>إيرادات ومقبوضات مباشرة:</span>
              </span>
              <span className="font-mono font-bold text-slate-200">{breakdown.directRevenues.toLocaleString()} ج</span>
            </div>
          </div>
        </div>

        {/* Payment Channels Breakdown */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 space-y-3">
          <div className="flex items-center justify-between border-b border-slate-800 pb-2">
            <h3 className="text-xs font-bold text-slate-300 flex items-center gap-2">
              <CreditCard className="w-4 h-4 text-amber-400" />
              <span>صافي القنوات المالية</span>
            </h3>
            <span className="text-xs font-bold text-slate-400">صافي التدفق</span>
          </div>

          <div className="space-y-2 text-xs">
            <div className="flex justify-between items-center bg-slate-950 p-2 rounded-xl">
              <span className="text-slate-400">نقداً (كاش الخزنة الفعلي):</span>
              <span className={`font-mono font-bold ${breakdown.cashTotal >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                {breakdown.cashTotal >= 0 ? '+' : ''}{breakdown.cashTotal.toLocaleString()} ج
              </span>
            </div>

            <div className="flex justify-between items-center bg-slate-950 p-2 rounded-xl">
              <span className="text-slate-400">تحويلات بنكية وإيداعات:</span>
              <span className={`font-mono font-bold ${breakdown.bankTotal >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                {breakdown.bankTotal >= 0 ? '+' : ''}{breakdown.bankTotal.toLocaleString()} ج
              </span>
            </div>

            <div className="flex justify-between items-center bg-slate-950 p-2 rounded-xl">
              <span className="text-slate-400">شيكات مصرفية:</span>
              <span className={`font-mono font-bold ${breakdown.checkTotal >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                {breakdown.checkTotal >= 0 ? '+' : ''}{breakdown.checkTotal.toLocaleString()} ج
              </span>
            </div>
          </div>
        </div>

      </div>

      {/* 5. Detailed Cash Movement Ledger / Transactions Table */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-4 shadow-xl">
        
        {/* Table Filters Header */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 border-b border-slate-800 pb-3">
          <div>
            <h2 className="text-sm font-bold text-white flex items-center gap-2">
              <FileSpreadsheet className="w-4 h-4 text-amber-500" />
              <span>دفتر يومية حركة الخزنة والتدفقات ({filteredMovements.length} حركة مسجلة)</span>
            </h2>
            <p className="text-[11px] text-slate-400 mt-0.5">
              عرض مفصل لكل حركة واردة أو منصرفة مع تصنيفها وطريقة الدفع
            </p>
          </div>

          {/* Table quick category & search controls */}
          <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
            {/* Movement Type Filter */}
            <select
              value={movementTypeFilter}
              onChange={(e) => setMovementTypeFilter(e.target.value as any)}
              className="bg-slate-950 border border-slate-700 rounded-xl px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-amber-500"
            >
              <option value="all">كافة الحركات (وارد + منصرف)</option>
              <option value="inflow">المقبوضات (وارد فقط)</option>
              <option value="outflow">المدفوعات (منصرف فقط)</option>
            </select>

            {/* Category Filter */}
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="bg-slate-950 border border-slate-700 rounded-xl px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-amber-500"
            >
              <option value="all">كافة التصنيفات</option>
              <option value="customer_payment">تحصيلات العملاء</option>
              <option value="general_revenue">إيرادات مباشرة</option>
              <option value="supplier_payment">دفعات الموردين</option>
              <option value="operating_expense">مصروفات تشغيلية</option>
              <option value="salary_payout">مرتبات عمال</option>
              <option value="worker_advance">سلفيات عمال</option>
            </select>

            {/* Search Box */}
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-500 absolute right-2.5 top-2.5 pointer-events-none" />
              <input
                type="text"
                placeholder="بحث باسم الطرف، البيان..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="bg-slate-950 border border-slate-700 rounded-xl pr-8 pl-3 py-1.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-amber-500"
              />
            </div>
          </div>
        </div>

        {/* Transactions Table */}
        {filteredMovements.length > 0 ? (
          <div className="border border-slate-800 rounded-xl overflow-hidden bg-slate-950">
            <div className="overflow-x-auto">
              <table className="w-full text-right text-xs">
                <thead className="bg-slate-900/90 text-slate-400 border-b border-slate-800">
                  <tr>
                    <th className="p-3 font-bold">التاريخ</th>
                    <th className="p-3 font-bold">نوع الحركة</th>
                    <th className="p-3 font-bold">الطرف المعني / المستفيد</th>
                    <th className="p-3 font-bold">التصنيف</th>
                    <th className="p-3 font-bold">طريقة الدفع</th>
                    <th className="p-3 font-bold">البيان / ملاحظات</th>
                    <th className="p-3 font-bold text-left">المبلغ</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60 text-slate-300">
                  {filteredMovements.map((m) => {
                    const isInflow = m.type === 'inflow';
                    return (
                      <tr key={m.id} className="hover:bg-slate-900/40 transition">
                        <td className="p-3 font-mono text-slate-400 whitespace-nowrap">
                          {m.date}
                        </td>
                        <td className="p-3 whitespace-nowrap">
                          <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold ${
                            isInflow 
                              ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' 
                              : 'bg-red-500/10 text-red-400 border border-red-500/20'
                          }`}>
                            {isInflow ? (
                              <>
                                <ArrowDownLeft className="w-3 h-3 text-emerald-400" />
                                <span>وارد (مقبوضات)</span>
                              </>
                            ) : (
                              <>
                                <ArrowUpRight className="w-3 h-3 text-red-400" />
                                <span>منصرف (مدفوعات)</span>
                              </>
                            )}
                          </span>
                        </td>
                        <td className="p-3 font-bold text-white whitespace-nowrap">
                          <div className="flex items-center gap-1.5">
                            <span>{m.entityName}</span>
                            <span className="text-[10px] bg-slate-800 text-slate-400 px-1.5 py-0.2 rounded font-normal">
                              {m.entityTypeLabel}
                            </span>
                          </div>
                        </td>
                        <td className="p-3 text-slate-300 whitespace-nowrap">
                          {m.categoryLabel}
                        </td>
                        <td className="p-3 text-slate-400 whitespace-nowrap">
                          <span className="px-2 py-0.5 rounded bg-slate-900 border border-slate-800 text-[11px]">
                            {m.paymentMethodLabel}
                          </span>
                        </td>
                        <td className="p-3 text-slate-400 max-w-xs truncate" title={m.notes}>
                          {m.notes || '—'}
                        </td>
                        <td className={`p-3 font-mono font-extrabold text-left whitespace-nowrap ${
                          isInflow ? 'text-emerald-400' : 'text-red-400'
                        }`}>
                          {isInflow ? '+' : '-'}{m.amount.toLocaleString()} جنيه
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        ) : (
          <div className="text-center py-12 text-slate-500 bg-slate-950/40 rounded-xl border border-slate-800 space-y-2">
            <AlertCircle className="w-6 h-6 text-slate-600 mx-auto" />
            <p className="text-xs font-bold text-slate-400">لا توجد حركات مالية مسجلة بالفترة المحددة.</p>
            <p className="text-[11px] text-slate-600">يمكنك تغيير التاريخ أو الفلتر أعلاه لعرض السجلات المالية الأخرى.</p>
          </div>
        )}

      </div>

      {/* 6. MODAL: EDIT OPENING BALANCE */}
      <AnimatePresence>
        {isEditingOpeningBalance && (
          <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center z-50 p-4">
            <motion.div 
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-slate-950 border border-slate-800 rounded-2xl p-6 w-full max-w-md text-right shadow-2xl space-y-4"
            >
              <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                <h3 className="text-sm font-bold text-white flex items-center gap-2">
                  <Landmark className="w-4 h-4 text-amber-500" />
                  <span>تعديل الرصيد الافتتاحي للخزنة</span>
                </h3>
              </div>

              <p className="text-xs text-slate-400 leading-relaxed">
                الرصيد الافتتاحي يمثل القيمة النقدية المتوفرة بالخزنة قبل بدء تسجيل الحركات اليومية.
              </p>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-300">مبلغ الرصيد الافتتاحي (جنيه):</label>
                <input
                  type="number"
                  value={tempOpeningBalance}
                  onChange={(e) => setTempOpeningBalance(Number(e.target.value) || 0)}
                  placeholder="0"
                  className="w-full bg-slate-900 border border-slate-700 rounded-xl p-3 text-sm text-white font-mono text-left focus:outline-none focus:border-amber-500"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsEditingOpeningBalance(false)}
                  className="px-4 py-2 bg-slate-900 text-slate-400 hover:text-white rounded-xl text-xs font-bold transition cursor-pointer"
                >
                  إلغاء
                </button>
                <button
                  type="button"
                  onClick={handleSaveOpeningBalance}
                  className="px-5 py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 rounded-xl text-xs font-bold transition shadow-lg shadow-amber-500/10 cursor-pointer"
                >
                  حفظ الرصيد الافتتاحي
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* 7. MODAL: PRINT TREASURY RECONCILIATION SLIP (محضر جرد الخزنة) */}
      <AnimatePresence>
        {isPrintModalOpen && (
          <div className="fixed inset-0 bg-slate-950/85 backdrop-blur-sm flex items-center justify-center z-50 p-2 sm:p-4">
            <motion.div 
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white text-slate-950 rounded-2xl w-full max-w-3xl max-h-[90vh] overflow-y-auto p-6 sm:p-8 space-y-6 shadow-2xl text-right"
              dir="rtl"
            >
              {/* Slip Header */}
              <div className="flex justify-between items-start border-b-2 border-slate-900 pb-4">
                <div>
                  <h2 className="text-xl font-black text-slate-900">محضر جرد وتسوية الخزنة اليومي</h2>
                  <p className="text-xs text-slate-600 font-bold mt-1">نظام إدارة مصنع الكرتون ERP — مراقب الخزنة</p>
                  <p className="text-xs text-slate-500 font-mono mt-0.5">الفترة: {getTimeframeTitle()}</p>
                </div>
                <div className="text-left text-xs font-mono text-slate-600">
                  <div>تاريخ الطباعة: {new Date().toLocaleDateString('ar-EG')}</div>
                  <div>وقت الطباعة: {new Date().toLocaleTimeString('ar-EG')}</div>
                </div>
              </div>

              {/* Summary Metrics Table */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-slate-100 p-4 rounded-xl border border-slate-300">
                <div className="text-center border-l border-slate-300 last:border-0">
                  <div className="text-[11px] text-slate-600 font-bold">الرصيد الافتتاحي</div>
                  <div className="text-sm font-black text-slate-900 font-mono mt-1">{openingBalance.toLocaleString()} ج</div>
                </div>
                <div className="text-center border-l border-slate-300 last:border-0">
                  <div className="text-[11px] text-emerald-700 font-bold">إجمالي الوارد (مقبوضات)</div>
                  <div className="text-sm font-black text-emerald-700 font-mono mt-1">+{totalInflows.toLocaleString()} ج</div>
                </div>
                <div className="text-center border-l border-slate-300 last:border-0">
                  <div className="text-[11px] text-red-700 font-bold">إجمالي المنصرف (مدفوعات)</div>
                  <div className="text-sm font-black text-red-700 font-mono mt-1">-{totalOutflows.toLocaleString()} ج</div>
                </div>
                <div className="text-center">
                  <div className="text-[11px] text-amber-800 font-bold">الرصيد الدفتري المتوقع</div>
                  <div className="text-sm font-black text-slate-900 font-mono mt-1">{expectedBalance.toLocaleString()} ج</div>
                </div>
              </div>

              {/* Transactions List in Print View */}
              <div className="space-y-2">
                <h4 className="text-xs font-bold text-slate-800 border-b border-slate-300 pb-1">
                  بيان بالحركات المالية المسجلة بالفترة ({filteredMovements.length} حركة):
                </h4>
                <table className="w-full text-right text-xs border border-slate-300">
                  <thead className="bg-slate-200 text-slate-800 border-b border-slate-300">
                    <tr>
                      <th className="p-2">التاريخ</th>
                      <th className="p-2">النوع</th>
                      <th className="p-2">الطرف / المستفيد</th>
                      <th className="p-2">التصنيف</th>
                      <th className="p-2">الوسيلة</th>
                      <th className="p-2 text-left">المبلغ</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {filteredMovements.slice(0, 30).map((m) => (
                      <tr key={m.id}>
                        <td className="p-2 font-mono text-slate-600">{m.date}</td>
                        <td className="p-2 font-bold">{m.type === 'inflow' ? 'وارد (+)' : 'منصرف (-)'}</td>
                        <td className="p-2 font-medium">{m.entityName}</td>
                        <td className="p-2 text-slate-600">{m.categoryLabel}</td>
                        <td className="p-2 text-slate-600">{m.paymentMethodLabel}</td>
                        <td className="p-2 font-mono font-bold text-left">
                          {m.type === 'inflow' ? '+' : '-'}{m.amount.toLocaleString()} ج
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {filteredMovements.length > 30 && (
                  <p className="text-[10px] text-slate-500 italic text-center">
                    ... تم عرض أول 30 حركة فقط لغايات التلخيص بالمحضر المطبوع.
                  </p>
                )}
              </div>

              {/* Signatures Block */}
              <div className="grid grid-cols-3 gap-4 pt-6 border-t-2 border-slate-900 text-xs font-bold text-center text-slate-800">
                <div className="space-y-8">
                  <div>أمين الخزنة المسؤول</div>
                  <div className="text-slate-400">............................</div>
                </div>
                <div className="space-y-8">
                  <div>المحاسب المالي</div>
                  <div className="text-slate-400">............................</div>
                </div>
                <div className="space-y-8">
                  <div>اعتماد المدير العام</div>
                  <div className="text-slate-400">............................</div>
                </div>
              </div>

              {/* Buttons */}
              <div className="flex justify-end gap-2 pt-4 border-t border-slate-200 no-print">
                <button
                  type="button"
                  onClick={() => setIsPrintModalOpen(false)}
                  className="px-4 py-2 bg-slate-200 hover:bg-slate-300 text-slate-800 rounded-xl text-xs font-bold transition cursor-pointer"
                >
                  إغلاق
                </button>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="px-5 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold transition flex items-center gap-2 cursor-pointer"
                >
                  <Printer className="w-4 h-4" />
                  <span>طباعة المحضر الآن</span>
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

    </div>
  );
}
