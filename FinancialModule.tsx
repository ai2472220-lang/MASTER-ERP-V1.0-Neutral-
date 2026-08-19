/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Receipt, Search, Plus, Edit2, Trash2, Calendar, 
  Filter, X, Check, Tag, Wallet, ArrowDownRight,
  Sparkles, RefreshCw, Layers
} from 'lucide-react';
import { Expense, Revenue, Customer } from '../types';

interface FinancialModuleProps {
  expenses: Expense[];
  revenues?: Revenue[];
  customers?: Customer[];
  expenseCategories?: string[];
  onSaveExpenses: (expenses: Expense[]) => void;
  onSaveRevenues?: (revenues: Revenue[]) => void;
  onSaveExpenseCategories?: (categories: string[]) => void;
  userRole: string;
}

// Baseline primary expense categories
const BASELINE_CATEGORIES = [
  'الإيجار',
  'الكهرباء',
  'تصليح أعطال وصيانة',
  'نثريات ومواد تشغيل',
  'طعام ووجبات',
  'إيجار سيارة / نقل',
  'أخرى'
];

// Helper to translate and format legacy or code categories to clean Arabic text
export const formatExpenseCategory = (cat: string): string => {
  if (!cat) return 'أخرى';
  switch (cat) {
    case 'rent':
    case 'إيجار':
    case 'إيجار مبانى ومصانع ومساحات تخزينية':
      return 'الإيجار';
    case 'electricity_water':
    case 'كهرباء':
    case 'كهرباء ومياه وغاز صناعي':
      return 'الكهرباء';
    case 'maintenance':
    case 'صيانة':
    case 'صيانة وإصلاحات فنية وآلات':
      return 'تصليح أعطال وصيانة';
    case 'raw_materials':
    case 'خامات':
    case 'نثريات':
    case 'خامات ومستلزمات بكر الكرتون ونشا وغراء':
      return 'نثريات ومواد تشغيل';
    case 'food':
    case 'طعام':
    case 'طعام ووجبات':
      return 'طعام ووجبات';
    case 'transportation':
    case 'نقل':
    case 'نقل ولوجستيات وشحن سيارات':
      return 'إيجار سيارة / نقل';
    case 'salaries':
    case 'رواتب':
    case 'رواتب وعمالة وتأمينات':
      return 'رواتب وعمالة';
    case 'other':
    case 'أخرى':
    case 'إضافي وأخرى وطوارئ':
      return 'أخرى';
    default:
      return cat;
  }
};

