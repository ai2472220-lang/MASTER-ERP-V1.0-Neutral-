/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Users, Search, Plus, Edit, Trash2, Phone, Coins, Landmark, 
  Calendar, Check, X, Save, AlertCircle, DollarSign, Wallet,
  History, FileText, CreditCard, CheckCircle2, Layers, Eye,
  ArrowDownCircle, RefreshCw
} from 'lucide-react';
import { Employee, EmployeeAdvance, EmployeePayout, Expense } from '../types';
import { payrollService } from '../services/payrollService';

interface WorkersModuleProps {
  employees: Employee[];
  expenses: Expense[];
  onSaveEmployees: (employees: Employee[]) => void;
  onSaveExpenses: (expenses: Expense[]) => void;
  onSaveEmployeesAndExpenses?: (employees: Employee[], expenses: Expense[]) => void;
  userRole: string;
}

export default function WorkersModule({ 
  employees, 
  expenses,
  onSaveEmployees, 
  onSaveExpenses,
  onSaveEmployeesAndExpenses,
  userRole 
}: WorkersModuleProps) {
  // Main view navigation tab: 'payroll' (شيت الرواتب) vs 'advances' (إدارة السلف)
  const [viewMode, setViewMode] = useState<'payroll' | 'advances'>('payroll');

  // Search & Filter state
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  // Active Modals state
  const [isWorkerModalOpen, setIsWorkerModalOpen] = useState(false);
  const [editingEmp, setEditingEmp] = useState<Employee | null>(null);

  // Add Advance Modal state
  const [isAdvanceModalOpen, setIsAdvanceModalOpen] = useState(false);
  const [targetEmpForAdvance, setTargetEmpForAdvance] = useState<Employee | null>(null);
  const [advAmount, setAdvAmount] = useState<number>(1000);
  const [advDate, setAdvDate] = useState<string>(new Date().toISOString().substring(0, 10));
  const [advNotes, setAdvNotes] = useState<string>('');

  // Payout Confirmation Modal state
  const [disburseEmp, setDisburseEmp] = useState<Employee | null>(null);
  const [payAmount, setPayAmount] = useState<number>(0);
  const [payMethod, setPayMethod] = useState<'cash' | 'bank_transfer' | 'check'>('cash');
  const [payDate, setPayDate] = useState<string>(new Date().toISOString().substring(0, 10));
  const [payNotes, setPayNotes] = useState<string>('');

  // Repay Advance Sub-Modal state
  const [repayAdvTarget, setRepayAdvTarget] = useState<{ emp: Employee; adv: EmployeeAdvance } | null>(null);
  const [repayAmount, setRepayAmount] = useState<number>(0);

  // Worker Detail & History Workspace Modal
  const [detailEmp, setDetailEmp] = useState<Employee | null>(null);
  const [detailTab, setDetailTab] = useState<'advances' | 'payouts' | 'info'>('advances');

  // Confirmation / Alert Modals
  const [deleteTargetId, setDeleteTargetId] = useState<string | null>(null);
  const [resetConfirmOpen, setResetConfirmOpen] = useState<boolean>(false);
  const [alertMessage, setAlertMessage] = useState<string | null>(null);

  // Form state for Worker creation/editing
  const [name, setName] = useState('');
  const [role, setRole] = useState('');
  const [monthlySalary, setMonthlySalary] = useState<number>(8000);
  const [workingDays, setWorkingDays] = useState<number>(26);
  const [otherDeductions, setOtherDeductions] = useState<number>(0);
  const [phone, setPhone] = useState('');
  const [notes, setNotes] = useState('');

  // Save employees & expenses atomically to prevent race condition bug
  const saveStateAtomic = (newEmployees: Employee[], newExpenses?: Expense[]) => {
    const updatedExpensesList = newExpenses || expenses;
    if (onSaveEmployeesAndExpenses) {
      onSaveEmployeesAndExpenses(newEmployees, updatedExpensesList);
    } else {
      onSaveEmployees(newEmployees);
      if (newExpenses) onSaveExpenses(newExpenses);
    }
  };

  // Open worker add/edit modal
  const openWorkerModal = (emp?: Employee) => {
    if (emp) {
      setEditingEmp(emp);
      setName(emp.name);
      setRole(emp.role);
      setMonthlySalary(emp.monthlySalary);
      setWorkingDays(emp.workingDays);
      setOtherDeductions(emp.otherDeductions || 0);
      setPhone(emp.phone || '');
      setNotes(emp.notes || '');
    } else {
      setEditingEmp(null);
      setName('');
      setRole('');
      setMonthlySalary(8000);
      setWorkingDays(26);
      setOtherDeductions(0);
      setPhone('');
      setNotes('');
    }
    setIsWorkerModalOpen(true);
  };

  // Save worker form
  const handleSaveWorker = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return alert('الرجاء كتابة اسم الموظف/العامل');
    if (!role.trim()) return alert('الرجاء تحديد وظيفة ودور العامل');

    if (editingEmp) {
      const updated = employees.map(e => {
        if (e.id === editingEmp.id) {
          const tempEmp: Employee = {
            ...e,
            name: name.trim(),
            role: role.trim(),
            monthlySalary,
            workingDays,
            otherDeductions,
            phone: phone.trim(),
            notes: notes.trim()
          };
          const calc = payrollService.calculatePayroll(tempEmp);
          return {
            ...tempEmp,
            netSalary: calc.netSalary,
            status: calc.status
          };
        }
        return e;
      });
      saveStateAtomic(updated);
    } else {
      const newEmpRaw: Employee = {
        id: 'emp-' + Date.now(),
        name: name.trim(),
        role: role.trim(),
        monthlySalary,
        workingDays,
        advances: 0,
        otherDeductions,
        netSalary: 0,
        amountPaid: 0,
        status: 'pending',
        phone: phone.trim(),
        notes: notes.trim(),
        advancesList: [],
        payoutsList: []
      };
      const calc = payrollService.calculatePayroll(newEmpRaw);
      const newEmp: Employee = {
        ...newEmpRaw,
        netSalary: calc.netSalary,
        status: calc.status
      };
      saveStateAtomic([...employees, newEmp]);
    }

    setIsWorkerModalOpen(false);
  };

  // Open Add Advance Modal
  const openAddAdvanceModal = (emp?: Employee) => {
    setTargetEmpForAdvance(emp || (employees.length > 0 ? employees[0] : null));
    setAdvAmount(1000);
    setAdvDate(new Date().toISOString().substring(0, 10));
    setAdvNotes('');
    setIsAdvanceModalOpen(true);
  };

  // Submit Add Advance
  const handleAddAdvanceSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!targetEmpForAdvance) return alert('الرجاء اختيار العامل لمنحه السلفة');
    if (advAmount <= 0) return alert('الرجاء إدخال مبلغ سلفة أصلح أكبر من الصفر');

    try {
      const updatedEmp = payrollService.addAdvance(targetEmpForAdvance, {
        amount: advAmount,
        date: advDate,
        notes: advNotes
      });

      const updatedEmployees = employees.map(e => e.id === updatedEmp.id ? updatedEmp : e);
      saveStateAtomic(updatedEmployees);

      setIsAdvanceModalOpen(false);
      if (detailEmp && detailEmp.id === updatedEmp.id) setDetailEmp(updatedEmp);

      setAlertMessage(`تم تسجيل سلفة بقيمة ${advAmount.toLocaleString()} جنيه للعامل (${updatedEmp.name}) بنجاح.`);
    } catch (err: any) {
      alert(err.message || 'حدث خطأ أثناء حفظ السلفة');
    }
  };

  // Open Payout Confirmation Modal
  const openPayoutModal = (emp: Employee) => {
    const calc = payrollService.calculatePayroll(emp);
    if (calc.remainingDue <= 0 && calc.status === 'paid') {
      return setAlertMessage(`تم صرف كامل راتب العامل (${emp.name}) لهذا الشهر بالفعل.`);
    }

    setDisburseEmp(emp);
    setPayAmount(calc.remainingDue);
    setPayMethod('cash');
    setPayDate(new Date().toISOString().substring(0, 10));
    setPayNotes(`صرف راتب شهر ${new Date().toLocaleDateString('ar-EG', { month: 'long', year: 'numeric' })}`);
  };

  // Confirm Salary Disbursement
  const handleConfirmDisbursement = (e: React.FormEvent) => {
    e.preventDefault();
    if (!disburseEmp) return;
    if (payAmount <= 0) return alert('الرجاء إدخال مبلغ مصروف صحيح أكبر من الصفر');

    try {
      const { updatedEmployee, expenseRecord } = payrollService.disburseSalary(disburseEmp, {
        amountToPay: payAmount,
        paymentMethod: payMethod,
        date: payDate,
        notes: payNotes
      });

      const updatedEmployees = employees.map(e => e.id === disburseEmp.id ? updatedEmployee : e);
      const updatedExpenses = [expenseRecord, ...expenses];

      // Save BOTH atomically
      saveStateAtomic(updatedEmployees, updatedExpenses);

      setDisburseEmp(null);
      if (detailEmp && detailEmp.id === updatedEmployee.id) setDetailEmp(updatedEmployee);

      setAlertMessage(`تم صرف المبلغ (${payAmount.toLocaleString()} جنيه) بنجاح وإدراج القيد المالي بالخزنة العامة للمصنع!`);
    } catch (err: any) {
      alert(err.message || 'حدث خطأ أثناء معالجة عملية صرف الراتب');
    }
  };

  // Open Repay Advance Modal
  const openRepayAdvanceModal = (emp: Employee, adv: EmployeeAdvance) => {
    const remaining = adv.amount - (adv.repaidAmount || 0);
    setRepayAdvTarget({ emp, adv });
    setRepayAmount(remaining);
  };

  // Submit Repay Advance
  const handleRepayAdvanceSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!repayAdvTarget) return;
    if (repayAmount <= 0) return alert('الرجاء إدخال مبلغ سداد صحيح');

    const { emp, adv } = repayAdvTarget;
    const updatedEmp = payrollService.repayAdvance(emp, adv.id, repayAmount);
    const updatedEmployees = employees.map(e => e.id === updatedEmp.id ? updatedEmp : e);

    saveStateAtomic(updatedEmployees);
    setRepayAdvTarget(null);
    if (detailEmp && detailEmp.id === updatedEmp.id) setDetailEmp(updatedEmp);
    setAlertMessage('تم تسديد/خصم جزء من السلفة بنجاح وتحديث إجمالي مستحقات العامل.');
  };

  // Reset Month
  const handleConfirmResetMonth = () => {
    if (userRole !== 'admin') {
      return setAlertMessage('عملية تصفير الشهر محصورة بمدير النظام فقط.');
    }
    const resetList = payrollService.resetMonthlyPayroll(employees);
    saveStateAtomic(resetList);
    setResetConfirmOpen(false);
    setAlertMessage('تم تهيئة وتصفير شيت العمال والرواتب لشهر جديد بنجاح! تم الحفاظ على سجل السلف والدفعات التاريخية.');
  };

  // Delete worker
  const confirmDeleteWorker = () => {
    if (!deleteTargetId) return;
    const updated = employees.filter(e => e.id !== deleteTargetId);
    saveStateAtomic(updated);
    if (detailEmp && detailEmp.id === deleteTargetId) setDetailEmp(null);
    setDeleteTargetId(null);
  };

  // Filtering list of employees
  const filteredEmployees = employees.filter(emp => {
    const calc = payrollService.calculatePayroll(emp);
    const matchesSearch = emp.name.toLowerCase().includes(search.toLowerCase()) || 
                          emp.role.toLowerCase().includes(search.toLowerCase()) ||
                          (emp.phone && emp.phone.includes(search));
    const matchesStatus = statusFilter === 'all' || calc.status === statusFilter ||
                          (statusFilter === 'has_advance' && calc.totalAdvances > 0);
    return matchesSearch && matchesStatus;
  });

  // Calculate global summary stats
  const totalBasicSalaries = employees.reduce((sum, e) => sum + e.monthlySalary, 0);
  const totalOutstandingAdvances = employees.reduce((sum, e) => {
    const calc = payrollService.calculatePayroll(e);
    return sum + calc.totalAdvances;
  }, 0);
  const totalNetDue = employees.reduce((sum, e) => {
    const calc = payrollService.calculatePayroll(e);
    return sum + calc.netSalary;
  }, 0);
  const totalAmountPaid = employees.reduce((sum, e) => {
    const calc = payrollService.calculatePayroll(e);
    return sum + calc.amountPaid;
  }, 0);
  const totalRemainingDue = employees.reduce((sum, e) => {
    const calc = payrollService.calculatePayroll(e);
    return sum + calc.remainingDue;
  }, 0);

  // Flattened advances list for Advances section tab
  const allAdvancesList: { emp: Employee; adv: EmployeeAdvance }[] = [];
  employees.forEach(emp => {
    if (emp.advancesList && emp.advancesList.length > 0) {
      emp.advancesList.forEach(adv => {
        allAdvancesList.push({ emp, adv });
      });
    } else if (emp.advances > 0) {
      // Legacy fallback
      allAdvancesList.push({
        emp,
        adv: {
          id: 'legacy-' + emp.id,
          date: 'غير محدد',
          amount: emp.advances,
          repaidAmount: 0,
          status: 'outstanding',
          notes: 'سلفة مسجلة مسبقاً'
        }
      });
    }
  });

  const filteredAdvances = allAdvancesList.filter(item => {
    return item.emp.name.toLowerCase().includes(search.toLowerCase()) ||
           item.adv.notes?.toLowerCase().includes(search.toLowerCase());
  });

  return (
    <div className="space-y-6 text-right animate-fadeIn" dir="rtl" id="payroll-root">
      
      {/* Title Header & Actions */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-slate-900/60 p-4 rounded-2xl border border-slate-800/80">
        <div>
          <h2 className="text-xl font-black text-white flex items-center gap-2">
            <Users className="w-5 h-5 text-amber-500" />
            شيت المرتبات ومتابعة سُلَف العمال والمصنع
          </h2>
          <p className="text-xs text-slate-400 mt-0.5 font-sans">
            حساب المستحقات واليوميات والخصومات والسلف وصرف الرواتب مع الربط التلقائي بخزنة المصروفات
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* View switcher tabs */}
          <div className="bg-slate-950 p-1 rounded-xl border border-slate-800 flex items-center">
            <button
              onClick={() => setViewMode('payroll')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer flex items-center gap-1.5 ${
                viewMode === 'payroll' 
                  ? 'bg-amber-500 text-slate-950 shadow' 
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <FileText className="w-3.5 h-3.5" />
              سجل الرواتب
            </button>
            <button
              onClick={() => setViewMode('advances')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer flex items-center gap-1.5 ${
                viewMode === 'advances' 
                  ? 'bg-amber-500 text-slate-950 shadow' 
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <Coins className="w-3.5 h-3.5" />
              قسم السُلَف ({totalOutstandingAdvances.toLocaleString()} ج)
            </button>
          </div>

          <button
            onClick={() => openAddAdvanceModal()}
            className="bg-slate-800 hover:bg-slate-700 border border-slate-700 text-amber-400 font-bold px-3.5 py-2 rounded-xl text-xs flex items-center gap-1.5 cursor-pointer transition"
          >
            <Plus className="w-4 h-4 text-amber-400" />
            إضافة سلفة
          </button>

          <button
            onClick={() => openWorkerModal()}
            className="bg-amber-500 hover:bg-amber-400 font-bold text-slate-950 px-4 py-2 rounded-xl text-xs flex items-center gap-1.5 cursor-pointer shadow-lg shadow-amber-500/10 transition"
          >
            <Plus className="w-4 h-4 text-slate-950" />
            إضافة عامل/موظف
          </button>

          {userRole === 'admin' && (
            <button
              onClick={() => setResetConfirmOpen(true)}
              className="bg-slate-900 border border-slate-700 hover:bg-slate-800 text-slate-400 hover:text-slate-200 font-bold p-2 rounded-xl text-xs cursor-pointer transition"
              title="تصفير الشهر الجديد"
            >
              <RefreshCw className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Primary Financial Metric Summary Cards */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
        
        {/* Total Basic Salaries */}
        <div className="bg-slate-900/60 border border-slate-800/80 p-3.5 rounded-2xl">
          <span className="text-[10px] text-slate-400 font-bold block">إجمالي الرواتب الأساسية</span>
          <div className="text-base font-black text-white font-mono mt-1">{totalBasicSalaries.toLocaleString()} <span className="text-[10px] font-sans text-slate-400">جنيه</span></div>
        </div>

        {/* Total Outstanding Advances */}
        <div className="bg-slate-900/60 border border-slate-800/80 p-3.5 rounded-2xl">
          <span className="text-[10px] text-amber-400 font-bold block">إجمالي السُلَف القائمة</span>
          <div className="text-base font-black text-amber-400 font-mono mt-1">{totalOutstandingAdvances.toLocaleString()} <span className="text-[10px] font-sans text-slate-400">جنيه</span></div>
        </div>

        {/* Total Net Due */}
        <div className="bg-slate-900/60 border border-slate-800/80 p-3.5 rounded-2xl">
          <span className="text-[10px] text-slate-300 font-bold block">المستحق للصرف</span>
          <div className="text-base font-black text-slate-200 font-mono mt-1">{totalNetDue.toLocaleString()} <span className="text-[10px] font-sans text-slate-400">جنيه</span></div>
        </div>

        {/* Total Paid */}
        <div className="bg-slate-900/60 border border-slate-800/80 p-3.5 rounded-2xl">
          <span className="text-[10px] text-emerald-400 font-bold block">إجمالي المصروف فعلياً</span>
          <div className="text-base font-black text-emerald-400 font-mono mt-1">{totalAmountPaid.toLocaleString()} <span className="text-[10px] font-sans text-slate-400">جنيه</span></div>
        </div>

        {/* Total Remaining */}
        <div className="bg-slate-900/60 border border-slate-800/80 p-3.5 rounded-2xl col-span-2 md:col-span-1">
          <span className="text-[10px] text-red-400 font-bold block">المتبقي للصرف</span>
          <div className="text-base font-black text-red-400 font-mono mt-1">{totalRemainingDue.toLocaleString()} <span className="text-[10px] font-sans text-slate-400">جنيه</span></div>
        </div>

      </div>

      {/* Filter and Search Controller Bar */}
      <div className="bg-slate-900/40 p-3.5 rounded-2xl border border-slate-800 flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <span className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-500 pointer-events-none">
            <Search className="w-4 h-4" />
          </span>
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="ابحث باسم الموظف، الدور الوظيفي، أو رقم الهاتف..."
            className="w-full bg-slate-950 border border-slate-800 pr-10 pl-4 py-2 text-xs rounded-xl text-white placeholder-slate-600 focus:outline-none focus:ring-1 focus:ring-amber-500"
          />
        </div>

        {viewMode === 'payroll' && (
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="bg-slate-950 border border-slate-800 px-3 py-2 text-xs rounded-xl text-slate-300 w-full sm:w-60 focus:outline-none focus:ring-1 focus:ring-amber-500"
          >
            <option value="all">عرض الجميع (المدفوع والمعلق)</option>
            <option value="pending">مستحق / معلق الصرف ⏳</option>
            <option value="partially_paid">مصروف جزئياً 🌗</option>
            <option value="paid">تم صرف الراتب بالكامل ✅</option>
            <option value="has_advance">عليه سلفة قائمة 🪙</option>
          </select>
        )}
      </div>

      {/* VIEW 1: PAYROLL REGISTER TABLE */}
      {viewMode === 'payroll' && (
        <div className="bg-slate-950 border border-slate-800/80 rounded-2xl overflow-hidden shadow-xl">
          <div className="overflow-x-auto">
            <table className="w-full text-right border-collapse text-xs">
              <thead>
                <tr className="bg-slate-900/80 border-b border-slate-800 text-slate-400 text-[10px] uppercase font-bold">
                  <th className="px-4 py-3.5">العامل / الموظف</th>
                  <th className="px-3 py-3.5">الراتب الأساسي</th>
                  <th className="px-3 py-3.5">السُلَف المستحقة</th>
                  <th className="px-3 py-3.5">الخصومات / الأيام</th>
                  <th className="px-3 py-3.5">المستحق للصرف</th>
                  <th className="px-3 py-3.5">المصروف</th>
                  <th className="px-3 py-3.5">المتبقي</th>
                  <th className="px-3 py-3.5 text-center">حالة الراتب</th>
                  <th className="px-4 py-3.5 text-left">التحكم والعمليات</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/50 text-slate-300">
                {filteredEmployees.length > 0 ? (
                  filteredEmployees.map((emp) => {
                    const calc = payrollService.calculatePayroll(emp);

                    return (
                      <tr key={emp.id} className="hover:bg-slate-900/30 transition">
                        
                        {/* Worker Info */}
                        <td className="px-4 py-3.5">
                          <div className="flex items-center gap-2.5">
                            <div className="w-8 h-8 rounded-full bg-slate-900 border border-slate-800 flex items-center justify-center font-bold text-amber-500 text-xs shrink-0">
                              {emp.name.substring(0, 2)}
                            </div>
                            <div>
                              <button
                                onClick={() => {
                                  setDetailEmp(emp);
                                  setDetailTab('advances');
                                }}
                                className="font-bold text-white hover:text-amber-400 text-sm text-right block transition cursor-pointer"
                              >
                                {emp.name}
                              </button>
                              <div className="text-[10px] text-slate-400">{emp.role}</div>
                            </div>
                          </div>
                        </td>

                        {/* Basic Salary */}
                        <td className="px-3 py-3.5 font-mono font-bold text-slate-200">
                          {emp.monthlySalary.toLocaleString()} ج
                        </td>

                        {/* Total Advances */}
                        <td className="px-3 py-3.5 font-mono">
                          {calc.totalAdvances > 0 ? (
                            <span className="text-amber-400 font-bold bg-amber-500/10 border border-amber-500/20 px-2 py-0.5 rounded-md inline-block">
                              -{calc.totalAdvances.toLocaleString()} ج
                            </span>
                          ) : (
                            <span className="text-slate-500">0 ج</span>
                          )}
                        </td>

                        {/* Deductions & Days */}
                        <td className="px-3 py-3.5">
                          <span className="font-mono text-slate-300 block">{emp.workingDays} / 26 يوم</span>
                          {calc.otherDeductions > 0 && (
                            <span className="text-[9.5px] text-red-400 font-mono block">خصم: {calc.otherDeductions} ج</span>
                          )}
                        </td>

                        {/* Net Due */}
                        <td className="px-3 py-3.5 font-mono font-black text-slate-100 text-sm">
                          {calc.netSalary.toLocaleString()} ج
                        </td>

                        {/* Amount Paid */}
                        <td className="px-3 py-3.5 font-mono font-bold text-emerald-400">
                          {calc.amountPaid > 0 ? `${calc.amountPaid.toLocaleString()} ج` : '0 ج'}
                        </td>

                        {/* Remaining Due */}
                        <td className="px-3 py-3.5 font-mono font-bold">
                          {calc.remainingDue > 0 ? (
                            <span className="text-red-400">{calc.remainingDue.toLocaleString()} ج</span>
                          ) : (
                            <span className="text-emerald-500">0 ج</span>
                          )}
                        </td>

                        {/* Status Badge */}
                        <td className="px-3 py-3.5 text-center">
                          {calc.status === 'paid' && (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                              <CheckCircle2 className="w-3 h-3" />
                              مصروف بالكامل
                            </span>
                          )}
                          {calc.status === 'partially_paid' && (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold bg-amber-500/10 text-amber-400 border border-amber-500/20">
                              <DollarSign className="w-3 h-3" />
                              مصروف جزئياً
                            </span>
                          )}
                          {calc.status === 'pending' && (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold bg-red-500/10 text-red-400 border border-red-500/20">
                              <AlertCircle className="w-3 h-3" />
                              مستحق للصرف
                            </span>
                          )}
                        </td>

                        {/* Actions */}
                        <td className="px-4 py-3.5 text-left">
                          <div className="flex items-center gap-1 justify-end">
                            
                            {/* Disbursement Button or Paid Badge */}
                            {calc.remainingDue > 0 ? (
                              <button
                                onClick={() => openPayoutModal(emp)}
                                className="bg-emerald-600 hover:bg-emerald-500 text-white font-bold px-2.5 py-1.5 rounded-lg text-[10.5px] transition flex items-center gap-1 cursor-pointer"
                              >
                                <DollarSign className="w-3.5 h-3.5" />
                                {calc.amountPaid > 0 ? 'صرف المتبقي' : 'صرف الراتب'}
                              </button>
                            ) : (
                              <button
                                onClick={() => {
                                  setDetailEmp(emp);
                                  setDetailTab('payouts');
                                }}
                                className="bg-slate-900 border border-emerald-500/30 text-emerald-400 font-bold px-2.5 py-1.5 rounded-lg text-[10px] transition flex items-center gap-1 cursor-pointer"
                                title="عرض سند الصرف"
                              >
                                <Check className="w-3.5 h-3.5" />
                                ✓ تم الصرف
                              </button>
                            )}

                            {/* Add Advance Button */}
                            <button
                              onClick={() => openAddAdvanceModal(emp)}
                              className="p-1.5 bg-slate-900 hover:bg-slate-800 text-amber-400 border border-slate-800 rounded-lg transition cursor-pointer"
                              title="+ إعطاء سلفة"
                            >
                              <Coins className="w-3.5 h-3.5" />
                            </button>

                            {/* View History */}
                            <button
                              onClick={() => {
                                setDetailEmp(emp);
                                setDetailTab('advances');
                              }}
                              className="p-1.5 bg-slate-900 hover:bg-slate-800 text-slate-300 border border-slate-800 rounded-lg transition cursor-pointer"
                              title="سجل السلف والتفاصيل"
                            >
                              <Eye className="w-3.5 h-3.5" />
                            </button>

                            {/* Edit Worker */}
                            <button
                              onClick={() => openWorkerModal(emp)}
                              className="p-1.5 bg-slate-900 hover:bg-slate-800 text-slate-400 hover:text-white border border-slate-800 rounded-lg transition cursor-pointer"
                              title="تعديل بيانات العامل"
                            >
                              <Edit className="w-3.5 h-3.5" />
                            </button>

                            {/* Delete Worker */}
                            <button
                              onClick={() => setDeleteTargetId(emp.id)}
                              className="p-1.5 bg-slate-900 hover:bg-red-500/10 text-slate-500 hover:text-red-400 border border-slate-800 rounded-lg transition cursor-pointer"
                              title="حذف العامل"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>

                          </div>
                        </td>

                      </tr>
                    );
                  })
                ) : (
                  <tr>
                    <td colSpan={9} className="text-center py-12 text-slate-500">
                      لا يوجد عمال مطبق عليهم الفلتر الحالي.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* VIEW 2: DEDICATED ADVANCES MANAGEMENT TAB */}
      {viewMode === 'advances' && (
        <div className="space-y-4">
          <div className="flex justify-between items-center bg-slate-900/40 p-4 rounded-2xl border border-slate-800">
            <div>
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <Coins className="w-4 h-4 text-amber-500" />
                سجل السُلَف المالية للعمال والمهندسين
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">متابعة السلف المستحقة والمسددة والمتبقية لكل عامل بالتفصيل</p>
            </div>
            <button
              onClick={() => openAddAdvanceModal()}
              className="bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold px-4 py-2 rounded-xl text-xs flex items-center gap-1.5 transition cursor-pointer shadow-lg shadow-amber-500/10"
            >
              <Plus className="w-4 h-4 text-slate-950" />
              + تسجيل سلفة جديدة
            </button>
          </div>

          <div className="bg-slate-950 border border-slate-800/80 rounded-2xl overflow-hidden shadow-xl">
            <div className="overflow-x-auto">
              <table className="w-full text-right border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-900/80 border-b border-slate-800 text-slate-400 text-[10px] uppercase font-bold">
                    <th className="p-3.5">تاريخ السلفة</th>
                    <th className="p-3.5">اسم العامل / الوظيفة</th>
                    <th className="p-3.5 font-mono">قيمة السلفة</th>
                    <th className="p-3.5 font-mono">المسدد / المخصوم</th>
                    <th className="p-3.5 font-mono">المتبقي من السلفة</th>
                    <th className="p-3.5 text-center">حالة السلفة</th>
                    <th className="p-3.5">بيان والملاحظات</th>
                    <th className="p-3.5 text-left">التحكم</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/50 text-slate-300">
                  {filteredAdvances.length > 0 ? (
                    filteredAdvances.map(({ emp, adv }) => {
                      const remaining = Math.max(0, adv.amount - (adv.repaidAmount || 0));
                      const isRepaid = remaining === 0;

                      return (
                        <tr key={adv.id} className="hover:bg-slate-900/30 transition">
                          <td className="p-3.5 font-mono text-slate-400">{adv.date}</td>
                          <td className="p-3.5">
                            <span className="font-bold text-white block">{emp.name}</span>
                            <span className="text-[10px] text-slate-400">{emp.role}</span>
                          </td>
                          <td className="p-3.5 font-mono font-bold text-amber-400">
                            {adv.amount.toLocaleString()} ج
                          </td>
                          <td className="p-3.5 font-mono text-emerald-400">
                            {(adv.repaidAmount || 0).toLocaleString()} ج
                          </td>
                          <td className="p-3.5 font-mono font-bold text-red-400">
                            {remaining.toLocaleString()} ج
                          </td>
                          <td className="p-3.5 text-center">
                            {isRepaid ? (
                              <span className="bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 px-2.5 py-0.5 rounded-full text-[10px] font-bold">
                                مسددة بالكامل ✅
                              </span>
                            ) : adv.repaidAmount > 0 ? (
                              <span className="bg-amber-500/10 text-amber-400 border border-amber-500/20 px-2.5 py-0.5 rounded-full text-[10px] font-bold">
                                مسددة جزئياً 🌗
                              </span>
                            ) : (
                              <span className="bg-red-500/10 text-red-400 border border-red-500/20 px-2.5 py-0.5 rounded-full text-[10px] font-bold">
                                مستحقة قائمة ⏳
                              </span>
                            )}
                          </td>
                          <td className="p-3.5 text-slate-400 text-[11px] max-w-[200px] truncate">
                            {adv.notes || 'سلفة مالية'}
                          </td>
                          <td className="p-3.5 text-left">
                            {!isRepaid && (
                              <button
                                onClick={() => openRepayAdvanceModal(emp, adv)}
                                className="bg-slate-900 hover:bg-slate-800 text-amber-400 border border-slate-800 px-2.5 py-1 rounded-lg text-[10px] font-bold transition cursor-pointer"
                              >
                                خصم / تسديد
                              </button>
                            )}
                          </td>
                        </tr>
                      );
                    })
                  ) : (
                    <tr>
                      <td colSpan={8} className="text-center py-12 text-slate-500">
                        لا توجد سلف مسجلة حالياً. اضغط على "+ تسجيل سلفة جديدة" للإضافة.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 1: ADD ADVANCE MODAL (+ إضافة سلفة) */}
      <AnimatePresence>
        {isAdvanceModalOpen && (
          <div className="fixed inset-0 bg-slate-950/85 backdrop-blur-sm flex items-center justify-center z-50 p-4">
            <motion.div 
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-slate-950 border border-slate-800 rounded-2xl p-6 w-full max-w-md text-right shadow-2xl space-y-4"
            >
              <div className="flex justify-between items-center pb-3 border-b border-slate-900">
                <button
                  type="button"
                  onClick={() => setIsAdvanceModalOpen(false)}
                  className="p-1 bg-slate-900 text-slate-400 hover:text-white rounded-lg transition"
                >
                  <X className="w-4 h-4" />
                </button>
                <h3 className="text-sm font-bold text-white flex items-center gap-2">
                  <Coins className="w-4 h-4 text-amber-500" />
                  تسجيل سلفة مالية جديدة
                </h3>
              </div>

              <form onSubmit={handleAddAdvanceSubmit} className="space-y-4">
                {/* Employee select */}
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-300">اختيار الموظف / العامل <span className="text-red-400">*</span></label>
                  <select
                    required
                    value={targetEmpForAdvance?.id || ''}
                    onChange={(e) => {
                      const found = employees.find(emp => emp.id === e.target.value);
                      if (found) setTargetEmpForAdvance(found);
                    }}
                    className="w-full bg-slate-900 border border-slate-800 px-3 py-2 text-xs rounded-xl text-white focus:outline-none focus:ring-1 focus:ring-amber-500"
                  >
                    {employees.map(emp => (
                      <option key={emp.id} value={emp.id}>
                        {emp.name} ({emp.role}) - راتب: {emp.monthlySalary} ج
                      </option>
                    ))}
                  </select>
                </div>

                {/* Amount */}
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-300">قيمة السلفة (جنيه) <span className="text-red-400">*</span></label>
                  <input
                    type="number"
                    required
                    min={1}
                    value={advAmount}
                    onChange={(e) => setAdvAmount(Number(e.target.value))}
                    placeholder="أدخل قيمة السلفة..."
                    className="w-full bg-slate-900 border border-slate-800 px-3 py-2 text-sm font-bold text-amber-400 font-mono rounded-xl focus:outline-none focus:ring-1 focus:ring-amber-500"
                  />
                </div>

                {/* Date */}
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-300">تاريخ منح السلفة</label>
                  <input
                    type="date"
                    required
                    value={advDate}
                    onChange={(e) => setAdvDate(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-800 px-3 py-2 text-xs rounded-xl text-white font-mono focus:outline-none focus:ring-1 focus:ring-amber-500"
                  />
                </div>

                {/* Notes */}
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-300">ملاحظات وسبب السلفة</label>
                  <textarea
                    rows={2}
                    value={advNotes}
                    onChange={(e) => setAdvNotes(e.target.value)}
                    placeholder="مثال: سلفة طارئة لحين صرف مرتب الشهر..."
                    className="w-full bg-slate-900 border border-slate-800 p-2.5 text-xs rounded-xl text-white focus:outline-none focus:ring-1 focus:ring-amber-500"
                  />
                </div>

                <div className="p-3 bg-amber-500/10 border border-amber-500/20 rounded-xl text-xs text-amber-300 space-y-1">
                  <span className="font-bold block">💡 تأكيد العملية:</span>
                  <p className="text-[11px] leading-relaxed">
                    سيتم إضافة هذه السلفة فوراً إلى حساب العامل المقتطع، وخصم قيمتها آلياً من صافي راتبه المستحق للصرف.
                  </p>
                </div>

                <div className="flex justify-end gap-2 pt-2 border-t border-slate-900">
                  <button
                    type="button"
                    onClick={() => setIsAdvanceModalOpen(false)}
                    className="px-4 py-2 bg-slate-900 text-slate-400 hover:text-white rounded-xl text-xs font-bold transition"
                  >
                    إلغاء
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold rounded-xl text-xs transition shadow-lg shadow-amber-500/10"
                  >
                    تأكيد تسجيل السلفة
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* MODAL 2: PAYOUT CONFIRMATION REVIEW MODAL (شاشة تأكيد صرف الراتب) */}
      <AnimatePresence>
        {disburseEmp && (
          <div className="fixed inset-0 bg-slate-950/85 backdrop-blur-md flex items-center justify-center z-50 p-4">
            <motion.div 
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-slate-950 border border-slate-800 rounded-2xl p-6 w-full max-w-lg text-right shadow-2xl space-y-4"
            >
              <div className="flex justify-between items-center pb-3 border-b border-slate-900">
                <button
                  type="button"
                  onClick={() => setDisburseEmp(null)}
                  className="p-1 bg-slate-900 text-slate-400 hover:text-white rounded-lg transition"
                >
                  <X className="w-4 h-4" />
                </button>
                <h3 className="text-sm font-bold text-emerald-400 flex items-center gap-2">
                  <DollarSign className="w-4 h-4" />
                  شاشة تأكيد وتوثيق صرف الراتب
                </h3>
              </div>

              {(() => {
                const calc = payrollService.calculatePayroll(disburseEmp);

                return (
                  <form onSubmit={handleConfirmDisbursement} className="space-y-4">
                    {/* Financial Summary Card */}
                    <div className="bg-slate-900/80 border border-slate-800 p-4 rounded-xl space-y-2 text-xs">
                      <div className="flex justify-between items-center border-b border-slate-800 pb-2">
                        <span className="text-slate-400 font-bold">اسم العامل:</span>
                        <span className="text-sm font-bold text-white">{disburseEmp.name}</span>
                      </div>
                      <div className="grid grid-cols-2 gap-2 pt-1 font-mono">
                        <div>
                          <span className="text-[10px] text-slate-500 block">الراتب الأساسي:</span>
                          <span className="text-slate-300 font-bold">{disburseEmp.monthlySalary.toLocaleString()} ج</span>
                        </div>
                        <div>
                          <span className="text-[10px] text-slate-500 block">حضور الأيام:</span>
                          <span className="text-slate-300 font-bold">{disburseEmp.workingDays} / 26 يوم</span>
                        </div>
                        <div>
                          <span className="text-[10px] text-amber-500 block">السُلف المقتطعة (-):</span>
                          <span className="text-amber-400 font-bold">-{calc.totalAdvances.toLocaleString()} ج</span>
                        </div>
                        <div>
                          <span className="text-[10px] text-red-400 block">الخصومات الأخرى (-):</span>
                          <span className="text-red-400 font-bold">-{calc.otherDeductions.toLocaleString()} ج</span>
                        </div>
                      </div>
                      <div className="border-t border-slate-800 pt-2 flex justify-between items-center font-mono text-sm">
                        <span className="text-slate-300 font-bold">إجمالي المستحق الصافي:</span>
                        <span className="text-emerald-400 font-black">{calc.netSalary.toLocaleString()} جنيه</span>
                      </div>
                      {calc.amountPaid > 0 && (
                        <div className="flex justify-between items-center text-xs font-mono text-amber-400 pt-1">
                          <span>تم صرفه سابقاً:</span>
                          <span>{calc.amountPaid.toLocaleString()} جنيه</span>
                        </div>
                      )}
                    </div>

                    {/* Amount to pay */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div className="space-y-1.5">
                        <label className="text-xs font-bold text-slate-300">المبلغ المصروف الآن (جنيه) <span className="text-red-400">*</span></label>
                        <input
                          type="number"
                          required
                          min={1}
                          max={calc.remainingDue}
                          value={payAmount}
                          onChange={(e) => setPayAmount(Number(e.target.value))}
                          className="w-full bg-slate-900 border border-slate-800 px-3 py-2 text-sm font-bold text-emerald-400 font-mono rounded-xl focus:outline-none focus:ring-1 focus:ring-emerald-500"
                        />
                      </div>

                      <div className="space-y-1.5">
                        <label className="text-xs font-bold text-slate-300">طريقة الدفع وسحب الخزنة</label>
                        <select
                          value={payMethod}
                          onChange={(e) => setPayMethod(e.target.value as any)}
                          className="w-full bg-slate-900 border border-slate-800 px-3 py-2 text-xs rounded-xl text-white focus:outline-none focus:ring-1 focus:ring-emerald-500"
                        >
                          <option value="cash">نقداً (كاش من الخزنة)</option>
                          <option value="bank_transfer">تحويل بنكي / محفظة</option>
                          <option value="check">شيك مصرفي</option>
                        </select>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div className="space-y-1.5">
                        <label className="text-xs font-bold text-slate-300">تاريخ الصرف</label>
                        <input
                          type="date"
                          required
                          value={payDate}
                          onChange={(e) => setPayDate(e.target.value)}
                          className="w-full bg-slate-900 border border-slate-800 px-3 py-2 text-xs rounded-xl text-white font-mono focus:outline-none focus:ring-1 focus:ring-emerald-500"
                        />
                      </div>

                      <div className="space-y-1.5">
                        <label className="text-xs font-bold text-slate-300">ملاحظات قيد الصرف</label>
                        <input
                          type="text"
                          value={payNotes}
                          onChange={(e) => setPayNotes(e.target.value)}
                          placeholder="ملاحظات الصرف..."
                          className="w-full bg-slate-900 border border-slate-800 px-3 py-2 text-xs rounded-xl text-white focus:outline-none focus:ring-1 focus:ring-emerald-500"
                        />
                      </div>
                    </div>

                    <div className="flex justify-end gap-2 pt-3 border-t border-slate-900">
                      <button
                        type="button"
                        onClick={() => setDisburseEmp(null)}
                        className="px-4 py-2 bg-slate-900 text-slate-400 hover:text-white rounded-xl text-xs font-bold transition"
                      >
                        إلغاء
                      </button>
                      <button
                        type="submit"
                        className="px-5 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-xl text-xs transition shadow-lg shadow-emerald-600/20 flex items-center gap-1.5"
                      >
                        <Check className="w-4 h-4" />
                        تأكيد صرف الراتب
                      </button>
                    </div>
                  </form>
                );
              })()}
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* MODAL 3: WORKER DETAILS & ADVANCES/PAYOUTS HISTORY WORKSPACE */}
      <AnimatePresence>
        {detailEmp && (
          <div className="fixed inset-0 bg-slate-950/85 backdrop-blur-md flex items-center justify-center z-50 p-3 sm:p-5">
            <motion.div 
              initial={{ scale: 0.96, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.96, opacity: 0 }}
              className="bg-slate-950 border border-slate-800 rounded-2xl w-full max-w-3xl text-right shadow-2xl flex flex-col max-h-[90vh] overflow-hidden"
            >
              {/* Header */}
              <div className="p-4 bg-slate-900/60 border-b border-slate-800 flex justify-between items-center">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-slate-900 border border-slate-800 flex items-center justify-center font-bold text-amber-500 text-sm">
                    {detailEmp.name.substring(0, 2)}
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-white">{detailEmp.name}</h3>
                    <p className="text-xs text-slate-400">{detailEmp.role} • هاتف: {detailEmp.phone || 'غير مسجل'}</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setDetailEmp(null)}
                  className="p-1.5 bg-slate-900 text-slate-400 hover:text-white rounded-lg transition"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Navigation Tabs */}
              <div className="bg-slate-950 border-b border-slate-800/80 px-4 pt-2 flex items-center gap-2">
                {[
                  { id: 'advances', label: 'سجل السُلَف المالية', icon: Coins },
                  { id: 'payouts', label: 'سجل صرف المرتبات', icon: DollarSign },
                  { id: 'info', label: 'بيانات العامل الأساسية', icon: Users },
                ].map((tab) => {
                  const Icon = tab.icon;
                  const isActive = detailTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      onClick={() => setDetailTab(tab.id as any)}
                      className={`px-3.5 py-2 text-xs font-bold rounded-t-xl transition flex items-center gap-1.5 border-b-2 cursor-pointer ${
                        isActive 
                          ? 'bg-slate-900 text-amber-400 border-amber-500' 
                          : 'text-slate-400 hover:text-slate-200 border-transparent'
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                      <span>{tab.label}</span>
                    </button>
                  );
                })}
              </div>

              {/* Content Body */}
              <div className="p-4 sm:p-5 overflow-y-auto flex-1 space-y-4">
                
                {/* TAB 1: ADVANCES LOG */}
                {detailTab === 'advances' && (
                  <div className="space-y-4">
                    <div className="flex justify-between items-center bg-slate-900/40 p-3 rounded-xl border border-slate-800">
                      <div>
                        <h4 className="text-xs font-bold text-white">سجل السلفيات المستلمة والمسددة</h4>
                        <p className="text-[11px] text-slate-400">إجمالي السلف المتبقية القائمة: <strong className="font-mono text-amber-400">{payrollService.calculatePayroll(detailEmp).totalAdvances.toLocaleString()} جنيه</strong></p>
                      </div>
                      <button
                        onClick={() => openAddAdvanceModal(detailEmp)}
                        className="bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold py-1.5 px-3 rounded-lg flex items-center gap-1 transition cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        إضافة سلفة جديدة
                      </button>
                    </div>

                    {detailEmp.advancesList && detailEmp.advancesList.length > 0 ? (
                      <div className="border border-slate-800 rounded-xl overflow-hidden bg-slate-950 text-xs">
                        <table className="w-full text-right">
                          <thead className="bg-slate-900 text-slate-400 border-b border-slate-800">
                            <tr>
                              <th className="p-2.5">التاريخ</th>
                              <th className="p-2.5">قيمة السلفة</th>
                              <th className="p-2.5">المسدد/المخصوم</th>
                              <th className="p-2.5">المتبقي</th>
                              <th className="p-2.5">الملاحظات</th>
                              <th className="p-2.5 text-center">الحالة</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-800/50 text-slate-300">
                            {detailEmp.advancesList.map((adv) => {
                              const remaining = Math.max(0, adv.amount - (adv.repaidAmount || 0));
                              return (
                                <tr key={adv.id}>
                                  <td className="p-2.5 font-mono text-slate-400">{adv.date}</td>
                                  <td className="p-2.5 font-mono font-bold text-amber-400">{adv.amount.toLocaleString()} ج</td>
                                  <td className="p-2.5 font-mono text-emerald-400">{(adv.repaidAmount || 0).toLocaleString()} ج</td>
                                  <td className="p-2.5 font-mono font-bold text-red-400">{remaining.toLocaleString()} ج</td>
                                  <td className="p-2.5 text-slate-400">{adv.notes || 'سلفة مالية'}</td>
                                  <td className="p-2.5 text-center">
                                    {remaining === 0 ? (
                                      <span className="text-[10px] bg-emerald-500/10 text-emerald-400 px-2 py-0.5 rounded-full font-bold">مسددة</span>
                                    ) : (
                                      <span className="text-[10px] bg-red-500/10 text-red-400 px-2 py-0.5 rounded-full font-bold">قائمة</span>
                                    )}
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    ) : (
                      <div className="text-center py-8 text-slate-500 text-xs bg-slate-900/20 rounded-xl border border-slate-800">
                        لا توجد سلف مسجلة لهذا العامل بالجدول التفصيلي.
                      </div>
                    )}
                  </div>
                )}

                {/* TAB 2: PAYOUTS HISTORY */}
                {detailTab === 'payouts' && (
                  <div className="space-y-4">
                    <div className="flex justify-between items-center bg-slate-900/40 p-3 rounded-xl border border-slate-800">
                      <div>
                        <h4 className="text-xs font-bold text-white">سجل المبالغ والمستحقات المصروفة</h4>
                        <p className="text-[11px] text-slate-400">سجل إيصالات رواتب المصنع المعتمدة</p>
                      </div>
                    </div>

                    {detailEmp.payoutsList && detailEmp.payoutsList.length > 0 ? (
                      <div className="border border-slate-800 rounded-xl overflow-hidden bg-slate-950 text-xs">
                        <table className="w-full text-right">
                          <thead className="bg-slate-900 text-slate-400 border-b border-slate-800">
                            <tr>
                              <th className="p-2.5">تاريخ الصرف</th>
                              <th className="p-2.5">المبلغ المصروف</th>
                              <th className="p-2.5">طريقة الدفع</th>
                              <th className="p-2.5">الملاحظات</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-800/50 text-slate-300">
                            {detailEmp.payoutsList.map((p) => (
                              <tr key={p.id}>
                                <td className="p-2.5 font-mono text-slate-400">{p.date}</td>
                                <td className="p-2.5 font-mono font-bold text-emerald-400">{p.amountPaid.toLocaleString()} ج</td>
                                <td className="p-2.5 font-bold">
                                  {p.paymentMethod === 'cash' ? 'نقداً (كاش)' : p.paymentMethod === 'bank_transfer' ? 'تحويل بنكي' : 'شيك'}
                                </td>
                                <td className="p-2.5 text-slate-400">{p.notes || 'صرف راتب'}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    ) : (
                      <div className="text-center py-8 text-slate-500 text-xs bg-slate-900/20 rounded-xl border border-slate-800">
                        لا توجد عمليات صرف مسجلة لهذا العامل بالجدول التفصيلي.
                      </div>
                    )}
                  </div>
                )}

                {/* TAB 3: WORKER PROFILE */}
                {detailTab === 'info' && (
                  <div className="space-y-3 text-xs bg-slate-900/30 p-4 rounded-xl border border-slate-800">
                    <div className="flex justify-between py-1 border-b border-slate-800">
                      <span className="text-slate-400">الاسم الثلاثي:</span>
                      <span className="font-bold text-white">{detailEmp.name}</span>
                    </div>
                    <div className="flex justify-between py-1 border-b border-slate-800">
                      <span className="text-slate-400">الوظيفة / الدور:</span>
                      <span className="font-bold text-amber-400">{detailEmp.role}</span>
                    </div>
                    <div className="flex justify-between py-1 border-b border-slate-800">
                      <span className="text-slate-400">الراتب الأساسي الشهري:</span>
                      <span className="font-mono text-white">{detailEmp.monthlySalary.toLocaleString()} جنيه</span>
                    </div>
                    <div className="flex justify-between py-1 border-b border-slate-800">
                      <span className="text-slate-400">رقم الهاتف:</span>
                      <span className="font-mono text-white">{detailEmp.phone || 'غير مدخل'}</span>
                    </div>
                    <div className="flex justify-between py-1">
                      <span className="text-slate-400">ملاحظات:</span>
                      <span className="text-slate-300">{detailEmp.notes || 'لا توجد ملاحظات.'}</span>
                    </div>
                  </div>
                )}

              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* MODAL 4: ADD / EDIT WORKER FORM MODAL */}
      <AnimatePresence>
        {isWorkerModalOpen && (
          <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center z-50 p-4">
            <motion.div 
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-slate-950 border border-slate-800 rounded-2xl p-6 w-full max-w-md text-right shadow-2xl space-y-4"
            >
              <div className="flex justify-between items-center pb-3 border-b border-slate-900">
                <button
                  type="button"
                  onClick={() => setIsWorkerModalOpen(false)}
                  className="p-1 bg-slate-900 text-slate-400 hover:text-white rounded-lg transition"
                >
                  <X className="w-4 h-4" />
                </button>
                <h3 className="text-sm font-bold text-white flex items-center gap-2">
                  <Users className="w-4 h-4 text-amber-500" />
                  {editingEmp ? 'تعديل بيانات العامل' : 'إضافة عامل/موظف جديد'}
                </h3>
              </div>

              <form onSubmit={handleSaveWorker} className="space-y-3 text-xs">
                <div className="space-y-1">
                  <label className="font-bold text-slate-300">اسم الموظف / العامل <span className="text-red-400">*</span></label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="مثال: أحمد محمد"
                    className="w-full bg-slate-900 border border-slate-800 px-3 py-2 rounded-xl text-white focus:outline-none focus:ring-1 focus:ring-amber-500"
                  />
                </div>

                <div className="space-y-1">
                  <label className="font-bold text-slate-300">الوظيفة ودور التشغيل <span className="text-red-400">*</span></label>
                  <input
                    type="text"
                    required
                    value={role}
                    onChange={(e) => setRole(e.target.value)}
                    placeholder="مثال: فني خط كرتون"
                    className="w-full bg-slate-900 border border-slate-800 px-3 py-2 rounded-xl text-white focus:outline-none focus:ring-1 focus:ring-amber-500"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="font-bold text-slate-300">الراتب الأساسي الشهري (ج)</label>
                    <input
                      type="number"
                      required
                      min={0}
                      value={monthlySalary}
                      onChange={(e) => setMonthlySalary(Number(e.target.value))}
                      className="w-full bg-slate-900 border border-slate-800 px-3 py-2 rounded-xl text-white font-mono focus:outline-none focus:ring-1 focus:ring-amber-500"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="font-bold text-slate-300">أيام الحضور (الأقصى 26)</label>
                    <input
                      type="number"
                      required
                      min={0}
                      max={26}
                      value={workingDays}
                      onChange={(e) => setWorkingDays(Number(e.target.value))}
                      className="w-full bg-slate-900 border border-slate-800 px-3 py-2 rounded-xl text-white font-mono focus:outline-none focus:ring-1 focus:ring-amber-500"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="font-bold text-slate-300">الخصومات الأخرى (ج)</label>
                    <input
                      type="number"
                      min={0}
                      value={otherDeductions}
                      onChange={(e) => setOtherDeductions(Number(e.target.value))}
                      className="w-full bg-slate-900 border border-slate-800 px-3 py-2 rounded-xl text-white font-mono focus:outline-none focus:ring-1 focus:ring-amber-500"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="font-bold text-slate-300">رقم الهاتف</label>
                    <input
                      type="text"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="010XXXXXXXX"
                      className="w-full bg-slate-900 border border-slate-800 px-3 py-2 rounded-xl text-white font-mono focus:outline-none focus:ring-1 focus:ring-amber-500"
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="font-bold text-slate-300">ملاحظات إضافية</label>
                  <textarea
                    rows={2}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="ملاحظات الموظف..."
                    className="w-full bg-slate-900 border border-slate-800 p-2.5 rounded-xl text-white focus:outline-none focus:ring-1 focus:ring-amber-500"
                  />
                </div>

                <div className="flex justify-end gap-2 pt-3 border-t border-slate-900">
                  <button
                    type="button"
                    onClick={() => setIsWorkerModalOpen(false)}
                    className="px-4 py-2 bg-slate-900 text-slate-400 hover:text-white rounded-xl font-bold transition"
                  >
                    إلغاء
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold rounded-xl transition shadow-lg shadow-amber-500/10"
                  >
                    حفظ البيانات
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* REPAY ADVANCE MODAL */}
      <AnimatePresence>
        {repayAdvTarget && (
          <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center z-50 p-4">
            <motion.div 
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-slate-950 border border-slate-800 rounded-2xl p-6 w-full max-w-sm text-right shadow-2xl space-y-4"
            >
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <Coins className="w-4 h-4 text-amber-500" />
                تسديد / خصم جزء من السلفة
              </h3>
              <div className="text-xs text-slate-300 space-y-1">
                <p>العامل: <strong className="text-white">{repayAdvTarget.emp.name}</strong></p>
                <p>قيمة السلفة الكلية: <span className="font-mono text-amber-400">{repayAdvTarget.adv.amount} ج</span></p>
                <p>المسدد سابقاً: <span className="font-mono text-emerald-400">{repayAdvTarget.adv.repaidAmount || 0} ج</span></p>
              </div>

              <form onSubmit={handleRepayAdvanceSubmit} className="space-y-3">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-300">المبلغ المسدد الآن (ج)</label>
                  <input
                    type="number"
                    required
                    min={1}
                    max={repayAdvTarget.adv.amount - (repayAdvTarget.adv.repaidAmount || 0)}
                    value={repayAmount}
                    onChange={(e) => setRepayAmount(Number(e.target.value))}
                    className="w-full bg-slate-900 border border-slate-800 px-3 py-2 text-sm font-bold text-amber-400 font-mono rounded-xl"
                  />
                </div>

                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setRepayAdvTarget(null)}
                    className="px-3 py-1.5 bg-slate-900 text-slate-400 hover:text-white rounded-xl text-xs font-bold"
                  >
                    إلغاء
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-1.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold rounded-xl text-xs"
                  >
                    تأكيد التسديد
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* DELETE CONFIRMATION MODAL */}
      {deleteTargetId && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center z-[100] p-4">
          <motion.div 
            initial={{ scale: 0.95, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="bg-slate-900 border border-slate-800 rounded-2xl p-6 w-full max-w-sm text-right shadow-2xl space-y-4"
          >
            <h3 className="text-sm font-black text-white flex items-center gap-2">⚠️ تأكيد حذف العامل</h3>
            <p className="text-xs text-slate-300 leading-relaxed">
              هل أنت متأكد من مسح هذا العامل بكافة مسيراته والسلف المسجلة باسمه؟ لا يمكن التراجع عن هذا الإجراء.
            </p>
            <div className="flex justify-start gap-2 pt-2">
              <button
                onClick={confirmDeleteWorker}
                className="bg-red-500 hover:bg-red-400 font-bold text-white px-4 py-2 rounded-xl text-xs cursor-pointer"
              >
                تأكيد الحذف
              </button>
              <button
                onClick={() => setDeleteTargetId(null)}
                className="bg-slate-800 text-slate-300 px-4 py-2 rounded-xl text-xs cursor-pointer"
              >
                تراجع
              </button>
            </div>
          </motion.div>
        </div>
      )}

      {/* RESET CONFIRMATION MODAL */}
      {resetConfirmOpen && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center z-[100] p-4">
          <motion.div 
            initial={{ scale: 0.95, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="bg-slate-900 border border-slate-800 rounded-2xl p-6 w-full max-w-sm text-right shadow-2xl space-y-4"
          >
            <h3 className="text-sm font-black text-amber-500 flex items-center gap-2">🔄 تصفير شيت شهر جديد</h3>
            <p className="text-xs text-slate-300 leading-relaxed">
              هل أنت متأكد من تهيئة وتصفير الحضور إلى 26 يوماً، وبدء شهر جديد؟
              ستظل السلف القائمة وسجلات الدفعات التاريخية محفوظة بالكامل دون أي مسح.
            </p>
            <div className="flex justify-start gap-2 pt-2">
              <button
                onClick={handleConfirmResetMonth}
                className="bg-amber-500 hover:bg-amber-400 font-bold text-slate-950 px-4 py-2 rounded-xl text-xs cursor-pointer"
              >
                تأكيد وبدء الشهر الجديد
              </button>
              <button
                onClick={() => setResetConfirmOpen(false)}
                className="bg-slate-800 text-slate-300 px-4 py-2 rounded-xl text-xs cursor-pointer"
              >
                إلغاء
              </button>
            </div>
          </motion.div>
        </div>
      )}

      {/* SYSTEM NOTIFICATION ALERT MODAL */}
      {alertMessage && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center z-[120] p-4">
          <motion.div 
            initial={{ scale: 0.95, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="bg-slate-900 border border-slate-800 rounded-2xl p-6 w-full max-w-xs text-right shadow-2xl space-y-4"
          >
            <h4 className="text-sm font-bold text-white flex items-center gap-2">🔔 إشعار المرتبات</h4>
            <p className="text-xs text-slate-300 leading-relaxed">{alertMessage}</p>
            <div className="flex justify-start">
              <button
                onClick={() => setAlertMessage(null)}
                className="bg-amber-500 hover:bg-amber-400 font-bold text-slate-950 px-4 py-2 rounded-lg text-xs cursor-pointer"
              >
                موافق
              </button>
            </div>
          </motion.div>
        </div>
      )}

    </div>
  );
}
