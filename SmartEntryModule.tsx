/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Sparkles, Mic, MicOff, Send, CheckCircle2, AlertCircle, 
  HelpCircle, RefreshCw, Edit3, ArrowRight, DollarSign, 
  User, Building2, Briefcase, FileText, Calendar, CreditCard,
  Layers, ChevronRight, ShieldAlert, Check
} from 'lucide-react';
import { Customer, Supplier, Employee, Expense } from '../types';
import { payrollService } from '../services/payrollService';
import { 
  parseSmartEntryText, 
  SmartEntryParsedResult, 
  MatchedEntityCandidate,
  SmartEntryActionType,
  SmartEntryEntityType 
} from '../services/smartEntryParser';
import { normalizeArabicVoiceNumbers } from '../services/voiceNumberNormalizer';
import { correctVoiceASRTranscript } from '../services/voiceAsrCorrection';

interface SmartEntryModuleProps {
  customers: Customer[];
  suppliers: Supplier[];
  employees: Employee[];
  expenses: Expense[];
  expenseCategories: string[];
  onSaveCustomers: (customers: Customer[]) => void;
  onSaveSuppliers: (suppliers: Supplier[]) => void;
  onSaveEmployees: (employees: Employee[]) => void;
  onSaveExpenses: (expenses: Expense[]) => void;
  userRole: string;
}

export type SmartEntryUIState = 
  | 'IDLE'
  | 'RECORDING'
  | 'TRANSCRIBING'
  | 'PROCESSING'
  | 'REVIEW'
  | 'AMBIGUOUS_ENTITY'
  | 'NOT_FOUND'
  | 'NEEDS_CLARIFICATION'
  | 'CONFIRMING'
  | 'SUCCESS'
  | 'ERROR'
  | 'UNSUPPORTED';