export default function FinancialModule({
  expenses,
  expenseCategories = [],
  onSaveExpenses,
  onSaveExpenseCategories,
  userRole
}: FinancialModuleProps) {
  // Search and Filter States
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [selectedPeriod, setSelectedPeriod] = useState<string>('all');

  // Modal / Form States
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingExpenseId, setEditingExpenseId] = useState<string | null>(null);

  // Form Fields
  const [formCategory, setFormCategory] = useState<string>(BASELINE_CATEGORIES[0]);
  const [formAmount, setFormAmount] = useState<string>('');
  const [formDate, setFormDate] = useState<string>(() => new Date().toISOString().substring(0, 10));
  const [formPaymentMethod, setFormPaymentMethod] = useState<Expense['paymentMethod']>('cash');
  const [formPaidTo, setFormPaidTo] = useState<string>('');
  const [formNotes, setFormNotes] = useState<string>('');

  // Add custom category inline in form
  const [isAddingNewCat, setIsAddingNewCat] = useState(false);
  const [newCatInput, setNewCatInput] = useState('');

  // Consolidated list of available categories
  const allCategories = useMemo(() => {
    const set = new Set<string>(BASELINE_CATEGORIES);
    if (expenseCategories && expenseCategories.length > 0) {
      expenseCategories.forEach(cat => {
        const formatted = formatExpenseCategory(cat);
        if (formatted) set.add(formatted);
      });
    }
    // Also include any custom categories present in existing expense records
    expenses.forEach(e => {
      if (e.category) {
        const formatted = formatExpenseCategory(e.category);
        if (formatted) set.add(formatted);
      }
    });
    return Array.from(set);
  }, [expenseCategories, expenses]);

  // Extract unique available months from expenses for time filtering
  const availableMonths = useMemo(() => {
    const monthsSet = new Set<string>();
    expenses.forEach(e => {
      if (e.date && e.date.length >= 7) {
        monthsSet.add(e.date.substring(0, 7));
      }
    });
    // Ensure current month is included
    const currentMonth = new Date().toISOString().substring(0, 7);
    monthsSet.add(currentMonth);
    return Array.from(monthsSet).sort().reverse();
  }, [expenses]);

  // Filter expenses based on search, category, and period
  const filteredExpenses = useMemo(() => {
    const todayStr = new Date().toISOString().substring(0, 10);
    const currentMonthStr = todayStr.substring(0, 7);

    return expenses.filter(exp => {
      // Category filter
      if (selectedCategory !== 'all') {
        const expCatFormatted = formatExpenseCategory(exp.category);
        if (expCatFormatted !== selectedCategory && exp.category !== selectedCategory) {
          return false;
        }
      }

      // Period filter
      if (selectedPeriod === 'today') {
        if (exp.date !== todayStr) return false;
      } else if (selectedPeriod === 'this_month') {
        if (!exp.date || !exp.date.startsWith(currentMonthStr)) return false;
      } else if (selectedPeriod !== 'all') {
        // Specific YYYY-MM
        if (!exp.date || !exp.date.startsWith(selectedPeriod)) return false;
      }

      // Search query (matches description/paidTo, category, notes, or amount)
      if (search.trim()) {
        const q = search.trim().toLowerCase();
        const paidToMatch = (exp.paidTo || '').toLowerCase().includes(q);
        const notesMatch = (exp.notes || '').toLowerCase().includes(q);
        const catMatch = formatExpenseCategory(exp.category).toLowerCase().includes(q);
        const amountMatch = exp.amount.toString().includes(q);
        if (!paidToMatch && !notesMatch && !catMatch && !amountMatch) {
          return false;
        }
      }

      return true;
    });
  }, [expenses, selectedCategory, selectedPeriod, search]);

  // Total amount for the currently filtered expenses
  const totalFilteredExpenses = useMemo(() => {
    return filteredExpenses.reduce((sum, e) => sum + (Number(e.amount) || 0), 0);
  }, [filteredExpenses]);

  // Open Form for Adding New Expense
  const handleOpenAddForm = () => {
    setEditingExpenseId(null);
    setFormCategory(BASELINE_CATEGORIES[0]);
    setFormAmount('');
    setFormDate(new Date().toISOString().substring(0, 10));
    setFormPaymentMethod('cash');
    setFormPaidTo('');
    setFormNotes('');
    setIsAddingNewCat(false);
    setNewCatInput('');
    setIsFormOpen(true);
  };

  // Open Form for Editing an Existing Expense
  const handleOpenEditForm = (expense: Expense) => {
    setEditingExpenseId(expense.id);
    setFormCategory(formatExpenseCategory(expense.category));
    setFormAmount(expense.amount.toString());
    setFormDate(expense.date || new Date().toISOString().substring(0, 10));
    setFormPaymentMethod(expense.paymentMethod || 'cash');
    setFormPaidTo(expense.paidTo || '');
    setFormNotes(expense.notes || '');
    setIsAddingNewCat(false);
    setNewCatInput('');
    setIsFormOpen(true);
  };

  // Save Expense (Create or Update)
  const handleSubmitExpense = (e: React.FormEvent) => {
    e.preventDefault();

    const numericAmount = parseFloat(formAmount);
    if (!numericAmount || numericAmount <= 0) {
      alert('يرجى إدخال مبلغ صحيح للمصروف');
      return;
    }

    if (!formPaidTo.trim()) {
      alert('يرجى إدخال بيان المصروف (الجهة أو الغرض)');
      return;
    }

    if (editingExpenseId) {
      // Update existing expense
      const updatedList = expenses.map(exp => {
        if (exp.id === editingExpenseId) {
          return {
            ...exp,
            date: formDate || new Date().toISOString().substring(0, 10),
            category: formCategory,
            amount: numericAmount,
            paidTo: formPaidTo.trim(),
            notes: formNotes.trim() || undefined,
            paymentMethod: formPaymentMethod
          };
        }
        return exp;
      });
      onSaveExpenses(updatedList);
    } else {
      // Create new expense
      const newExpense: Expense = {
        id: 'exp-' + Date.now(),
        date: formDate || new Date().toISOString().substring(0, 10),
        category: formCategory,
        amount: numericAmount,
        paidTo: formPaidTo.trim(),
        notes: formNotes.trim() || undefined,
        paymentMethod: formPaymentMethod
      };
      onSaveExpenses([newExpense, ...expenses]);
    }

    setIsFormOpen(false);
  };

  // Add a new dynamic category
  const handleAddNewCategory = () => {
    const trimmed = newCatInput.trim();
    if (!trimmed) {
      alert('يرجى كتابة اسم البند الجديد أولاً');
      return;
    }

    // Check if duplicate
    const exists = allCategories.some(c => c.toLowerCase() === trimmed.toLowerCase());
    if (exists) {
      setFormCategory(trimmed);
      setIsAddingNewCat(false);
      setNewCatInput('');
      return;
    }

    // Save category
    const updatedCategories = [...(expenseCategories || []), trimmed];
    if (onSaveExpenseCategories) {
      onSaveExpenseCategories(updatedCategories);
    }
    setFormCategory(trimmed);
    setIsAddingNewCat(false);
    setNewCatInput('');
  };

  // Delete Expense
  const handleDeleteExpense = (id: string, description: string) => {
    if (userRole !== 'admin') {
      alert('حذف المصروفات متاح فقط لحساب المسؤول');
      return;
    }

    if (window.confirm(`هل ترغب بتأكيد حذف المصروف: "${description}"؟`)) {
      const updated = expenses.filter(e => e.id !== id);
      onSaveExpenses(updated);
    }
  };

  // Helper for Payment Method Label
  const getPaymentMethodLabel = (method: Expense['paymentMethod']) => {
    switch (method) {
      case 'cash':
        return { label: 'خزنة نقدية (كاش)', color: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' };
      case 'bank_transfer':
        return { label: 'تحويل بنكي', color: 'bg-blue-500/10 text-blue-400 border-blue-500/20' };
      case 'check':
        return { label: 'شيك مصرفي', color: 'bg-purple-500/10 text-purple-400 border-purple-500/20' };
      case 'credit':
        return { label: 'آجل / حساب', color: 'bg-amber-500/10 text-amber-400 border-amber-500/20' };
      default:
        return { label: 'نقدي', color: 'bg-slate-800 text-slate-300 border-slate-700' };
    }
  };

  return (
    <div className="space-y-6 text-right" dir="rtl">
      
      {/* 1. Header Section */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-[#1e293b]/40 border border-slate-800/80 p-5 rounded-2xl">
        <div className="space-y-1">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-amber-500/10 border border-amber-500/20 rounded-xl text-amber-400">
              <Receipt className="w-5 h-5" />
            </div>
            <h1 className="text-2xl font-black text-white tracking-tight">المصروفات</h1>
          </div>
          <p className="text-xs text-slate-400">تسجيل ومتابعة مصروفات المصنع</p>
        </div>

        <button
          onClick={handleOpenAddForm}
          className="bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs sm:text-sm px-4 py-2.5 rounded-xl flex items-center gap-2 shadow-lg shadow-amber-500/15 transition-all cursor-pointer hover:scale-[1.02] active:scale-[0.98]"
        >
          <Plus className="w-4 h-4 text-slate-950 stroke-[3]" />
          <span>تسجيل مصروف</span>
        </button>
      </div>

      {/* 2. Total Expenses Summary Card */}
      <div className="bg-[#1e293b]/30 border border-slate-800/80 rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-red-500/10 border border-red-500/20 rounded-xl text-red-400">
            <Wallet className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs text-slate-400 font-medium">
              {selectedPeriod === 'all' && selectedCategory === 'all' && !search
                ? 'إجمالي المصروفات'
                : 'إجمالي مصروفات الفترة والفلتر الحالي'}
            </div>
            <div className="text-2xl font-black text-red-400 font-mono tracking-tight mt-0.5">
              {totalFilteredExpenses.toLocaleString()} <span className="text-xs font-sans text-slate-400">جنيه</span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 text-xs text-slate-400 bg-slate-900/60 border border-slate-800 px-3 py-1.5 rounded-xl self-stretch sm:self-auto justify-between sm:justify-start">
          <span>عدد الحركات:</span>
          <span className="font-bold text-white font-mono">{filteredExpenses.length}</span>
        </div>
      </div>

      {/* 3. Search and Filters Bar */}
      <div className="bg-[#1e293b]/20 border border-slate-800 rounded-2xl p-4 space-y-3">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
          
          {/* Search Box */}
          <div className="md:col-span-5 relative">
            <Search className="w-4 h-4 text-slate-500 absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="بحث في البيان، الملاحظات، أو البند..."
              className="w-full bg-slate-900 border border-slate-800 pr-10 pl-4 py-2 text-xs rounded-xl text-white placeholder-slate-500 focus:outline-none focus:border-amber-500/60 transition"
            />
            {search && (
              <button 
                onClick={() => setSearch('')}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Category Filter */}
          <div className="md:col-span-4 flex items-center gap-2 bg-slate-900 border border-slate-800 rounded-xl px-3 py-1.5">
            <Tag className="w-3.5 h-3.5 text-amber-400 shrink-0" />
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="bg-transparent border-none text-xs text-white focus:outline-none w-full cursor-pointer py-0.5"
            >
              <option value="all" className="bg-slate-900 text-slate-300">جميع بنود المصروفات</option>
              {allCategories.map(cat => (
                <option key={cat} value={cat} className="bg-slate-900 text-white">
                  {cat}
                </option>
              ))}
            </select>
          </div>

          {/* Period Filter */}
          <div className="md:col-span-3 flex items-center gap-2 bg-slate-900 border border-slate-800 rounded-xl px-3 py-1.5">
            <Calendar className="w-3.5 h-3.5 text-amber-400 shrink-0" />
            <select
              value={selectedPeriod}
              onChange={(e) => setSelectedPeriod(e.target.value)}
              className="bg-transparent border-none text-xs text-white focus:outline-none w-full cursor-pointer py-0.5"
            >
              <option value="all" className="bg-slate-900 text-slate-300">كافة الفترات</option>
              <option value="today" className="bg-slate-900 text-amber-400">اليوم فقط</option>
              <option value="this_month" className="bg-slate-900 text-emerald-400">هذا الشهر الحالي</option>
              {availableMonths.map(m => (
                <option key={m} value={m} className="bg-slate-900 text-white font-mono">
                  شهر {m}
                </option>
              ))}
            </select>
          </div>

        </div>

        {/* Reset filter tag if filtered */}
        {(search || selectedCategory !== 'all' || selectedPeriod !== 'all') && (
          <div className="flex items-center justify-between pt-2 border-t border-slate-800/60 text-[11px] text-slate-400">
            <span>تم تطبيق الفلاتر: عرض {filteredExpenses.length} من أصل {expenses.length} مصروف</span>
            <button
              onClick={() => {
                setSearch('');
                setSelectedCategory('all');
                setSelectedPeriod('all');
              }}
              className="text-amber-400 hover:text-amber-300 underline font-bold cursor-pointer"
            >
              إعادة ضبط الفلاتر
            </button>
          </div>
        )}
      </div>

      {/* 4. Expenses Table */}
      <div className="bg-[#1e293b]/20 border border-slate-800 rounded-2xl overflow-hidden shadow-md">
        <div className="px-5 py-4 border-b border-slate-800 flex items-center justify-between">
          <h3 className="text-sm font-bold text-white flex items-center gap-2">
            <Layers className="w-4 h-4 text-amber-400" />
            قائمة المصروفات
          </h3>
          <span className="text-xs text-slate-400 font-mono">
            {filteredExpenses.length} حركة مسجلة
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-right text-xs">
            <thead>
              <tr className="bg-slate-950/70 text-slate-400 border-b border-slate-800 text-[11px] font-bold">
                <th className="px-5 py-3.5 whitespace-nowrap">التاريخ</th>
                <th className="px-4 py-3.5 whitespace-nowrap">البند</th>
                <th className="px-4 py-3.5">البيان</th>
                <th className="px-4 py-3.5 whitespace-nowrap">المبلغ</th>
                <th className="px-4 py-3.5 whitespace-nowrap">طريقة الدفع</th>
                <th className="px-5 py-3.5 text-center whitespace-nowrap">الإجراءات</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60 text-slate-300">
              {filteredExpenses.length > 0 ? (
                filteredExpenses.map((exp) => {
                  const payBadge = getPaymentMethodLabel(exp.paymentMethod);
                  return (
                    <tr key={exp.id} className="hover:bg-slate-800/40 transition">
                      
                      {/* Date */}
                      <td className="px-5 py-3.5 font-mono text-slate-400 whitespace-nowrap">
                        {exp.date || '-'}
                      </td>

                      {/* Category */}
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <span className="inline-block px-2.5 py-1 bg-slate-900 border border-slate-800 rounded-lg text-slate-200 text-[11px] font-medium">
                          {formatExpenseCategory(exp.category)}
                        </span>
                      </td>

                      {/* Description / PaidTo / Notes */}
                      <td className="px-4 py-3.5">
                        <div className="font-bold text-white max-w-[280px] sm:max-w-md truncate">
                          {exp.paidTo || 'مصروف تشغيلي'}
                        </div>
                        {exp.notes && (
                          <div className="text-[11px] text-slate-400 max-w-[280px] sm:max-w-md truncate mt-0.5">
                            {exp.notes}
                          </div>
                        )}
                      </td>

                      {/* Amount */}
                      <td className="px-4 py-3.5 font-black text-red-400 font-mono text-sm whitespace-nowrap">
                        {Number(exp.amount).toLocaleString()} <span className="text-[11px] font-sans font-normal text-slate-400">جنيه</span>
                      </td>

                      {/* Payment Method */}
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <span className={`inline-block px-2.5 py-1 rounded-lg text-[10px] font-bold border ${payBadge.color}`}>
                          {payBadge.label}
                        </span>
                      </td>

                      {/* Actions */}
                      <td className="px-5 py-3.5 text-center whitespace-nowrap">
                        <div className="flex items-center justify-center gap-1.5">
                          <button
                            onClick={() => handleOpenEditForm(exp)}
                            title="تعديل المصروف"
                            className="p-1.5 bg-slate-900 hover:bg-amber-500/10 text-slate-400 hover:text-amber-400 border border-slate-800 hover:border-amber-500/30 rounded-lg transition cursor-pointer"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>

                          {userRole === 'admin' ? (
                            <button
                              onClick={() => handleDeleteExpense(exp.id, exp.paidTo || formatExpenseCategory(exp.category))}
                              title="حذف المصروف"
                              className="p-1.5 bg-slate-900 hover:bg-red-500/10 text-slate-400 hover:text-red-400 border border-slate-800 hover:border-red-500/30 rounded-lg transition cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          ) : (
                            <span className="text-[10px] text-slate-600 px-1">محمي</span>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={6} className="px-4 py-12 text-center text-slate-500">
                    <div className="flex flex-col items-center justify-center gap-2">
                      <Receipt className="w-8 h-8 text-slate-600 stroke-[1.5]" />
                      <p className="text-xs">لا توجد مصروفات مسجلة تطابق خيارات البحث الحالية</p>
                      <button
                        onClick={handleOpenAddForm}
                        className="mt-1 text-xs text-amber-400 hover:underline font-bold"
                      >
                        + تسجيل مصروف جديد الآن
                      </button>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* 5. Add / Edit Expense Modal */}
      <AnimatePresence>
        {isFormOpen && (
          <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center z-50 p-4">
            <motion.div 
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-slate-900 border border-slate-800 rounded-2xl p-6 w-full max-w-lg text-right shadow-2xl space-y-4"
            >
              {/* Modal Header */}
              <div className="flex justify-between items-center pb-3.5 border-b border-slate-800">
                <h3 className="text-base font-bold text-white flex items-center gap-2">
                  <Receipt className="w-4 h-4 text-amber-500" />
                  {editingExpenseId ? 'تعديل مصروف' : 'تسجيل مصروف'}
                </h3>
                <button
                  onClick={() => setIsFormOpen(false)}
                  className="p-1.5 bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white rounded-lg transition cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Form */}
              <form onSubmit={handleSubmitExpense} className="space-y-4">
                
                {/* 1. Category Field with + Add Category */}
                <div className="space-y-1.5">
                  <div className="flex justify-between items-center">
                    <label className="text-xs font-bold text-slate-300">بند المصروف:</label>
                    {!isAddingNewCat ? (
                      <button
                        type="button"
                        onClick={() => setIsAddingNewCat(true)}
                        className="text-[11px] text-amber-400 hover:text-amber-300 font-bold flex items-center gap-1 cursor-pointer"
                      >
                        <Plus className="w-3 h-3" />
                        إضافة بند جديد
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setIsAddingNewCat(false)}
                        className="text-[11px] text-slate-400 hover:text-white cursor-pointer"
                      >
                        إلغاء
                      </button>
                    )}
                  </div>

                  {!isAddingNewCat ? (
                    <select
                      value={formCategory}
                      onChange={(e) => setFormCategory(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-800 px-3 py-2.5 text-xs rounded-xl text-white focus:outline-none focus:border-amber-500"
                    >
                      {allCategories.map((cat) => (
                        <option key={cat} value={cat}>{cat}</option>
                      ))}
                    </select>
                  ) : (
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={newCatInput}
                        onChange={(e) => setNewCatInput(e.target.value)}
                        placeholder="اسم البند الجديد (مثل: وقود، صيانة ماكينة، مياه...)"
                        autoFocus
                        className="w-full bg-slate-950 border border-slate-800 px-3 py-2 text-xs rounded-xl text-white focus:outline-none focus:border-amber-500"
                      />
                      <button
                        type="button"
                        onClick={handleAddNewCategory}
                        className="bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold px-3.5 py-2 text-xs rounded-xl whitespace-nowrap cursor-pointer transition"
                      >
                        إضافة
                      </button>
                    </div>
                  )}
                </div>

                {/* 2. Amount & Date */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-300">المبلغ (جنيه):</label>
                    <div className="relative">
                      <input
                        type="number"
                        required
                        min="0.01"
                        step="any"
                        value={formAmount}
                        onChange={(e) => setFormAmount(e.target.value)}
                        placeholder="0.00"
                        className="w-full bg-slate-950 border border-slate-800 px-3 py-2 text-xs rounded-xl text-white font-mono font-bold text-red-400 focus:outline-none focus:border-amber-500"
                      />
                      <span className="absolute left-3 top-1/2 -translate-y-1/2 text-[10px] text-slate-400">جنيه</span>
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-300">التاريخ:</label>
                    <input
                      type="date"
                      required
                      value={formDate}
                      onChange={(e) => setFormDate(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-800 px-3 py-2 text-xs rounded-xl text-white font-mono focus:outline-none focus:border-amber-500"
                    />
                  </div>
                </div>

                {/* 3. Payment Method */}
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-300">طريقة الدفع:</label>
                  <select
                    value={formPaymentMethod}
                    onChange={(e) => setFormPaymentMethod(e.target.value as Expense['paymentMethod'])}
                    className="w-full bg-slate-950 border border-slate-800 px-3 py-2.5 text-xs rounded-xl text-white focus:outline-none focus:border-amber-500"
                  >
                    <option value="cash">💵 خزنة نقدية (كاش الخزنة)</option>
                    <option value="bank_transfer">🏛️ تحويل بنكي</option>
                    <option value="check">📑 شيك مصرفي</option>
                    <option value="credit">⏳ آجل / على الحساب</option>
                  </select>
                </div>

                {/* 4. Description / PaidTo */}
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-300">البيان / تفاصيل المصروف:</label>
                  <input
                    type="text"
                    required
                    value={formPaidTo}
                    onChange={(e) => setFormPaidTo(e.target.value)}
                    placeholder="مثال: فاتورة كهرباء المصنع، شراء شحم وزيوت للماكينات، وجبات الوردية..."
                    className="w-full bg-slate-950 border border-slate-800 px-3 py-2.5 text-xs rounded-xl text-white focus:outline-none focus:border-amber-500"
                  />
                </div>

                {/* 5. Notes (Optional) */}
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-400">ملاحظات (اختياري):</label>
                  <textarea
                    value={formNotes}
                    onChange={(e) => setFormNotes(e.target.value)}
                    placeholder="أي ملاحظات أو تفاصيل إضافية..."
                    rows={2}
                    className="w-full bg-slate-950 border border-slate-800 px-3 py-2 text-xs rounded-xl text-white focus:outline-none focus:border-amber-500"
                  />
                </div>

                {/* Actions */}
                <div className="flex justify-end gap-2.5 pt-3 border-t border-slate-800">
                  <button
                    type="button"
                    onClick={() => setIsFormOpen(false)}
                    className="bg-slate-800 hover:bg-slate-700 text-slate-300 px-4 py-2 rounded-xl text-xs font-bold transition cursor-pointer"
                  >
                    إلغاء
                  </button>
                  <button
                    type="submit"
                    className="bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold px-5 py-2 rounded-xl text-xs flex items-center gap-1.5 cursor-pointer shadow-lg shadow-amber-500/10 transition"
                  >
                    <Check className="w-4 h-4 stroke-[3]" />
                    {editingExpenseId ? 'حفظ التعديل' : 'حفظ المصروف'}
                  </button>
                </div>

              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

    </div>
  );
}
