/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Building, Search, Plus, Edit, Trash2, Mail, Phone, MapPin, 
  CreditCard, DollarSign, X, Check, Save, ShieldAlert, Award,
  FileText, ArrowUpRight, ArrowDownLeft, Layers, History, ChevronRight, AlertCircle, PieChart
} from 'lucide-react';
import { Customer, InvoiceItem, PaymentInstallment } from '../types';

interface CustomerModuleProps {
  customers: Customer[];
  onSave: (customers: Customer[]) => void;
  userRole: string;
}

export default function CustomerModule({ customers, onSave, userRole }: CustomerModuleProps) {
  const [search, setSearch] = useState('');
  
  // Fast Creation Modal state
  const [isFastCreateOpen, setIsFastCreateOpen] = useState(false);

  // Detail & Management Workspace state
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null);
  const [activeTab, setActiveTab] = useState<'overview' | 'invoices' | 'installments' | 'payments' | 'statement' | 'edit'>('overview');

  // Sub-dialogs inside detail workspace
  const [isAddInvoiceOpen, setIsAddInvoiceOpen] = useState(false);
  const [isAddPaymentOpen, setIsAddPaymentOpen] = useState(false);

  // Delete target ID for deletion confirmation modal
  const [deleteTargetId, setDeleteTargetId] = useState<string | null>(null);

  // Form fields for Fast Create / Edit Info
  const [name, setName] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [address, setAddress] = useState('');
  const [creditLimit, setCreditLimit] = useState<number>(100000);
  const [notes, setNotes] = useState('');

  // Working state when viewing/editing a selected customer
  const [totalRequired, setTotalRequired] = useState<number>(0);
  const [paymentsList, setPaymentsList] = useState<PaymentInstallment[]>([]);
  const [invoicesList, setInvoicesList] = useState<InvoiceItem[]>([]);

  // Individual new invoice sub-dialog fields
  const [newInvAmount, setNewInvAmount] = useState<number>(0);
  const [newInvDate, setNewInvDate] = useState<string>(new Date().toISOString().substring(0, 10));
  const [newInvNotes, setNewInvNotes] = useState<string>('');

  // Individual new payment sub-dialog fields
  const [newPayAmount, setNewPayAmount] = useState<number>(0);
  const [newPayDate, setNewPayDate] = useState<string>(new Date().toISOString().substring(0, 10));
  const [newPayMethod, setNewPayMethod] = useState<'cash' | 'bank_transfer' | 'check'>('cash');
  const [newPayNotes, setNewPayNotes] = useState<string>('');

  // Open Fast Creation Modal
  const openFastCreate = () => {
    setName('');
    setCompanyName('');
    setPhone('');
    setEmail('');
    setAddress('');
    setCreditLimit(100000);
    setNotes('');
    setIsFastCreateOpen(true);
  };

  // Save Fast Creation Modal (Basic info only)
  const handleFastCreateSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return alert('الرجاء كتابة اسم العميل أولاً');

    const newCustomer: Customer = {
      id: 'cust-' + Date.now(),
      name: name.trim(),
      companyName: companyName.trim(),
      phone: phone.trim(),
      email: email.trim(),
      address: address.trim(),
      creditLimit: creditLimit || 100000,
      balance: 0,
      totalRequired: 0,
      additionalNotes: notes.trim(),
      paymentsList: [],
      invoicesList: []
    };

    const updated = [...customers, newCustomer];
    onSave(updated);
    setIsFastCreateOpen(false);

    // Open detail modal for newly created customer immediately
    openCustomerDetail(newCustomer, 'overview');
  };

  // Open Detail / Workspace Modal for an existing customer
  const openCustomerDetail = (customer: Customer, initialTab: 'overview' | 'invoices' | 'installments' | 'payments' | 'statement' | 'edit' = 'overview') => {
    setSelectedCustomer(customer);
    setActiveTab(initialTab);

    // Populate form fields
    setName(customer.name);
    setCompanyName(customer.companyName || '');
    setPhone(customer.phone);
    setEmail(customer.email);
    setAddress(customer.address);
    setCreditLimit(customer.creditLimit);
    setNotes(customer.additionalNotes || '');

    // Financial lists
    setTotalRequired(customer.totalRequired !== undefined ? customer.totalRequired : customer.balance);
    setPaymentsList(customer.paymentsList || []);
    setInvoicesList(customer.invoicesList || []);

    // Reset sub-dialog inputs
    setNewInvAmount(0);
    setNewInvDate(new Date().toISOString().substring(0, 10));
    setNewInvNotes('');

    setNewPayAmount(0);
    setNewPayDate(new Date().toISOString().substring(0, 10));
    setNewPayMethod('cash');
    setNewPayNotes('');
  };

  // Save Basic Info Edits (Tab 'edit')
  const handleSaveInfoEdits = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCustomer) return;
    if (!name.trim()) return alert('الرجاء كتابة اسم العميل أولاً');

    const totalPaid = paymentsList.reduce((sum, p) => sum + p.amount, 0);
    const computedBalance = totalRequired - totalPaid;

    const updatedCustomers = customers.map(c => c.id === selectedCustomer.id ? {
      ...c,
      name: name.trim(),
      companyName: companyName.trim(),
      phone: phone.trim(),
      email: email.trim(),
      address: address.trim(),
      creditLimit,
      balance: computedBalance,
      additionalNotes: notes.trim(),
      totalRequired,
      paymentsList,
      invoicesList
    } : c);

    onSave(updatedCustomers);
    // Update local selected customer reference
    const updatedCustomer = updatedCustomers.find(c => c.id === selectedCustomer.id);
    if (updatedCustomer) setSelectedCustomer(updatedCustomer);
    alert('تم حفظ البيانات الأساسية للعميل بنجاح');
  };

  // Add Invoice / Job Order
  const handleAddInvoiceSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (newInvAmount <= 0) return alert('الرجاء إدخال مبلغ صحيح أكبر من الصفر');
    if (!selectedCustomer) return;

    const newInvoice: InvoiceItem = {
      id: 'inv-' + Date.now(),
      date: newInvDate,
      amount: newInvAmount,
      notes: newInvNotes.trim()
    };

    const updatedInvoices = [...invoicesList, newInvoice];
    const newTotalRequired = totalRequired + newInvAmount;
    const totalPaid = paymentsList.reduce((sum, p) => sum + p.amount, 0);
    const computedBalance = newTotalRequired - totalPaid;

    setInvoicesList(updatedInvoices);
    setTotalRequired(newTotalRequired);

    const updatedCustomers = customers.map(c => c.id === selectedCustomer.id ? {
      ...c,
      totalRequired: newTotalRequired,
      balance: computedBalance,
      invoicesList: updatedInvoices
    } : c);

    onSave(updatedCustomers);
    const refreshed = updatedCustomers.find(c => c.id === selectedCustomer.id);
    if (refreshed) setSelectedCustomer(refreshed);

    setIsAddInvoiceOpen(false);
    setNewInvAmount(0);
    setNewInvNotes('');
  };

  // Delete Invoice
  const handleRemoveInvoice = (invId: string, amount: number) => {
    if (!selectedCustomer) return;
    if (!confirm('هل أنت تأكد من رغبتك في حذف هذه الفاتورة؟ سيتم خصم قيمتها من إجمالي مديونية العميل.')) return;

    const updatedInvoices = invoicesList.filter(inv => inv.id !== invId);
    const newTotalRequired = Math.max(0, totalRequired - amount);
    const totalPaid = paymentsList.reduce((sum, p) => sum + p.amount, 0);
    const computedBalance = newTotalRequired - totalPaid;

    setInvoicesList(updatedInvoices);
    setTotalRequired(newTotalRequired);

    const updatedCustomers = customers.map(c => c.id === selectedCustomer.id ? {
      ...c,
      totalRequired: newTotalRequired,
      balance: computedBalance,
      invoicesList: updatedInvoices
    } : c);

    onSave(updatedCustomers);
    const refreshed = updatedCustomers.find(c => c.id === selectedCustomer.id);
    if (refreshed) setSelectedCustomer(refreshed);
  };

  // Add Payment
  const handleAddPaymentSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (newPayAmount <= 0) return alert('الرجاء إدخال مبلغ صحيح أكبر من الصفر');
    if (!selectedCustomer) return;

    const newPayment: PaymentInstallment = {
      id: 'pay-' + Date.now(),
      date: newPayDate,
      amount: newPayAmount,
      paymentMethod: newPayMethod,
      notes: newPayNotes.trim()
    };

    const updatedPayments = [...paymentsList, newPayment];
    const totalPaid = updatedPayments.reduce((sum, p) => sum + p.amount, 0);
    const computedBalance = totalRequired - totalPaid;

    setPaymentsList(updatedPayments);

    const updatedCustomers = customers.map(c => c.id === selectedCustomer.id ? {
      ...c,
      balance: computedBalance,
      paymentsList: updatedPayments
    } : c);

    onSave(updatedCustomers);
    const refreshed = updatedCustomers.find(c => c.id === selectedCustomer.id);
    if (refreshed) setSelectedCustomer(refreshed);

    setIsAddPaymentOpen(false);
    setNewPayAmount(0);
    setNewPayNotes('');
  };

  // Delete Payment
  const handleRemovePayment = (payId: string) => {
    if (!selectedCustomer) return;
    if (!confirm('هل أنت تأكد من رغبتك في حذف هذه الدفعة المسددة؟ سيتم إعادة إضافة قيمتها لمديونية العميل.')) return;

    const updatedPayments = paymentsList.filter(p => p.id !== payId);
    const totalPaid = updatedPayments.reduce((sum, p) => sum + p.amount, 0);
    const computedBalance = totalRequired - totalPaid;

    setPaymentsList(updatedPayments);

    const updatedCustomers = customers.map(c => c.id === selectedCustomer.id ? {
      ...c,
      balance: computedBalance,
      paymentsList: updatedPayments
    } : c);

    onSave(updatedCustomers);
    const refreshed = updatedCustomers.find(c => c.id === selectedCustomer.id);
    if (refreshed) setSelectedCustomer(refreshed);
  };

  // Delete Customer
  const confirmDeleteCustomer = () => {
    if (!deleteTargetId) return;
    const updated = customers.filter(c => c.id !== deleteTargetId);
    onSave(updated);
    if (selectedCustomer && selectedCustomer.id === deleteTargetId) {
      setSelectedCustomer(null);
    }
    setDeleteTargetId(null);
  };

  // Filtered List
  const filteredCustomers = customers.filter(c => {
    return c.name.toLowerCase().includes(search.toLowerCase()) || 
           (c.companyName && c.companyName.toLowerCase().includes(search.toLowerCase())) ||
           c.phone.includes(search);
  });

  // Financial helpers for active selected customer
  const currentTotalReq = selectedCustomer ? (selectedCustomer.totalRequired !== undefined ? selectedCustomer.totalRequired : selectedCustomer.balance) : 0;
  const currentTotalPaid = selectedCustomer ? (selectedCustomer.paymentsList || []).reduce((sum, p) => sum + p.amount, 0) : 0;
  const currentBalance = currentTotalReq - currentTotalPaid;
  const creditUsagePercent = selectedCustomer ? Math.min(Math.round((currentBalance / selectedCustomer.creditLimit) * 100), 100) : 0;

  return (
    <div className="space-y-6 text-right" dir="rtl">
      
      {/* Module Title and Actions */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-slate-900/60 p-4 rounded-2xl border border-slate-800/80">
        <div>
          <h2 className="text-xl font-black text-white flex items-center gap-2">
            <Building className="w-5 h-5 text-amber-500" />
            إدارة حسابات وفهارس العملاء
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">سجل وشبكة علاقات العملاء، متابعة المبيعات والمدفوعات وكشوف الحسابات</p>
        </div>
        
        <button
          onClick={openFastCreate}
          className="bg-amber-500 hover:bg-amber-400 font-bold text-slate-950 px-4 py-2.5 rounded-xl text-xs flex items-center gap-2 cursor-pointer shadow-lg shadow-amber-500/10 transition"
        >
          <Plus className="w-4 h-4 text-slate-950" />
          تسجيل عميل جديد
        </button>
      </div>

      {/* Control Tools */}
      <div className="relative">
        <span className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-500 pointer-events-none">
          <Search className="w-4 h-4" />
        </span>
        <input
          type="text"
          placeholder="ابحث باسم العميل، اسم الشركة، أو رقم الهاتف..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full bg-slate-950 border border-slate-800 pr-10 pl-4 py-2.5 text-xs rounded-xl text-white placeholder-slate-600 focus:outline-none focus:ring-1 focus:ring-amber-500 focus:border-transparent transition"
        />
      </div>

      {/* Grid of Customers */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredCustomers.length > 0 ? (
          filteredCustomers.map((customer) => {
            const totReq = customer.totalRequired !== undefined ? customer.totalRequired : customer.balance;
            const totPaid = (customer.paymentsList || []).reduce((sum, p) => sum + p.amount, 0);
            const netBal = totReq - totPaid;
            const utilizationPercent = Math.min(Math.round((netBal / customer.creditLimit) * 100), 100);
            const limitWarning = utilizationPercent >= 85;

            return (
              <motion.div
                key={customer.id}
                whileHover={{ y: -2 }}
                className="bg-slate-950 border border-slate-800/80 p-5 rounded-2xl flex flex-col justify-between hover:border-amber-500/30 transition duration-300"
              >
                <div>
                  <div className="flex justify-between items-start gap-2">
                    <span className="p-2.5 bg-slate-900 border border-slate-800 text-amber-400 rounded-xl">
                      <Award className="w-4.5 h-4.5 text-amber-500" />
                    </span>
                    <div className="text-right flex-1">
                      <h4 className="font-bold text-white text-sm whitespace-nowrap overflow-hidden text-ellipsis max-w-[180px]" title={customer.name}>
                        {customer.name}
                      </h4>
                      {customer.companyName && (
                        <span className="text-[11px] text-amber-500/90 font-bold block mt-0.5">{customer.companyName}</span>
                      )}
                    </div>
                  </div>

                  {/* Contacts */}
                  <div className="mt-4 space-y-2 text-xs text-slate-400 border-t border-b border-slate-900/80 py-3">
                    <div className="flex items-center gap-2">
                      <Phone className="w-3.5 h-3.5 text-slate-500" />
                      <span className="font-mono text-xs text-slate-200">{customer.phone}</span>
                    </div>
                    {customer.email && (
                      <div className="flex items-center gap-2">
                        <Mail className="w-3.5 h-3.5 text-slate-500" />
                        <span className="font-mono text-[10px] text-slate-400 truncate">{customer.email}</span>
                      </div>
                    )}
                    <div className="flex items-center gap-2">
                      <MapPin className="w-3.5 h-3.5 text-slate-500" />
                      <span className="text-[10px] text-slate-400 truncate">{customer.address || 'العنوان غير محدد'}</span>
                    </div>
                  </div>

                  {/* Quick Metrics */}
                  <div className="mt-3 grid grid-cols-3 gap-1.5 text-center bg-slate-900/60 p-2.5 rounded-xl border border-slate-900">
                    <div>
                      <div className="text-[9px] text-slate-500 font-bold">المطلوب الكلي</div>
                      <div className="text-[11px] font-bold text-slate-300 font-mono mt-0.5">{totReq.toLocaleString()}</div>
                    </div>
                    <div className="border-r border-l border-slate-800/80">
                      <div className="text-[9px] text-emerald-500 font-bold">المدفوع</div>
                      <div className="text-[11px] font-bold text-emerald-400 font-mono mt-0.5">{totPaid.toLocaleString()}</div>
                    </div>
                    <div>
                      <div className="text-[9px] text-red-400 font-bold">المتبقي الجاري</div>
                      <div className="text-[11px] font-bold text-red-400 font-mono mt-0.5">{netBal.toLocaleString()}</div>
                    </div>
                  </div>

                  {/* Credit Usage Progress */}
                  <div className="mt-3 space-y-1.5">
                    <div className="flex justify-between text-[10px]">
                      <span className="text-slate-400">سقف الائتمان: <strong className="font-mono text-white">{customer.creditLimit.toLocaleString()}</strong> جنيه</span>
                      <span className={limitWarning ? 'text-red-400 font-bold' : 'text-slate-500'}>استهلاك {utilizationPercent}%</span>
                    </div>
                    <div className="w-full bg-slate-900 h-1.5 rounded-full overflow-hidden">
                      <div 
                        className={`h-full rounded-full transition-all ${limitWarning ? 'bg-red-500' : 'bg-amber-500'}`} 
                        style={{ width: `${utilizationPercent}%` }}
                      />
                    </div>
                  </div>
                </div>

                {/* Card Actions */}
                <div className="mt-4 pt-3 border-t border-slate-900 flex items-center justify-between gap-2">
                  <button
                    onClick={() => openCustomerDetail(customer, 'overview')}
                    className="flex-1 bg-amber-500/10 hover:bg-amber-500/20 text-amber-400 border border-amber-500/20 rounded-xl text-xs font-bold py-2 px-3 flex items-center justify-center gap-1.5 transition cursor-pointer"
                  >
                    <FileText className="w-3.5 h-3.5" />
                    عرض الحساب والمعاملات
                  </button>
                  <button
                    onClick={() => setDeleteTargetId(customer.id)}
                    className="p-2 bg-slate-900 hover:bg-red-500/10 hover:text-red-400 text-slate-500 rounded-xl transition cursor-pointer"
                    title="حذف العميل"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </motion.div>
            );
          })
        ) : (
          <div className="col-span-1 md:col-span-2 lg:col-span-3 text-center py-12 text-slate-500 bg-slate-950/40 border border-slate-800/80 rounded-2xl">
            لا توجد حسابات عملاء متطابقة مع البحث. يمكنك الضغط على "تسجيل عميل جديد" للإضافة السريعة.
          </div>
        )}
      </div>

      {/* MODAL 1: FAST NEW CUSTOMER CREATION MODAL */}
      <AnimatePresence>
        {isFastCreateOpen && (
          <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center z-50 p-4">
            <motion.div 
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-slate-950 border border-slate-800 rounded-2xl p-6 w-full max-w-lg text-right shadow-2xl overflow-y-auto max-h-[90vh]"
            >
              <div className="flex justify-between items-center mb-5 pb-3 border-b border-slate-900">
                <button
                  type="button"
                  onClick={() => setIsFastCreateOpen(false)}
                  className="p-1.5 bg-slate-900 text-slate-400 hover:text-white rounded-lg transition"
                >
                  <X className="w-4 h-4" />
                </button>
                <h3 className="text-sm font-bold text-white flex items-center gap-2">
                  <Plus className="w-4 h-4 text-amber-500" />
                  تسجيل عميل جديد (إدخال سريع)
                </h3>
              </div>

              <form onSubmit={handleFastCreateSave} className="space-y-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-300">اسم العميل بالكامل <span className="text-red-400">*</span></label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="مثال: المهندس يوسف الحربي"
                    className="w-full bg-slate-900 border border-slate-800 px-3 py-2 text-xs rounded-xl text-white placeholder-slate-600 focus:outline-none focus:ring-1 focus:ring-amber-500"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-300">اسم الشركة / المؤسسة التجاري</label>
                  <input
                    type="text"
                    value={companyName}
                    onChange={(e) => setCompanyName(e.target.value)}
                    placeholder="مثال: مصنع أو شركة عميلة"
                    className="w-full bg-slate-900 border border-slate-800 px-3 py-2 text-xs rounded-xl text-white placeholder-slate-600 focus:outline-none focus:ring-1 focus:ring-amber-500"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-300">رقم الهاتف / الجوال <span className="text-red-400">*</span></label>
                    <input
                      type="text"
                      required
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="010XXXXXXXX"
                      className="w-full bg-slate-900 border border-slate-800 px-3 py-2 text-xs rounded-xl text-white font-mono placeholder-slate-600 text-left focus:outline-none focus:ring-1 focus:ring-amber-500"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-300">البريد الإلكتروني</label>
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="client@company.com"
                      className="w-full bg-slate-900 border border-slate-800 px-3 py-2 text-xs rounded-xl text-white font-mono placeholder-slate-600 text-left focus:outline-none focus:ring-1 focus:ring-amber-500"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-300">سقف الائتمان (جنيه)</label>
                    <input
                      type="number"
                      value={creditLimit}
                      onChange={(e) => setCreditLimit(parseInt(e.target.value) || 0)}
                      className="w-full bg-slate-900 border border-slate-800 px-3 py-2 text-xs rounded-xl text-white font-mono text-left focus:outline-none focus:ring-1 focus:ring-amber-500"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-300">العنوان أو النطاق الجغرافي</label>
                    <input
                      type="text"
                      value={address}
                      onChange={(e) => setAddress(e.target.value)}
                      placeholder="المدينة / المنطقة Industrial Zone"
                      className="w-full bg-slate-900 border border-slate-800 px-3 py-2 text-xs rounded-xl text-white placeholder-slate-600 focus:outline-none focus:ring-1 focus:ring-amber-500"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-300">ملاحظات أولية</label>
                  <textarea
                    rows={2}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="أي ملاحظات خاصة بطريقة التعامل..."
                    className="w-full bg-slate-900 border border-slate-800 p-3 text-xs rounded-xl text-white placeholder-slate-600 focus:outline-none focus:ring-1 focus:ring-amber-500"
                  />
                </div>

                <div className="flex justify-end gap-2 pt-3 border-t border-slate-900">
                  <button
                    type="button"
                    onClick={() => setIsFastCreateOpen(false)}
                    className="px-4 py-2 bg-slate-900 text-slate-400 hover:text-white rounded-xl text-xs font-bold transition"
                  >
                    إلغاء
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 rounded-xl text-xs font-bold transition shadow-lg shadow-amber-500/10"
                  >
                    حفظ وتسجيل العميل
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* MODAL 2: DETAILED CUSTOMER WORKSPACE (TABBED UI) */}
      <AnimatePresence>
        {selectedCustomer && (
          <div className="fixed inset-0 bg-slate-950/85 backdrop-blur-md flex items-center justify-center z-50 p-2 sm:p-4">
            <motion.div 
              initial={{ scale: 0.96, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.96, opacity: 0 }}
              className="bg-slate-950 border border-slate-800 rounded-3xl w-full max-w-4xl text-right shadow-2xl flex flex-col max-h-[92vh] overflow-hidden"
            >
              {/* Top Header */}
              <div className="p-4 sm:p-6 bg-slate-900/60 border-b border-slate-800 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="p-3 bg-amber-500/10 border border-amber-500/20 text-amber-500 rounded-2xl">
                    <Building className="w-6 h-6" />
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-white flex items-center gap-2">
                      {selectedCustomer.name}
                      {selectedCustomer.companyName && (
                        <span className="text-xs bg-amber-500/10 border border-amber-500/20 text-amber-400 px-2.5 py-0.5 rounded-full font-bold">
                          {selectedCustomer.companyName}
                        </span>
                      )}
                    </h3>
                    <div className="flex items-center gap-3 text-xs text-slate-400 mt-1 font-mono">
                      <span>{selectedCustomer.phone}</span>
                      {selectedCustomer.email && <span>• {selectedCustomer.email}</span>}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setDeleteTargetId(selectedCustomer.id)}
                    className="p-2 bg-slate-900 hover:bg-red-500/10 hover:text-red-400 text-slate-400 border border-slate-800 rounded-xl text-xs transition flex items-center gap-1 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                    <span>حذف</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedCustomer(null)}
                    className="p-2 bg-slate-900 text-slate-400 hover:text-white border border-slate-800 rounded-xl transition cursor-pointer"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
              </div>

              {/* Navigation Tabs Bar */}
              <div className="bg-slate-950 border-b border-slate-800/80 px-4 pt-2 flex items-center gap-1 overflow-x-auto scrollbar-none">
                {[
                  { id: 'overview', label: 'نظرة عامة', icon: PieChart },
                  { id: 'invoices', label: 'الفواتير وأوامر الشغل', icon: FileText, count: invoicesList.length },
                  { id: 'installments', label: 'الأقساط والالتزامات', icon: Layers },
                  { id: 'payments', label: 'المدفوعات والتحصيلات', icon: DollarSign, count: paymentsList.length },
                  { id: 'statement', label: 'كشف الحساب', icon: History },
                  { id: 'edit', label: 'تعديل البيانات', icon: Edit },
                ].map((tab) => {
                  const Icon = tab.icon;
                  const isActive = activeTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      onClick={() => setActiveTab(tab.id as any)}
                      className={`px-3.5 py-2.5 text-xs font-bold rounded-t-xl transition flex items-center gap-2 whitespace-nowrap cursor-pointer border-b-2 ${
                        isActive 
                          ? 'bg-slate-900/80 text-amber-400 border-amber-500' 
                          : 'text-slate-400 hover:text-slate-200 border-transparent hover:bg-slate-900/30'
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                      <span>{tab.label}</span>
                      {tab.count !== undefined && (
                        <span className={`text-[10px] px-1.5 py-0.2 rounded-full ${isActive ? 'bg-amber-500/20 text-amber-300' : 'bg-slate-800 text-slate-400'}`}>
                          {tab.count}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>

              {/* Tab Contents Container */}
              <div className="p-4 sm:p-6 overflow-y-auto flex-1 space-y-5">

                {/* TAB 1: OVERVIEW */}
                {activeTab === 'overview' && (
                  <div className="space-y-5">
                    {/* Key Metric Cards */}
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                      <div className="bg-slate-900/60 border border-slate-800/80 p-4 rounded-2xl">
                        <span className="text-[10px] text-slate-400 font-bold block">الرصيد المتبقي المستحق</span>
                        <div className="text-lg font-black text-red-400 font-mono mt-1">{currentBalance.toLocaleString()} <span className="text-xs">جنيه</span></div>
                      </div>

                      <div className="bg-slate-900/60 border border-slate-800/80 p-4 rounded-2xl">
                        <span className="text-[10px] text-slate-400 font-bold block">إجمالي المطلوب (المبيعات)</span>
                        <div className="text-lg font-black text-slate-200 font-mono mt-1">{currentTotalReq.toLocaleString()} <span className="text-xs">جنيه</span></div>
                      </div>

                      <div className="bg-slate-900/60 border border-slate-800/80 p-4 rounded-2xl">
                        <span className="text-[10px] text-slate-400 font-bold block">إجمالي التحصيلات (المدفوع)</span>
                        <div className="text-lg font-black text-emerald-400 font-mono mt-1">{currentTotalPaid.toLocaleString()} <span className="text-xs">جنيه</span></div>
                      </div>

                      <div className="bg-slate-900/60 border border-slate-800/80 p-4 rounded-2xl">
                        <span className="text-[10px] text-slate-400 font-bold block">عدد الفواتير الصادرة</span>
                        <div className="text-lg font-black text-amber-400 font-mono mt-1">{invoicesList.length} <span className="text-xs">فاتورة</span></div>
                      </div>
                    </div>

                    {/* Credit usage meter */}
                    <div className="p-4 bg-slate-900/40 border border-slate-800/80 rounded-2xl space-y-2">
                      <div className="flex justify-between items-center text-xs">
                        <span className="font-bold text-slate-300">سقف الائتمان المسموح: <strong className="font-mono text-white">{selectedCustomer.creditLimit.toLocaleString()}</strong> جنيه</span>
                        <span className={creditUsagePercent >= 85 ? 'text-red-400 font-bold flex items-center gap-1' : 'text-slate-400'}>
                          {creditUsagePercent >= 85 && <ShieldAlert className="w-3.5 h-3.5" />}
                          استهلاك {creditUsagePercent}% من السقف
                        </span>
                      </div>
                      <div className="w-full bg-slate-900 h-2 rounded-full overflow-hidden">
                        <div 
                          className={`h-full rounded-full transition-all ${creditUsagePercent >= 85 ? 'bg-red-500' : 'bg-amber-500'}`}
                          style={{ width: `${creditUsagePercent}%` }}
                        />
                      </div>
                    </div>

                    {/* Contact & Profile Details Grid */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="bg-slate-900/30 border border-slate-800/80 p-4 rounded-2xl space-y-3">
                        <h4 className="text-xs font-bold text-slate-300 border-b border-slate-800 pb-2">معلومات الاتصال المعتمدة</h4>
                        <div className="space-y-2 text-xs text-slate-400">
                          <div className="flex items-center justify-between">
                            <span>الهاتف الرئيسي:</span>
                            <span className="font-mono text-white">{selectedCustomer.phone}</span>
                          </div>
                          <div className="flex items-center justify-between">
                            <span>البريد الإلكتروني:</span>
                            <span className="font-mono text-white">{selectedCustomer.email || 'غير مدخل'}</span>
                          </div>
                          <div className="flex items-center justify-between">
                            <span>العنوان:</span>
                            <span className="text-white">{selectedCustomer.address || 'غير مدخل'}</span>
                          </div>
                        </div>
                      </div>

                      <div className="bg-slate-900/30 border border-slate-800/80 p-4 rounded-2xl space-y-3">
                        <h4 className="text-xs font-bold text-slate-300 border-b border-slate-800 pb-2">ملاحظات الحساب والسياسات</h4>
                        <p className="text-xs text-slate-400 leading-relaxed min-h-[60px]">
                          {selectedCustomer.additionalNotes || 'لا توجد ملاحظات مسجلة على هذا العميل.'}
                        </p>
                      </div>
                    </div>
                  </div>
                )}

                {/* TAB 2: INVOICES */}
                {activeTab === 'invoices' && (
                  <div className="space-y-4">
                    <div className="flex justify-between items-center bg-slate-900/40 p-3 rounded-2xl border border-slate-800/80">
                      <div>
                        <h4 className="text-xs font-bold text-white">سجل الفواتير وأوامر الشغل الصادرة</h4>
                        <p className="text-[11px] text-slate-400">إجمالي الفواتير: <strong className="font-mono text-amber-400">{currentTotalReq.toLocaleString()} جنيه</strong></p>
                      </div>
                      <button
                        onClick={() => setIsAddInvoiceOpen(true)}
                        className="bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold py-2 px-3.5 rounded-xl flex items-center gap-1.5 transition cursor-pointer"
                      >
                        <Plus className="w-4 h-4" />
                        <span>فاتورة جديدة</span>
                      </button>
                    </div>

                    {invoicesList.length > 0 ? (
                      <div className="border border-slate-800/80 rounded-2xl overflow-hidden bg-slate-950">
                        <table className="w-full text-right text-xs">
                          <thead className="bg-slate-900/80 text-slate-400 border-b border-slate-800">
                            <tr>
                              <th className="p-3">التاريخ</th>
                              <th className="p-3">البيان / ملاحظات الفاتورة</th>
                              <th className="p-3 text-left">قيمة الفاتورة</th>
                              <th className="p-3 text-center">التحكم</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-800/50 text-slate-300">
                            {invoicesList.map((inv) => (
                              <tr key={inv.id} className="hover:bg-slate-900/30 transition">
                                <td className="p-3 font-mono text-slate-400">{inv.date}</td>
                                <td className="p-3 text-slate-200">{inv.notes || 'فاتورة مبيعات'}</td>
                                <td className="p-3 font-mono font-bold text-amber-400 text-left">{inv.amount.toLocaleString()} جنيه</td>
                                <td className="p-3 text-center">
                                  <button
                                    type="button"
                                    onClick={() => handleRemoveInvoice(inv.id, inv.amount)}
                                    className="p-1 text-red-400 hover:bg-red-500/10 rounded-lg transition"
                                    title="حذف الفاتورة"
                                  >
                                    <Trash2 className="w-4 h-4" />
                                  </button>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    ) : (
                      <div className="text-center py-12 text-slate-500 bg-slate-900/20 rounded-2xl border border-slate-800/80 text-xs">
                        لا توجد فواتير أو أمر شغل صادرة للعميل حتى الآن. اضغط على "+ فاتورة جديدة" لإضافة فاتورة.
                      </div>
                    )}
                  </div>
                )}

                {/* TAB 3: INSTALLMENTS */}
                {activeTab === 'installments' && (
                  <div className="space-y-4">
                    <div className="bg-slate-900/40 p-4 rounded-2xl border border-slate-800/80 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
                      <div>
                        <h4 className="text-xs font-bold text-white">متابعة الأقساط والالتزامات المالية</h4>
                        <p className="text-[11px] text-slate-400 mt-0.5">تفاصيل السداد والالتزامات القائمة للعميل</p>
                      </div>
                      <div className="flex items-center gap-2">
                        {currentBalance > 0 ? (
                          <span className="bg-amber-500/10 border border-amber-500/20 text-amber-400 text-xs font-bold px-3 py-1 rounded-full flex items-center gap-1">
                            <AlertCircle className="w-3.5 h-3.5" />
                            يوجد مديونية قائمة: {currentBalance.toLocaleString()} جنيه
                          </span>
                        ) : (
                          <span className="bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs font-bold px-3 py-1 rounded-full flex items-center gap-1">
                            <Check className="w-3.5 h-3.5" />
                            تم سداد كافة المستحقات
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div className="bg-slate-900/50 border border-slate-800 p-4 rounded-2xl text-center">
                        <span className="text-[10px] text-slate-500 font-bold">إجمالي المطالبات</span>
                        <div className="text-base font-bold text-white font-mono mt-1">{currentTotalReq.toLocaleString()} جنيه</div>
                      </div>
                      <div className="bg-slate-900/50 border border-slate-800 p-4 rounded-2xl text-center">
                        <span className="text-[10px] text-emerald-500 font-bold">المسدد بالفعل</span>
                        <div className="text-base font-bold text-emerald-400 font-mono mt-1">{currentTotalPaid.toLocaleString()} جنيه</div>
                      </div>
                      <div className="bg-slate-900/50 border border-slate-800 p-4 rounded-2xl text-center">
                        <span className="text-[10px] text-red-400 font-bold">صافي المتبقي</span>
                        <div className="text-base font-bold text-red-400 font-mono mt-1">{currentBalance.toLocaleString()} جنيه</div>
                      </div>
                    </div>

                    <div className="flex justify-end pt-2">
                      <button
                        onClick={() => setIsAddPaymentOpen(true)}
                        className="bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold py-2 px-4 rounded-xl flex items-center gap-1.5 transition cursor-pointer"
                      >
                        <Plus className="w-4 h-4" />
                        <span>تسجيل دفعة / قسط جديد</span>
                      </button>
                    </div>
                  </div>
                )}

                {/* TAB 4: PAYMENTS */}
                {activeTab === 'payments' && (
                  <div className="space-y-4">
                    <div className="flex justify-between items-center bg-slate-900/40 p-3 rounded-2xl border border-slate-800/80">
                      <div>
                        <h4 className="text-xs font-bold text-white">سجل الدفعات والتحصيلات المستلمة</h4>
                        <p className="text-[11px] text-slate-400">إجمالي التحصيلات: <strong className="font-mono text-emerald-400">{currentTotalPaid.toLocaleString()} جنيه</strong></p>
                      </div>
                      <button
                        onClick={() => setIsAddPaymentOpen(true)}
                        className="bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold py-2 px-3.5 rounded-xl flex items-center gap-1.5 transition cursor-pointer"
                      >
                        <Plus className="w-4 h-4" />
                        <span>تسجيل دفعة</span>
                      </button>
                    </div>

                    {paymentsList.length > 0 ? (
                      <div className="border border-slate-800/80 rounded-2xl overflow-hidden bg-slate-950">
                        <table className="w-full text-right text-xs">
                          <thead className="bg-slate-900/80 text-slate-400 border-b border-slate-800">
                            <tr>
                              <th className="p-3">التاريخ</th>
                              <th className="p-3">طريقة الدفع</th>
                              <th className="p-3">الملاحظات / البيان</th>
                              <th className="p-3 text-left">المبلغ المسدد</th>
                              <th className="p-3 text-center">التحكم</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-800/50 text-slate-300">
                            {paymentsList.map((pay) => (
                              <tr key={pay.id} className="hover:bg-slate-900/30 transition">
                                <td className="p-3 font-mono text-slate-400">{pay.date}</td>
                                <td className="p-3 font-bold text-slate-200">
                                  {pay.paymentMethod === 'cash' ? 'نقداً (كاش)' : pay.paymentMethod === 'bank_transfer' ? 'تحويل بنكي' : 'شيك'}
                                </td>
                                <td className="p-3 text-slate-300">{pay.notes || 'دفعة مقبوضة'}</td>
                                <td className="p-3 font-mono font-bold text-emerald-400 text-left">{pay.amount.toLocaleString()} جنيه</td>
                                <td className="p-3 text-center">
                                  <button
                                    type="button"
                                    onClick={() => handleRemovePayment(pay.id)}
                                    className="p-1 text-red-400 hover:bg-red-500/10 rounded-lg transition"
                                    title="حذف الدفعة"
                                  >
                                    <Trash2 className="w-4 h-4" />
                                  </button>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    ) : (
                      <div className="text-center py-12 text-slate-500 bg-slate-900/20 rounded-2xl border border-slate-800/80 text-xs">
                        لا يوجد دفعات أو تحصيلات مسجلة لهذا العميل حتى الآن. اضغط على "+ تسجيل دفعة" للبدء.
                      </div>
                    )}
                  </div>
                )}

                {/* TAB 5: STATEMENT OF ACCOUNT */}
                {activeTab === 'statement' && (
                  <div className="space-y-4">
                    <div className="bg-slate-900/40 p-4 rounded-2xl border border-slate-800/80 flex justify-between items-center">
                      <div>
                        <h4 className="text-xs font-bold text-white">ملخص كشف حساب العميل</h4>
                        <p className="text-[11px] text-slate-400">بيان حركة الحساب حتى تاريخه</p>
                      </div>
                      <div className="text-left font-mono">
                        <span className="text-[10px] text-slate-400 block font-sans">الرصيد النهائي المستحق:</span>
                        <span className="text-base font-black text-amber-400">{currentBalance.toLocaleString()} جنيه</span>
                      </div>
                    </div>

                    <div className="space-y-2 text-xs">
                      <div className="bg-slate-900/20 border border-slate-800 p-3 rounded-xl flex justify-between items-center">
                        <span className="text-slate-300">إجمالي قيمة أوامر الشغل والفواتير (+ دائن):</span>
                        <span className="font-mono font-bold text-amber-400">+{currentTotalReq.toLocaleString()} جنيه</span>
                      </div>
                      <div className="bg-slate-900/20 border border-slate-800 p-3 rounded-xl flex justify-between items-center">
                        <span className="text-slate-300">إجمالي المدفوعات والتحصيلات (- مدين):</span>
                        <span className="font-mono font-bold text-emerald-400">-{currentTotalPaid.toLocaleString()} جنيه</span>
                      </div>
                      <div className="bg-slate-900/60 border border-slate-800 p-3 rounded-xl flex justify-between items-center font-bold">
                        <span className="text-white">الصافي الجاري المستحق:</span>
                        <span className="font-mono text-red-400">{currentBalance.toLocaleString()} جنيه</span>
                      </div>
                    </div>
                  </div>
                )}

                {/* TAB 6: EDIT BASIC INFO */}
                {activeTab === 'edit' && (
                  <form onSubmit={handleSaveInfoEdits} className="space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="space-y-1.5">
                        <label className="text-xs font-bold text-slate-300">اسم العميل بالكامل</label>
                        <input
                          type="text"
                          required
                          value={name}
                          onChange={(e) => setName(e.target.value)}
                          className="w-full bg-slate-900 border border-slate-800 px-3 py-2 text-xs rounded-xl text-white"
                        />
                      </div>

                      <div className="space-y-1.5">
                        <label className="text-xs font-bold text-slate-300">اسم الشركة / المؤسسة</label>
                        <input
                          type="text"
                          value={companyName}
                          onChange={(e) => setCompanyName(e.target.value)}
                          className="w-full bg-slate-900 border border-slate-800 px-3 py-2 text-xs rounded-xl text-white"
                        />
                      </div>

                      <div className="space-y-1.5">
                        <label className="text-xs font-bold text-slate-300">رقم الهاتف</label>
                        <input
                          type="text"
                          required
                          value={phone}
                          onChange={(e) => setPhone(e.target.value)}
                          className="w-full bg-slate-900 border border-slate-800 px-3 py-2 text-xs rounded-xl text-white font-mono text-left"
                        />
                      </div>

                      <div className="space-y-1.5">
                        <label className="text-xs font-bold text-slate-300">البريد الإلكتروني</label>
                        <input
                          type="email"
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          className="w-full bg-slate-900 border border-slate-800 px-3 py-2 text-xs rounded-xl text-white font-mono text-left"
                        />
                      </div>

                      <div className="space-y-1.5">
                        <label className="text-xs font-bold text-slate-300">العنوان</label>
                        <input
                          type="text"
                          value={address}
                          onChange={(e) => setAddress(e.target.value)}
                          className="w-full bg-slate-900 border border-slate-800 px-3 py-2 text-xs rounded-xl text-white"
                        />
                      </div>

                      <div className="space-y-1.5">
                        <label className="text-xs font-bold text-slate-300">سقف الائتمان (جنيه)</label>
                        <input
                          type="number"
                          value={creditLimit}
                          onChange={(e) => setCreditLimit(parseInt(e.target.value) || 0)}
                          className="w-full bg-slate-900 border border-slate-800 px-3 py-2 text-xs rounded-xl text-white font-mono text-left"
                        />
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-xs font-bold text-slate-300">الملاحظات العامة</label>
                      <textarea
                        rows={3}
                        value={notes}
                        onChange={(e) => setNotes(e.target.value)}
                        className="w-full bg-slate-900 border border-slate-800 p-3 text-xs rounded-xl text-white"
                      />
                    </div>

                    <div className="flex justify-end pt-2">
                      <button
                        type="submit"
                        className="bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold px-5 py-2.5 rounded-xl text-xs flex items-center gap-2 transition cursor-pointer"
                      >
                        <Save className="w-4 h-4" />
                        <span>حفظ التعديلات الأساسية</span>
                      </button>
                    </div>
                  </form>
                )}

              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* SUB-DIALOG 1: ADD INVOICE */}
      <AnimatePresence>
        {isAddInvoiceOpen && (
          <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center z-[60] p-4">
            <motion.div 
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-slate-950 border border-slate-800 rounded-2xl p-5 w-full max-w-md text-right shadow-2xl space-y-4"
            >
              <div className="flex justify-between items-center pb-3 border-b border-slate-900">
                <button
                  type="button"
                  onClick={() => setIsAddInvoiceOpen(false)}
                  className="p-1 text-slate-400 hover:text-white"
                >
                  <X className="w-4 h-4" />
                </button>
                <h4 className="text-xs font-bold text-white flex items-center gap-1.5">
                  <FileText className="w-4 h-4 text-amber-500" />
                  قيد فاتورة / أمر شغل جديد
                </h4>
              </div>

              <form onSubmit={handleAddInvoiceSubmit} className="space-y-3">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-300">قيمة الفاتورة (جنيه) <span className="text-red-400">*</span></label>
                  <input
                    type="number"
                    required
                    value={newInvAmount || ''}
                    onChange={(e) => setNewInvAmount(parseFloat(e.target.value) || 0)}
                    placeholder="أدخل المبلغ"
                    className="w-full bg-slate-900 border border-slate-800 px-3 py-2 text-xs rounded-xl text-white font-mono text-left focus:outline-none focus:ring-1 focus:ring-amber-500"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-300">تاريخ الفاتورة</label>
                  <input
                    type="date"
                    value={newInvDate}
                    onChange={(e) => setNewInvDate(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-800 px-3 py-2 text-xs rounded-xl text-white font-mono"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-300">بيان وملاحظات الفاتورة</label>
                  <input
                    type="text"
                    value={newInvNotes}
                    onChange={(e) => setNewInvNotes(e.target.value)}
                    placeholder="تفاصيل أمر الشغل أو الكرتون المورد..."
                    className="w-full bg-slate-900 border border-slate-800 px-3 py-2 text-xs rounded-xl text-white"
                  />
                </div>

                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setIsAddInvoiceOpen(false)}
                    className="px-3 py-2 bg-slate-900 text-slate-400 text-xs rounded-xl"
                  >
                    إلغاء
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs rounded-xl"
                  >
                    حفظ الفاتورة
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* SUB-DIALOG 2: ADD PAYMENT */}
      <AnimatePresence>
        {isAddPaymentOpen && (
          <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center z-[60] p-4">
            <motion.div 
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-slate-950 border border-slate-800 rounded-2xl p-5 w-full max-w-md text-right shadow-2xl space-y-4"
            >
              <div className="flex justify-between items-center pb-3 border-b border-slate-900">
                <button
                  type="button"
                  onClick={() => setIsAddPaymentOpen(false)}
                  className="p-1 text-slate-400 hover:text-white"
                >
                  <X className="w-4 h-4" />
                </button>
                <h4 className="text-xs font-bold text-white flex items-center gap-1.5">
                  <DollarSign className="w-4 h-4 text-emerald-500" />
                  تسجيل دفعة / سند قبض جديد
                </h4>
              </div>

              <form onSubmit={handleAddPaymentSubmit} className="space-y-3">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-300">مبلغ الدفعة (جنيه) <span className="text-red-400">*</span></label>
                  <input
                    type="number"
                    required
                    value={newPayAmount || ''}
                    onChange={(e) => setNewPayAmount(parseFloat(e.target.value) || 0)}
                    placeholder="أدخل المبلغ المسدد"
                    className="w-full bg-slate-900 border border-slate-800 px-3 py-2 text-xs rounded-xl text-white font-mono text-left focus:outline-none focus:ring-1 focus:ring-emerald-500"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-300">تاريخ السداد</label>
                    <input
                      type="date"
                      value={newPayDate}
                      onChange={(e) => setNewPayDate(e.target.value)}
                      className="w-full bg-slate-900 border border-slate-800 px-3 py-2 text-xs rounded-xl text-white font-mono"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-300">طريقة السداد</label>
                    <select
                      value={newPayMethod}
                      onChange={(e) => setNewPayMethod(e.target.value as any)}
                      className="w-full bg-slate-900 border border-slate-800 px-3 py-2 text-xs rounded-xl text-white"
                    >
                      <option value="cash">نقداً (كاش)</option>
                      <option value="bank_transfer">تحويل بنكي</option>
                      <option value="check">شيك ورقي</option>
                    </select>
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-300">ملاحظات أو رقم السند</label>
                  <input
                    type="text"
                    value={newPayNotes}
                    onChange={(e) => setNewPayNotes(e.target.value)}
                    placeholder="ملاحظات الإيصال أو التحويل..."
                    className="w-full bg-slate-900 border border-slate-800 px-3 py-2 text-xs rounded-xl text-white"
                  />
                </div>

                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setIsAddPaymentOpen(false)}
                    className="px-3 py-2 bg-slate-900 text-slate-400 text-xs rounded-xl"
                  >
                    إلغاء
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs rounded-xl"
                  >
                    حفظ الدفعة
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* CONFIRMATION DELETION MODAL */}
      <AnimatePresence>
        {deleteTargetId && (
          <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center z-[70] p-4">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-slate-950 border border-slate-800 rounded-2xl p-6 w-full max-w-sm text-center shadow-2xl space-y-4"
            >
              <div className="w-12 h-12 bg-red-500/10 text-red-400 rounded-full flex items-center justify-center mx-auto">
                <Trash2 className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-white">تأكيد حذف العميل</h3>
                <p className="text-xs text-slate-400 mt-1">هل أنت متأكد من حذف هذا العميل وسجل معاملاته نهائياً؟</p>
              </div>
              <div className="flex gap-2 justify-center pt-2">
                <button
                  type="button"
                  onClick={() => setDeleteTargetId(null)}
                  className="px-4 py-2 bg-slate-900 text-slate-300 text-xs font-bold rounded-xl"
                >
                  إلغاء
                </button>
                <button
                  type="button"
                  onClick={confirmDeleteCustomer}
                  className="px-4 py-2 bg-red-600 hover:bg-red-500 text-white text-xs font-bold rounded-xl"
                >
                  حذف نهائي
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

    </div>
  );
}