export default function SmartEntryModule({
  customers,
  suppliers,
  employees,
  expenses,
  expenseCategories,
  onSaveCustomers,
  onSaveSuppliers,
  onSaveEmployees,
  onSaveExpenses,
  userRole
}: SmartEntryModuleProps) {
  // Input Text State
  const [inputText, setInputText] = useState('');
  
  // UI State
  const [uiState, setUiState] = useState<SmartEntryUIState>('IDLE');
  const [errorMessage, setErrorMessage] = useState('');
  
  // Speech Recognition state & support check
  const [isSpeechSupported, setIsSpeechSupported] = useState(true);
  const [isRecording, setIsRecording] = useState(false);
  const recognitionRef = useRef<any>(null);

  // Parsed Action Result Working State
  const [parsedResult, setParsedResult] = useState<SmartEntryParsedResult | null>(null);

  // Editable Review Fields
  const [editEntityType, setEditEntityType] = useState<SmartEntryEntityType>('customer');
  const [editActionType, setEditActionType] = useState<SmartEntryActionType>('customer_payment');
  const [editEntityId, setEditEntityId] = useState<string>('');
  const [editAmount, setEditAmount] = useState<number>(0);
  const [editPaymentMethod, setEditPaymentMethod] = useState<'cash' | 'bank_transfer' | 'check'>('cash');
  const [editDate, setEditDate] = useState<string>(new Date().toISOString().substring(0, 10));
  const [editNotes, setEditNotes] = useState<string>('');
  const [editCategory, setEditCategory] = useState<string>('مصاريف إدارية وضيافة وتراخيص وعمومية');

  // Purchase Fields
  const [editTotalAmount, setEditTotalAmount] = useState<number>(0);
  const [editPaidAmount, setEditPaidAmount] = useState<number>(0);

  // Transcript ref for speech recognition
  const latestTranscriptRef = useRef<string>('');

  // Creation Fields
  const [editNewName, setEditNewName] = useState<string>('');
  const [editNewPhone, setEditNewPhone] = useState<string>('');
  const [editNewAddress, setEditNewAddress] = useState<string>('');
  const [editNewCompany, setEditNewCompany] = useState<string>('');

  // Double Click / Resubmission Guard
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [lastSubmittedToken, setLastSubmittedToken] = useState<string | null>(null);

  // Summary card after successful commit
  const [committedSummary, setCommittedSummary] = useState<any>(null);

  // Check Browser Speech API availability on mount
  useEffect(() => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setIsSpeechSupported(false);
    }
  }, []);

  // Initialize and toggle Web Speech API
  const toggleRecording = () => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setIsSpeechSupported(false);
      setErrorMessage('متصفحك لا يدعم خاصية التسجيل الصوتي المباشر. يمكنك استخدام خيار الكتابة.');
      return;
    }

    if (isRecording) {
      // Stop recording
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop();
        } catch (e) {
          console.error('Error stopping speech recognition:', e);
        }
      }
      setIsRecording(false);
    } else {
      // Start recording
      latestTranscriptRef.current = '';
      setErrorMessage('');
      try {
        const recognition = new SpeechRecognition();
        recognition.lang = 'ar-EG';
        recognition.continuous = true;
        recognition.interimResults = true;

        recognition.onstart = () => {
          setIsRecording(true);
          setUiState('RECORDING');
        };

        recognition.onresult = (event: any) => {
          let fullTranscript = '';

          for (let i = 0; i < event.results.length; i++) {
            const item = event.results[i];
            if (item && item[0] && item[0].transcript) {
              fullTranscript += item[0].transcript + ' ';
            }
          }

          const currentText = fullTranscript.trim();
          if (currentText) {
            setInputText(currentText);
            latestTranscriptRef.current = currentText;
            setUiState('TRANSCRIBING');
          }
        };

        recognition.onerror = (event: any) => {
          console.error('Speech recognition error:', event.error);
          setIsRecording(false);
          if (event.error === 'not-allowed') {
            setErrorMessage('عذراً، تم رفض صلاحية استخدام الميكروفون في المتصفح. يرجى السماح بالميكروفون من إعدادات المتصفح وإعادة المحاولة.');
            setUiState('ERROR');
          } else if (event.error === 'no-speech') {
            setErrorMessage('لم يتم التقاط أي صوت. يرجى التحدث بوضوح وإعادة المحاولة.');
            setUiState('NEEDS_CLARIFICATION');
          } else if (event.error === 'audio-capture') {
            setErrorMessage('لم يتم العثور على ميكروفون متصل بالجهاز.');
            setUiState('ERROR');
          } else {
            setErrorMessage('حدث خطأ أثناء الاستماع. يمكنك كتابة العملية يدويًا.');
            setUiState('ERROR');
          }
        };

        recognition.onend = () => {
          setIsRecording(false);
          const rawTranscript = latestTranscriptRef.current.trim() || inputText.trim();
          if (!rawTranscript) {
            setUiState('IDLE');
            return;
          }

          console.log('[RAW TRANSCRIPT]\n' + rawTranscript);

          // Step 1: Arabic Voice ASR Correction (Speech-to-Text artifacts)
          const asrCorrectedTranscript = correctVoiceASRTranscript(rawTranscript);
          console.log('[ASR CORRECTED TRANSCRIPT]\n' + asrCorrectedTranscript);

          // Step 2: Arabic Voice Number Normalizer (Dialect & compound numbers)
          const normalizedTranscript = normalizeArabicVoiceNumbers(asrCorrectedTranscript);
          console.log('[NORMALIZED TRANSCRIPT]\n' + normalizedTranscript);
          console.log('[VOICE PARSER INPUT]\n' + normalizedTranscript);

          setInputText(normalizedTranscript);
          latestTranscriptRef.current = normalizedTranscript;
          handleAnalyzeText(normalizedTranscript, true);
        };

        recognitionRef.current = recognition;
        recognition.start();
      } catch (err) {
        console.error('Speech recognition start failed:', err);
        setIsRecording(false);
        setIsSpeechSupported(false);
      }
    }
  };

  // Process and Analyze Input Text
  const handleAnalyzeText = (textToParse = inputText, isVoiceSource = false) => {
    if (!textToParse.trim()) {
      setErrorMessage('الرجاء كتابة أو قول العملية أولاً.');
      setUiState('NEEDS_CLARIFICATION');
      return;
    }

    setUiState('PROCESSING');

    // Run parsing logic
    const res = parseSmartEntryText(
      textToParse,
      customers,
      suppliers,
      employees,
      expenseCategories
    );

    const parsedAmount = res.amount ?? res.totalAmount ?? 0;

    if (isVoiceSource) {
      console.log('[VOICE PARSED AMOUNT]\n' + parsedAmount);
    }

    console.log('[SMART ENTRY DATA FLOW DEBUG] 1. Parser Output:', {
      amount: res.amount ?? res.totalAmount,
      status: res.status
    });

    setParsedResult(res);

    console.log('[SMART ENTRY DATA FLOW DEBUG] 2. ParsedData passed to Review State:', {
      amount: parsedAmount
    });

    // Sync editable states with parsed result
    setEditEntityType(res.entityType);
    setEditActionType(res.actionType);
    setEditEntityId(res.entityId || '');
    setEditAmount(parsedAmount);
    if (res.totalAmount !== undefined) {
      setEditTotalAmount(res.totalAmount);
    } else {
      setEditTotalAmount(parsedAmount);
    }
    if (res.paidAmount !== undefined) {
      setEditPaidAmount(res.paidAmount);
    } else {
      setEditPaidAmount(parsedAmount);
    }

    console.log('[SMART ENTRY DATA FLOW DEBUG] 3. Review State:', {
      amount: parsedAmount
    });

    setEditPaymentMethod(res.paymentMethod || 'cash');
    setEditDate(res.date || new Date().toISOString().substring(0, 10));
    setEditNotes(res.notes || textToParse);
    if (res.expenseCategory) {
      setEditCategory(res.expenseCategory);
    }
    if (res.newEntityName) setEditNewName(res.newEntityName);
    if (res.newEntityPhone) setEditNewPhone(res.newEntityPhone);
    if (res.newEntityAddress) setEditNewAddress(res.newEntityAddress);
    if (res.newEntityCompany) setEditNewCompany(res.newEntityCompany);

    if (res.status === 'SUCCESS') {
      setUiState('REVIEW');
    } else if (res.status === 'AMBIGUOUS_ENTITY') {
      setUiState('AMBIGUOUS_ENTITY');
    } else if (res.status === 'NOT_FOUND') {
      setUiState('NOT_FOUND');
    } else if (res.status === 'NEEDS_CLARIFICATION') {
      setUiState('NEEDS_CLARIFICATION');
    } else if (res.status === 'UNSUPPORTED') {
      setUiState('UNSUPPORTED');
    } else {
      setUiState('REVIEW');
    }
  };

  // Handle Disambiguation Candidate Selection
  const handleSelectCandidate = (candidate: MatchedEntityCandidate) => {
    if (!parsedResult) return;

    const candidateAmount = parsedResult.amount ?? parsedResult.totalAmount ?? editAmount;

    const updatedResult: SmartEntryParsedResult = {
      ...parsedResult,
      entityId: candidate.id,
      entityName: candidate.name,
      entityType: candidate.type,
      status: candidateAmount > 0 ? 'SUCCESS' : 'NEEDS_CLARIFICATION'
    };

    setParsedResult(updatedResult);
    setEditEntityId(candidate.id);
    setEditEntityType(candidate.type);

    if (candidateAmount > 0) {
      setUiState('REVIEW');
    } else {
      setUiState('NEEDS_CLARIFICATION');
    }
  };

  // Commit and Execute Transaction in Real ERP Logic
  const handleConfirmTransaction = () => {
    if (isSubmitting) return;

    const isCreation = editActionType === 'create_customer' || editActionType === 'create_supplier';
    const isPurchase = editActionType === 'purchase_partial_payment' || editActionType === 'purchase_without_payment';
    const isSale = editActionType === 'customer_sale_invoice' || editActionType === 'customer_sale_with_payment';

    // Validate requirements before commit
    if (!isCreation && !isPurchase && !isSale && editAmount <= 0) {
      alert('الرجاء إدخال مبلغ صحيح أكبر من الصفر.');
      return;
    }

    if ((isPurchase || isSale) && editTotalAmount <= 0 && editAmount <= 0) {
      alert('الرجاء إدخال إجمالي قيمة العملية أولاً.');
      return;
    }

    if (!isCreation && editEntityType !== 'expense' && !editEntityId) {
      alert('الرجاء اختيار الطرف المعني بالعملية أولاً.');
      return;
    }

    if (isCreation && !editNewName.trim()) {
      alert('الرجاء إدخال اسم الطرف الجديد المراد إنشاؤه.');
      return;
    }

    // Double-click protection token
    const submissionToken = `${editActionType}-${editEntityId || editNewName}-${editAmount}-${editTotalAmount}-${Date.now()}`;
    if (lastSubmittedToken === submissionToken) {
      return;
    }

    setIsSubmitting(true);
    setUiState('CONFIRMING');
    setLastSubmittedToken(submissionToken);

    try {
      let entityName = '';

      if (editActionType === 'create_customer') {
        entityName = editNewName.trim();
        const newCustomer: Customer = {
          id: 'cust-' + Date.now(),
          name: entityName,
          companyName: editNewCompany.trim() || entityName,
          phone: editNewPhone.trim() || '01000000000',
          email: '',
          address: editNewAddress.trim() || 'القاهرة',
          creditLimit: 50000,
          balance: 0,
          totalRequired: 0,
          paymentsList: [],
          invoicesList: []
        };
        onSaveCustomers([newCustomer, ...customers]);

      } else if (editActionType === 'create_supplier') {
        entityName = editNewName.trim();
        const newSupplier: Supplier = {
          id: 'supp-' + Date.now(),
          name: entityName,
          contactPerson: entityName,
          phone: editNewPhone.trim() || '01000000000',
          email: '',
          address: editNewAddress.trim() || 'القاهرة',
          materialType: 'raw_paper',
          balance: 0,
          totalRequired: 0,
          paymentsList: [],
          invoicesList: []
        };
        onSaveSuppliers([newSupplier, ...suppliers]);

      } else if (editActionType === 'customer_payment') {
        const targetCust = customers.find(c => c.id === editEntityId);
        if (!targetCust) throw new Error('العميل غير موجود برقم المعرف الحالي.');
        entityName = targetCust.name;

        const newPayment = {
          id: 'pay-' + Date.now(),
          date: editDate,
          amount: editAmount,
          paymentMethod: editPaymentMethod,
          notes: editNotes.trim() || 'تحصيل دفعة ذكية من العميل'
        };

        const updatedPayments = [...(targetCust.paymentsList || []), newPayment];
        const totalPaid = updatedPayments.reduce((sum, p) => sum + p.amount, 0);
        const totalReq = targetCust.totalRequired || 0;
        const computedBalance = totalReq - totalPaid;

        const updatedCustomers = customers.map(c => c.id === targetCust.id ? {
          ...c,
          balance: computedBalance,
          paymentsList: updatedPayments
        } : c);

        onSaveCustomers(updatedCustomers);

      } else if (editActionType === 'customer_sale_invoice' || editActionType === 'customer_sale_with_payment') {
        const targetCust = customers.find(c => c.id === editEntityId);
        if (!targetCust) throw new Error('العميل غير موجود برقم المعرف الحالي.');
        entityName = targetCust.name;

        const totalInvAmt = editTotalAmount > 0 ? editTotalAmount : editAmount;
        const paidAmt = editActionType === 'customer_sale_invoice' ? 0 : editPaidAmount;

        const newInvoice = {
          id: 'inv-' + Date.now(),
          date: editDate,
          amount: totalInvAmt,
          notes: editNotes.trim() || 'فاتورة مبيعات عميل (إدخال ذكي)'
        };

        const updatedInvoices = [...(targetCust.invoicesList || []), newInvoice];
        let updatedPayments = targetCust.paymentsList || [];

        if (paidAmt > 0) {
          const newPayment = {
            id: 'pay-' + Date.now(),
            date: editDate,
            amount: paidAmt,
            paymentMethod: editPaymentMethod,
            notes: editNotes.trim() || 'تحصيل دفعة من فاتورة مبيعات (إدخال ذكي)'
          };
          updatedPayments = [...updatedPayments, newPayment];
        }

        const totalInvoiced = updatedInvoices.reduce((sum, i) => sum + i.amount, 0);
        const totalPaid = updatedPayments.reduce((sum, p) => sum + p.amount, 0);
        const computedBalance = totalInvoiced - totalPaid;

        const updatedCustomers = customers.map(c => c.id === targetCust.id ? {
          ...c,
          totalRequired: totalInvoiced,
          balance: computedBalance,
          invoicesList: updatedInvoices,
          paymentsList: updatedPayments
        } : c);

        onSaveCustomers(updatedCustomers);

      } else if (editActionType === 'supplier_payment') {
        const targetSupp = suppliers.find(s => s.id === editEntityId);
        if (!targetSupp) throw new Error('المورد غير موجود برقم المعرف الحالي.');
        entityName = targetSupp.name;

        const newPayment = {
          id: 'pay-' + Date.now(),
          date: editDate,
          amount: editAmount,
          paymentMethod: editPaymentMethod,
          notes: editNotes.trim() || 'سداد دفعة ذكية للمورد'
        };

        const updatedPayments = [...(targetSupp.paymentsList || []), newPayment];
        const totalPaid = updatedPayments.reduce((sum, p) => sum + p.amount, 0);
        const totalReq = targetSupp.totalRequired || 0;
        const computedBalance = totalReq - totalPaid;

        const updatedSuppliers = suppliers.map(s => s.id === targetSupp.id ? {
          ...s,
          balance: computedBalance,
          paymentsList: updatedPayments
        } : s);

        onSaveSuppliers(updatedSuppliers);

      } else if (editActionType === 'purchase_partial_payment' || editActionType === 'purchase_without_payment') {
        const targetSupp = suppliers.find(s => s.id === editEntityId);
        if (!targetSupp) throw new Error('المورد غير موجود برقم المعرف الحالي.');
        entityName = targetSupp.name;

        const totalInvAmt = editTotalAmount > 0 ? editTotalAmount : editAmount;
        const paidAmt = editActionType === 'purchase_without_payment' ? 0 : editPaidAmount;

        const newInvoice = {
          id: 'inv-' + Date.now(),
          date: editDate,
          amount: totalInvAmt,
          notes: editNotes.trim() || 'فاتورة شراء خامات (إدخال ذكي)'
        };

        const updatedInvoices = [...(targetSupp.invoicesList || []), newInvoice];
        let updatedPayments = targetSupp.paymentsList || [];

        if (paidAmt > 0) {
          const newPayment = {
            id: 'pay-' + Date.now(),
            date: editDate,
            amount: paidAmt,
            paymentMethod: editPaymentMethod,
            notes: editNotes.trim() || 'دفعة مسددة من فاتورة شراء (إدخال ذكي)'
          };
          updatedPayments = [...updatedPayments, newPayment];
        }

        const totalInvoiced = updatedInvoices.reduce((sum, i) => sum + i.amount, 0);
        const totalPaid = updatedPayments.reduce((sum, p) => sum + p.amount, 0);
        const computedBalance = totalInvoiced - totalPaid;

        const updatedSuppliers = suppliers.map(s => s.id === targetSupp.id ? {
          ...s,
          totalRequired: totalInvoiced,
          balance: computedBalance,
          invoicesList: updatedInvoices,
          paymentsList: updatedPayments
        } : s);

        onSaveSuppliers(updatedSuppliers);

      } else if (editActionType === 'worker_advance') {
        const targetEmp = employees.find(e => e.id === editEntityId);
        if (!targetEmp) throw new Error('العامل غير موجود برقم المعرف الحالي.');
        entityName = targetEmp.name;

        const updatedEmp = payrollService.addAdvance(targetEmp, {
          amount: editAmount,
          date: editDate,
          notes: editNotes.trim() || 'سلفة مالية ذكية'
        });

        const updatedEmployees = employees.map(e => e.id === targetEmp.id ? updatedEmp : e);
        onSaveEmployees(updatedEmployees);

      } else if (editActionType === 'worker_salary') {
        const targetEmp = employees.find(e => e.id === editEntityId);
        if (!targetEmp) throw new Error('العامل غير موجود برقم المعرف الحالي.');
        entityName = targetEmp.name;

        const { updatedEmployee, expenseRecord } = payrollService.disburseSalary(targetEmp, {
          amountToPay: editAmount,
          paymentMethod: editPaymentMethod,
          date: editDate,
          notes: editNotes.trim() || 'صرف راتب ذكي'
        });

        const updatedEmployees = employees.map(e => e.id === targetEmp.id ? updatedEmployee : e);
        const updatedExpenses = [expenseRecord, ...expenses];

        onSaveEmployees(updatedEmployees);
        onSaveExpenses(updatedExpenses);

      } else if (editActionType === 'expense') {
        entityName = editCategory;

        const newExpense: Expense = {
          id: 'exp-' + Date.now(),
          date: editDate,
          category: editCategory,
          amount: editAmount,
          paidTo: editNotes.trim() || 'جهة المصروف',
          notes: editNotes.trim() || 'تسجيل مصروف ذكي',
          paymentMethod: editPaymentMethod
        };

        const updatedExpenses = [newExpense, ...expenses];
        onSaveExpenses(updatedExpenses);
      }

      const methodLabels: Record<string, string> = {
        cash: 'كاش (نقداً)',
        bank_transfer: 'تحويل بنكي / محفظة',
        check: 'شيك مصري'
      };

      const actionLabels: Record<string, string> = {
        create_customer: 'إنشاء عميل جديد',
        create_supplier: 'إنشاء مورد جديد',
        customer_payment: 'تحصيل دفعة عميل',
        customer_sale_invoice: 'فاتورة مبيعات عميل آجل',
        customer_sale_with_payment: 'مبيعات عميل مع تحصيل',
        supplier_payment: 'سداد دفعة مورد',
        purchase_partial_payment: 'شراء خامات مع دفع جزئي/كامل',
        purchase_without_payment: 'شراء خامات آجل',
        worker_advance: 'صرف سلفة لـ عامل',
        worker_salary: 'صرف راتب / أجر',
        expense: 'قيد مصروف عام'
      };

      const isInvoiceDoc = isPurchase || isSale;
      const actualPaidAmt = editActionType === 'purchase_without_payment' || editActionType === 'customer_sale_invoice' ? 0 : editPaidAmount;

      setCommittedSummary({
        entityName,
        actionLabel: actionLabels[editActionType] || editActionType,
        amount: isCreation ? 0 : (isInvoiceDoc ? editTotalAmount : editAmount),
        paidAmount: isInvoiceDoc ? actualPaidAmt : undefined,
        remainingAmount: isInvoiceDoc ? Math.max(0, editTotalAmount - actualPaidAmt) : undefined,
        paymentMethodLabel: isCreation ? 'غير مخصص' : (methodLabels[editPaymentMethod] || editPaymentMethod),
        date: editDate,
        notes: editNotes || (isCreation ? `إنشاء ${editActionType === 'create_customer' ? 'عميل' : 'مورد'} جديد` : '')
      });

      setUiState('SUCCESS');
    } catch (err: any) {
      console.error('Error executing ERP transaction:', err);
      setErrorMessage(err.message || 'حدث خطأ أثناء تنفيذ العملية في الـ ERP.');
      setUiState('ERROR');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Reset module to IDLE
  const handleReset = () => {
    setInputText('');
    setParsedResult(null);
    setErrorMessage('');
    setCommittedSummary(null);
    setUiState('IDLE');
  };

  return (
    <div className="space-y-6 max-w-5xl mx-auto text-right font-sans">
      
      {/* Header Banner */}
      <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-6 relative overflow-hidden backdrop-blur-md">
        <div className="absolute top-0 right-0 w-32 h-32 bg-amber-500/10 rounded-full blur-3xl pointer-events-none"></div>
        <div className="flex items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2.5 text-amber-500 font-bold mb-1">
              <Sparkles className="w-5 h-5 text-amber-400 animate-pulse" />
              <h1 className="text-xl md:text-2xl font-black text-white">الإدخال الذكي</h1>
            </div>
            <p className="text-sm text-slate-400">
              قل أو اكتب العملية التي تريد تسجيلها لتوجيهها آلياً للخدمات المالية المعتمده بالـ ERP
            </p>
          </div>
          <div className="hidden sm:flex items-center gap-2 bg-slate-800/80 border border-slate-700/50 px-3.5 py-1.5 rounded-xl text-xs text-amber-400 font-medium">
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
            <span>نظام مباشر فوق الـ Business Logic</span>
          </div>
        </div>
      </div>

      {/* Main Input & Voice Workspace */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4 shadow-xl">
        
        {/* Browser Speech API Warning banner if not supported */}
        {!isSpeechSupported && (
          <div className="bg-amber-500/10 border border-amber-500/30 rounded-xl p-3.5 flex items-center gap-3 text-amber-300 text-xs">
            <ShieldAlert className="w-4 h-4 text-amber-400 shrink-0" />
            <span>الإدخال الصوتي غير متاح في هذا المتصفح، يمكنك الكتابة بدلاً منه.</span>
          </div>
        )}

        {/* Input Text Area */}
        <div className="relative">
          <textarea
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            disabled={isRecording || uiState === 'PROCESSING' || uiState === 'CONFIRMING'}
            placeholder="مثال: الناقوري دفع 200 ألف جنيه كاش"
            rows={4}
            className="w-full bg-slate-950 border border-slate-800 rounded-xl p-4 text-base text-white placeholder-slate-500 focus:outline-none focus:border-amber-500/60 focus:ring-1 focus:ring-amber-500/60 transition-all resize-none font-medium leading-relaxed"
          />

          {/* Voice status overlay indicator */}
          <AnimatePresence>
            {isRecording && (
              <motion.div 
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 10 }}
                className="absolute bottom-4 left-4 bg-red-500/20 border border-red-500/40 px-3.5 py-1.5 rounded-lg flex items-center gap-2 text-xs font-bold text-red-400 backdrop-blur-md"
              >
                <span className="w-2.5 h-2.5 rounded-full bg-red-500 animate-ping"></span>
                <span>جاري استماع الصوت وتسجيله...</span>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Actions Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
          
          {/* Speech Record Button */}
          <button
            type="button"
            onClick={toggleRecording}
            disabled={!isSpeechSupported || uiState === 'PROCESSING' || uiState === 'CONFIRMING'}
            className={`px-5 py-3 rounded-xl text-xs font-bold transition flex items-center gap-2.5 cursor-pointer border ${
              isRecording
                ? 'bg-red-500/20 border-red-500 text-red-400 hover:bg-red-500/30'
                : 'bg-slate-800 border-slate-700 text-slate-200 hover:bg-slate-700 hover:text-white'
            } disabled:opacity-50`}
          >
            {isRecording ? (
              <>
                <MicOff className="w-4 h-4 text-red-400 animate-pulse" />
                <span>إيقاف التسجيل</span>
              </>
            ) : (
              <>
                <Mic className="w-4 h-4 text-amber-400" />
                <span>🎙 اضغط وتحدث</span>
              </>
            )}
          </button>

          {/* Action Trigger Buttons */}
          <div className="flex items-center gap-2.5">
            {inputText.trim() && (
              <button
                type="button"
                onClick={handleReset}
                disabled={uiState === 'PROCESSING' || uiState === 'CONFIRMING'}
                className="px-4 py-3 bg-slate-800/80 hover:bg-slate-800 text-slate-400 hover:text-slate-200 rounded-xl text-xs font-bold transition border border-slate-700/50"
              >
                مسح
              </button>
            )}

            <button
              type="button"
              onClick={() => handleAnalyzeText()}
              disabled={!inputText.trim() || uiState === 'PROCESSING' || uiState === 'CONFIRMING'}
              className="px-6 py-3 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 active:scale-[0.98] text-slate-950 font-extrabold rounded-xl text-xs transition shadow-lg shadow-amber-500/20 flex items-center gap-2 cursor-pointer disabled:opacity-50"
            >
              {uiState === 'PROCESSING' ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  <span>جاري تحليل النص...</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  <span>تحليل العملية</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Disambiguation: Multiple Entities Found */}
      <AnimatePresence>
        {uiState === 'AMBIGUOUS_ENTITY' && parsedResult?.matchedCandidates && (
          <motion.div 
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 15 }}
            className="bg-amber-500/10 border border-amber-500/40 rounded-2xl p-6 space-y-4"
          >
            <div className="flex items-center gap-2 text-amber-400 font-bold text-sm">
              <HelpCircle className="w-5 h-5 shrink-0" />
              <span>{parsedResult.message}</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
              {parsedResult.matchedCandidates.map((candidate) => (
                <button
                  key={candidate.id}
                  onClick={() => handleSelectCandidate(candidate)}
                  className="p-4 bg-slate-900 hover:bg-amber-500/20 border border-slate-800 hover:border-amber-500/60 rounded-xl text-right transition group cursor-pointer space-y-1"
                >
                  <div className="text-sm font-bold text-white group-hover:text-amber-300 flex items-center justify-between">
                    <span>{candidate.name}</span>
                    <ChevronRight className="w-4 h-4 text-amber-400 opacity-0 group-hover:opacity-100 transition-opacity" />
                  </div>
                  {candidate.detail && (
                    <div className="text-xs text-slate-400">{candidate.detail}</div>
                  )}
                </button>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Entity Not Found State */}
      <AnimatePresence>
        {uiState === 'NOT_FOUND' && (
          <motion.div 
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 15 }}
            className="bg-slate-900 border border-red-500/30 rounded-2xl p-6 space-y-4"
          >
            <div className="flex items-center gap-2 text-red-400 font-bold text-sm">
              <AlertCircle className="w-5 h-5 shrink-0" />
              <span>{parsedResult?.message || 'لم يتم العثور على الطرف المطلوب.'}</span>
            </div>
            
            <p className="text-xs text-slate-400">
              تأكد من اختيار نوع العملية والطرف المعني يدويًا أو كتابة اسمه بوضوح:
            </p>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-slate-950 p-4 rounded-xl border border-slate-800">
              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1">نوع الطرف:</label>
                <select
                  value={editEntityType}
                  onChange={(e) => {
                    const val = e.target.value as SmartEntryEntityType;
                    setEditEntityType(val);
                    if (val === 'customer') setEditActionType('customer_payment');
                    if (val === 'supplier') setEditActionType('supplier_payment');
                    if (val === 'employee') setEditActionType('worker_advance');
                  }}
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2.5 text-xs text-white"
                >
                  <option value="customer">عميل</option>
                  <option value="supplier">مورد</option>
                  <option value="employee">عامل / موظف</option>
                  <option value="expense">مصروف عام</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1">اختر الطرف المطلوب:</label>
                <select
                  value={editEntityId}
                  onChange={(e) => {
                    setEditEntityId(e.target.value);
                    if (e.target.value) setUiState('REVIEW');
                  }}
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2.5 text-xs text-white"
                >
                  <option value="">-- اختر من القائمة --</option>
                  {editEntityType === 'customer' && customers.map(c => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                  {editEntityType === 'supplier' && suppliers.map(s => (
                    <option key={s.id} value={s.id}>{s.name}</option>
                  ))}
                  {editEntityType === 'employee' && employees.map(e => (
                    <option key={e.id} value={e.id}>{e.name} ({e.role})</option>
                  ))}
                </select>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Needs Clarification State */}
      <AnimatePresence>
        {uiState === 'NEEDS_CLARIFICATION' && (
          <motion.div 
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 15 }}
            className="bg-amber-500/10 border border-amber-500/30 rounded-2xl p-6 space-y-4"
          >
            <div className="flex items-center gap-2 text-amber-400 font-bold text-sm">
              <HelpCircle className="w-5 h-5 shrink-0" />
              <span>{parsedResult?.message || errorMessage || 'بيانات العملية غير مكتملة.'}</span>
            </div>

            <div className="flex items-center gap-3 pt-2">
              <input 
                type="number"
                placeholder="أدخل المبلغ هنا (جنيه)"
                value={editAmount || ''}
                onChange={(e) => setEditAmount(Number(e.target.value))}
                className="bg-slate-950 border border-slate-800 rounded-xl p-3 text-sm text-white focus:outline-none focus:border-amber-500"
              />
              <button
                onClick={() => {
                  if (editAmount > 0) {
                    setUiState('REVIEW');
                  } else {
                    alert('الرجاء كتابة مبلغ صحيح أكبر من الصفر.');
                  }
                }}
                className="px-5 py-3 bg-amber-500 text-slate-950 font-bold rounded-xl text-xs hover:bg-amber-400 transition"
              >
                متابعة المراجعة
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Unsupported Operation State */}
      <AnimatePresence>
        {uiState === 'UNSUPPORTED' && (
          <motion.div 
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 15 }}
            className="bg-slate-900 border border-slate-800 rounded-2xl p-6 text-center space-y-3"
          >
            <ShieldAlert className="w-8 h-8 text-amber-500 mx-auto" />
            <h3 className="text-base font-bold text-white">العملية دي غير مدعومة حالياً.</h3>
            <p className="text-xs text-slate-400">
              يدعم الإدخال الذكي حالياً تحصيل دفعات العملاء، سداد دفعات الموردين، سلف ورواتب العمال، والمصروفات العامة.
            </p>
            <button
              onClick={handleReset}
              className="mt-2 px-4 py-2 bg-slate-800 text-slate-300 hover:text-white rounded-xl text-xs font-bold border border-slate-700"
            >
              إدخال نص آخر
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Review Card ("مراجعة العملية") */}
      <AnimatePresence>
        {(uiState === 'REVIEW' || uiState === 'CONFIRMING') && (
          <motion.div 
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.98 }}
            className="bg-slate-900 border border-amber-500/40 rounded-2xl p-6 space-y-6 shadow-2xl relative overflow-hidden"
          >
            {console.log('[SMART ENTRY DATA FLOW DEBUG] 4. Review Card:', { amount: editAmount })}
            <div className="absolute top-0 right-0 w-2 h-full bg-amber-500"></div>

            <div className="flex items-center justify-between border-b border-slate-800 pb-4">
              <div className="flex items-center gap-2 text-amber-400 font-extrabold text-lg">
                <Edit3 className="w-5 h-5 text-amber-500" />
                <span>مراجعة العملية</span>
              </div>
              <span className="text-xs bg-amber-500/10 border border-amber-500/30 text-amber-400 px-3 py-1 rounded-full font-bold">
                يمكنك التعديل اليدوي على أي عنصر قبل التأكيد
              </span>
            </div>

            {/* Editable Fields Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              
              {/* Section / Entity Type */}
              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-slate-400">القسم / نوع الطرف:</label>
                <select
                  value={editEntityType}
                  onChange={(e) => {
                    const val = e.target.value as SmartEntryEntityType;
                    setEditEntityType(val);
                    setEditEntityId('');
                    if (val === 'customer') setEditActionType('customer_payment');
                    if (val === 'supplier') setEditActionType('supplier_payment');
                    if (val === 'employee') setEditActionType('worker_advance');
                  }}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-xs font-bold text-white focus:outline-none focus:border-amber-500"
                >
                  <option value="customer">العملاء</option>
                  <option value="supplier">الموردين</option>
                  <option value="employee">المرتبات والعمال</option>
                  <option value="expense">المصروفات العامة</option>
                </select>
              </div>

              {/* Action Type */}
              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-slate-400">نوع العملية:</label>
                <select
                  value={editActionType}
                  onChange={(e) => setEditActionType(e.target.value as SmartEntryActionType)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-xs font-bold text-white focus:outline-none focus:border-amber-500"
                >
                  {editEntityType === 'customer' && (
                    <>
                      <option value="customer_payment">تحصيل دفعة من عميل (بدون فاتورة جديدة)</option>
                      <option value="customer_sale_with_payment">بيع بضاعة للعميل مع تحصيل جزئي/كامل</option>
                      <option value="customer_sale_invoice">بيع بضاعة للعميل آجل (بدون تحصيل)</option>
                      <option value="create_customer">إضافة عميل جديد</option>
                    </>
                  )}
                  {editEntityType === 'supplier' && (
                    <>
                      <option value="supplier_payment">سداد دفعة لمورد (بدون شراء جديد)</option>
                      <option value="purchase_partial_payment">شراء خامات مع دفع جزئي/كامل</option>
                      <option value="purchase_without_payment">شراء خامات آجل (بدون دفع)</option>
                      <option value="create_supplier">إضافة مورد جديد</option>
                    </>
                  )}
                  {editEntityType === 'employee' && (
                    <>
                      <option value="worker_advance">إضافة سلفة لعامل</option>
                      <option value="worker_salary">صرف راتب عامل</option>
                    </>
                  )}
                  {editEntityType === 'expense' && (
                    <option value="expense">تسجيل مصروف</option>
                  )}
                </select>
              </div>

              {/* Target Entity Selection if transaction */}
              {editEntityType !== 'expense' && editActionType !== 'create_customer' && editActionType !== 'create_supplier' && (
                <div className="space-y-1.5 md:col-span-2">
                  <label className="block text-xs font-bold text-slate-400">اسم الطرف المعني:</label>
                  <select
                    value={editEntityId}
                    onChange={(e) => setEditEntityId(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-xs font-bold text-white focus:outline-none focus:border-amber-500"
                  >
                    <option value="">-- اختر الطرف --</option>
                    {editEntityType === 'customer' && customers.map(c => (
                      <option key={c.id} value={c.id}>{c.name} ({c.companyName || 'عميل فردي'})</option>
                    ))}
                    {editEntityType === 'supplier' && suppliers.map(s => (
                      <option key={s.id} value={s.id}>{s.name} ({s.contactPerson})</option>
                    ))}
                    {editEntityType === 'employee' && employees.map(e => (
                      <option key={e.id} value={e.id}>{e.name} [{e.role}]</option>
                    ))}
                  </select>
                </div>
              )}

              {/* Creation Fields for Customer/Supplier Creation */}
              {(editActionType === 'create_customer' || editActionType === 'create_supplier') && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:col-span-2 bg-slate-950 p-4 rounded-xl border border-slate-800">
                  <div className="space-y-1.5">
                    <label className="block text-xs font-bold text-amber-400">اسم {editActionType === 'create_customer' ? 'العميل' : 'المورد'} الجديد:</label>
                    <input
                      type="text"
                      value={editNewName}
                      onChange={(e) => setEditNewName(e.target.value)}
                      placeholder="اسم الطرف"
                      className="w-full bg-slate-900 border border-slate-700 rounded-xl p-2.5 text-xs text-white"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="block text-xs font-bold text-slate-300">رقم الهاتف:</label>
                    <input
                      type="text"
                      value={editNewPhone}
                      onChange={(e) => setEditNewPhone(e.target.value)}
                      placeholder="01000000000"
                      className="w-full bg-slate-900 border border-slate-700 rounded-xl p-2.5 text-xs text-white"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="block text-xs font-bold text-slate-300">العنوان / المدينة:</label>
                    <input
                      type="text"
                      value={editNewAddress}
                      onChange={(e) => setEditNewAddress(e.target.value)}
                      placeholder="القاهرة / السادس من أكتوبر"
                      className="w-full bg-slate-900 border border-slate-700 rounded-xl p-2.5 text-xs text-white"
                    />
                  </div>
                  {editActionType === 'create_customer' && (
                    <div className="space-y-1.5">
                      <label className="block text-xs font-bold text-slate-300">اسم الشركة / المؤسسة:</label>
                      <input
                        type="text"
                        value={editNewCompany}
                        onChange={(e) => setEditNewCompany(e.target.value)}
                        placeholder="مثال: شركة أو مصنع"
                        className="w-full bg-slate-900 border border-slate-700 rounded-xl p-2.5 text-xs text-white"
                      />
                    </div>
                  )}
                </div>
              )}

              {/* Expense Category if Expense */}
              {editEntityType === 'expense' && (
                <div className="space-y-1.5 md:col-span-2">
                  <label className="block text-xs font-bold text-slate-400">بند المصروف:</label>
                  <select
                    value={editCategory}
                    onChange={(e) => setEditCategory(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-xs font-bold text-white focus:outline-none focus:border-amber-500"
                  >
                    <option value="مصاريف إدارية وضيافة وتراخيص وعمومية">مصاريف إدارية وضيافة وتراخيص وعمومية</option>
                    <option value="كهرباء ومياه وغاز صناعي">كهرباء ومياه وغاز صناعي</option>
                    <option value="صيانة وإصلاحات فنية وآلات">صيانة وإصلاحات فنية وآلات</option>
                    <option value="رواتب وعمالة وتأمينات">رواتب وعمالة وتأمينات</option>
                    <option value="إيجار مبانى ومصانع ومساحات تخزينية">إيجار مبانى ومصانع ومساحات تخزينية</option>
                    <option value="نقل ولوجستيات وشحن سيارات">نقل ولوجستيات وشحن سيارات</option>
                    {expenseCategories.map(cat => (
                      <option key={cat} value={cat}>{cat}</option>
                    ))}
                  </select>
                </div>
              )}

              {/* Amount Fields: Purchase / Sale vs Single Amount */}
              {editActionType === 'purchase_partial_payment' || editActionType === 'purchase_without_payment' || editActionType === 'customer_sale_with_payment' || editActionType === 'customer_sale_invoice' ? (
                <>
                  <div className="space-y-1.5">
                    <label className="block text-xs font-bold text-amber-400">
                      {editActionType.startsWith('customer_sale') ? 'إجمالي قيمة فاتورة المبيعات:' : 'إجمالي قيمة الشراء (الفاتورة):'}
                    </label>
                    <div className="relative">
                      <input
                        type="number"
                        min="0"
                        value={editTotalAmount}
                        onChange={(e) => {
                          const val = Number(e.target.value);
                          setEditTotalAmount(val);
                          setEditAmount(val);
                        }}
                        className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-sm font-extrabold text-amber-400 focus:outline-none focus:border-amber-500 pl-12"
                      />
                      <span className="absolute left-3 top-3.5 text-xs text-slate-500 font-bold">ج.م</span>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label className="block text-xs font-bold text-emerald-400">
                      {editActionType.startsWith('customer_sale') ? 'المبلغ المحصل (الدفعة):' : 'المبلغ المدفوع (المسدد):'}
                    </label>
                    <div className="relative">
                      <input
                        type="number"
                        min="0"
                        max={editTotalAmount}
                        value={(editActionType === 'purchase_without_payment' || editActionType === 'customer_sale_invoice') ? 0 : editPaidAmount}
                        disabled={editActionType === 'purchase_without_payment' || editActionType === 'customer_sale_invoice'}
                        onChange={(e) => setEditPaidAmount(Number(e.target.value))}
                        className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-sm font-extrabold text-emerald-400 focus:outline-none focus:border-emerald-500 pl-12 disabled:opacity-50"
                      />
                      <span className="absolute left-3 top-3.5 text-xs text-slate-500 font-bold">ج.م</span>
                    </div>
                  </div>

                  <div className="space-y-1.5 md:col-span-2 bg-slate-950/80 p-3.5 rounded-xl border border-slate-800 flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-300">
                      {editActionType.startsWith('customer_sale') ? 'المبلغ المتبقي مديونية على العميل (تلقائي):' : 'المبلغ المتبقي دين للمورد (تلقائي):'}
                    </span>
                    <span className="text-sm font-black text-rose-400">
                      {Math.max(0, editTotalAmount - ((editActionType === 'purchase_without_payment' || editActionType === 'customer_sale_invoice') ? 0 : editPaidAmount)).toLocaleString()} ج.م
                    </span>
                  </div>
                </>
              ) : (
                <div className="space-y-1.5">
                  <label className="block text-xs font-bold text-slate-400">المبلغ (جنيه مصري):</label>
                  <div className="relative">
                    <input
                      type="number"
                      min="1"
                      value={editAmount}
                      onChange={(e) => setEditAmount(Number(e.target.value))}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-sm font-extrabold text-amber-400 focus:outline-none focus:border-amber-500 pl-12"
                    />
                    <span className="absolute left-3 top-3.5 text-xs text-slate-500 font-bold">ج.م</span>
                  </div>
                </div>
              )}

              {/* Payment Method */}
              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-slate-400">طريقة الدفع:</label>
                <select
                  value={editPaymentMethod}
                  onChange={(e) => setEditPaymentMethod(e.target.value as any)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-xs font-bold text-white focus:outline-none focus:border-amber-500"
                >
                  <option value="cash">كاش (نقداً بالخزينة)</option>
                  <option value="bank_transfer">تحويل بنكي / محفظة</option>
                  <option value="check">شيك مصرفي</option>
                </select>
              </div>

              {/* Date */}
              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-slate-400">تاريخ القيد:</label>
                <input
                  type="date"
                  value={editDate}
                  onChange={(e) => setEditDate(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-xs font-bold text-white focus:outline-none focus:border-amber-500"
                />
              </div>

              {/* Notes */}
              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-slate-400">ملاحظات وقيد البيان:</label>
                <input
                  type="text"
                  value={editNotes}
                  onChange={(e) => setEditNotes(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-xs font-medium text-white focus:outline-none focus:border-amber-500"
                />
              </div>

            </div>

            {/* Confirm Actions */}
            <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-800">
              <button
                type="button"
                onClick={handleReset}
                disabled={isSubmitting}
                className="px-5 py-3 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl text-xs font-bold transition border border-slate-700"
              >
                إلغاء
              </button>

              <button
                type="button"
                onClick={handleConfirmTransaction}
                disabled={
                  isSubmitting ||
                  ((editActionType === 'purchase_partial_payment' || editActionType === 'purchase_without_payment' || editActionType === 'customer_sale_invoice' || editActionType === 'customer_sale_with_payment') ? editTotalAmount <= 0 : (editActionType !== 'create_customer' && editActionType !== 'create_supplier' && editAmount <= 0))
                }
                className="px-8 py-3.5 bg-emerald-500 hover:bg-emerald-600 active:scale-[0.98] text-slate-950 font-black rounded-xl text-xs transition shadow-lg shadow-emerald-500/20 flex items-center gap-2 cursor-pointer disabled:opacity-50"
              >
                {isSubmitting ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    <span>جاري حفظ العملية في الـ ERP...</span>
                  </>
                ) : (
                  <>
                    <Check className="w-4 h-4 stroke-[3]" />
                    <span>تأكيد التسجيل النهائي</span>
                  </>
                )}
              </button>
            </div>

          </motion.div>
        )}
      </AnimatePresence>

      {/* Success Result View */}
      <AnimatePresence>
        {uiState === 'SUCCESS' && committedSummary && (
          <motion.div 
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            className="bg-slate-900 border border-emerald-500/40 rounded-2xl p-8 space-y-6 text-center relative overflow-hidden shadow-2xl"
          >
            <div className="w-16 h-16 bg-emerald-500/20 border border-emerald-500/50 rounded-full flex items-center justify-center mx-auto text-emerald-400">
              <CheckCircle2 className="w-10 h-10" />
            </div>

            <div>
              <h2 className="text-xl font-black text-white">تم تسجيل العملية بنجاح</h2>
              <p className="text-xs text-slate-400 mt-1">تم تعديل أرصدة وقواعد الـ ERP تلقائيًا</p>
            </div>

            {/* Structured Summary Badge */}
            <div className="bg-slate-950 p-5 rounded-2xl border border-slate-800 max-w-lg mx-auto text-right space-y-3">
              <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                <span className="text-xs text-slate-400 font-bold">نوع العملية:</span>
                <span className="text-xs font-bold text-amber-400">{committedSummary.actionLabel}</span>
              </div>
              <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                <span className="text-xs text-slate-400 font-bold">الطرف / البيان:</span>
                <span className="text-xs font-bold text-white">{committedSummary.entityName}</span>
              </div>
              {committedSummary.paidAmount !== undefined ? (
                <>
                  <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                    <span className="text-xs text-slate-400 font-bold">إجمالي فاتورة الشراء:</span>
                    <span className="text-sm font-black text-amber-400">{committedSummary.amount?.toLocaleString()} جنيه مصري</span>
                  </div>
                  <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                    <span className="text-xs text-slate-400 font-bold">المبلغ المسدد حالياً:</span>
                    <span className="text-sm font-black text-emerald-400">{committedSummary.paidAmount?.toLocaleString()} جنيه مصري</span>
                  </div>
                  <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                    <span className="text-xs text-slate-400 font-bold">المبلغ المتبقي آجل للمورد:</span>
                    <span className="text-sm font-black text-rose-400">{committedSummary.remainingAmount?.toLocaleString()} جنيه مصري</span>
                  </div>
                </>
              ) : (
                <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                  <span className="text-xs text-slate-400 font-bold">المبلغ:</span>
                  <span className="text-sm font-black text-emerald-400">{committedSummary.amount?.toLocaleString()} جنيه مصري</span>
                </div>
              )}
              <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                <span className="text-xs text-slate-400 font-bold">طريقة الدفع:</span>
                <span className="text-xs font-bold text-slate-200">{committedSummary.paymentMethodLabel}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-xs text-slate-400 font-bold">تاريخ التسجيل:</span>
                <span className="text-xs font-bold text-slate-300">{committedSummary.date}</span>
              </div>
            </div>

            <div>
              <button
                onClick={handleReset}
                className="px-6 py-3 bg-amber-500 hover:bg-amber-400 text-slate-950 font-black rounded-xl text-xs transition shadow-lg shadow-amber-500/20"
              >
                إدخال عملية جديدة
              </button>
            </div>

          </motion.div>
        )}
      </AnimatePresence>

      {/* Error State */}
      <AnimatePresence>
        {uiState === 'ERROR' && (
          <motion.div 
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            className="bg-slate-900 border border-red-500/40 rounded-2xl p-6 text-center space-y-4"
          >
            <AlertCircle className="w-10 h-10 text-red-500 mx-auto" />
            <h2 className="text-lg font-bold text-white">لم يتم تسجيل العملية.</h2>
            <p className="text-xs text-red-400">{errorMessage}</p>
            <button
              onClick={() => setUiState('REVIEW')}
              className="px-5 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-xl text-xs font-bold border border-slate-700"
            >
              العودة إلى المراجعة
            </button>
          </motion.div>
        )}
      </AnimatePresence>

    </div>
  );
}
