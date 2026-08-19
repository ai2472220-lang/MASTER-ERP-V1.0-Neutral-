/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Customer, Supplier, Employee, Expense } from '../types';

export type SmartEntryEntityType = 'customer' | 'supplier' | 'employee' | 'expense' | 'unknown';

export type SmartEntryActionType = 
  | 'customer_payment' 
  | 'customer_sale_invoice'
  | 'customer_sale_with_payment'
  | 'create_customer'
  | 'supplier_payment' 
  | 'create_supplier'
  | 'purchase_partial_payment'
  | 'purchase_without_payment'
  | 'worker_advance' 
  | 'worker_salary' 
  | 'expense' 
  | 'unknown';

export interface MatchedEntityCandidate {
  id: string;
  name: string;
  type: SmartEntryEntityType;
  detail?: string;
}

export interface SmartEntryParsedResult {
  status: 'SUCCESS' | 'AMBIGUOUS_ENTITY' | 'NOT_FOUND' | 'NEEDS_CLARIFICATION' | 'UNSUPPORTED';
  entityType: SmartEntryEntityType;
  actionType: SmartEntryActionType;
  entityId?: string;
  entityName?: string;
  newEntityName?: string;
  newEntityPhone?: string;
  newEntityAddress?: string;
  newEntityCompany?: string;
  matchedCandidates?: MatchedEntityCandidate[];
  amount?: number;
  totalAmount?: number;
  paidAmount?: number;
  remainingAmount?: number;
  deductionAmount?: number;
  netAmount?: number;
  paymentMethod: 'cash' | 'bank_transfer' | 'check';
  date: string;
  notes: string;
  expenseCategory?: string;
  confidence: number;
  message?: string;
  missingFields?: string[];
  rawText: string;
}

/**
 * Normalizes Arabic text for flexible matching:
 * - Removes diacritics (Harakat)
 * - Normalizes Alef variants (أ, إ, آ => ا)
 * - Normalizes Teh Marbuta (ة => ه)
 * - Normalizes Alef Maksura (ى => ي)
 * - Trims and converts multiple spaces to single space
 */
export function normalizeArabicText(text: string): string {
  if (!text) return '';
  return text
    .replace(/[\u064B-\u0652]/g, '') // remove harakat
    .replace(/[أإآ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

/**
 * Converts Arabic digits (٠١٢٣٤٥٦٧٨٩) to standard ASCII digits (0123456789)
 */
export function convertArabicDigitsToEnglish(text: string): string {
  if (!text) return '';
  const arabicDigits = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];
  let result = text;
  for (let i = 0; i < 10; i++) {
    result = result.replace(new RegExp(arabicDigits[i], 'g'), i.toString());
  }
  // Strip thousands separators (commas and Arabic thousands separators) between digits
  result = result.replace(/(\d+)[,٬](\d+)/g, '$1$2').replace(/(\d+)[,٬](\d+)/g, '$1$2');
  return result;
}

/**
 * Extracts Egyptian phone numbers (e.g. 01000000000, 0114700000, etc.)
 */
export function extractPhoneNumber(text: string): string | undefined {
  const converted = convertArabicDigitsToEnglish(text);
  const match = converted.match(/(01[0125]\d{8}|\d{10,11})/);
  return match ? match[0] : undefined;
}

/**
 * Extracts salary and deduction amounts when salary + advance deduction is specified in text
 * e.g. "أحمد خد 8000 وخصمنا منه سلفة 2000" => salary: 8000, deduction: 2000
 */
export function extractSalaryAndDeduction(text: string): { amount?: number; deductionAmount?: number } {
  const converted = convertArabicDigitsToEnglish(text);
  const norm = normalizeArabicText(converted);

  // Find all numbers in the text (both digits and words like الفين / الف)
  const numberMatches: number[] = [];
  const tokens = norm.split(/\s+/);

  for (let i = 0; i < tokens.length; i++) {
    const token = tokens[i];
    if (/^\d+(?:\.\d+)?$/.test(token)) {
      let val = parseFloat(token);
      const nextToken = tokens[i + 1] || '';
      if (/^(الف|الاف|ألف|ألاف|ك|k)$/i.test(nextToken)) {
        val *= 1000;
        i++;
      }
      numberMatches.push(val);
    } else if (/^(الفين|ألفين|الفي)$/i.test(token)) {
      numberMatches.push(2000);
    } else if (/^(الف|ألف)$/i.test(token) && !/^\d+$/.test(tokens[i - 1] || '')) {
      numberMatches.push(1000);
    }
  }

  // Check for word numbers if digits not found
  if (numberMatches.length === 0) {
    const wordAmt = parseArabicAmount(text);
    if (wordAmt) numberMatches.push(wordAmt);
  }

  // Check if deduction context is present (e.g. "وخصمنا", "خصم", "سلفة")
  const hasDeduction = /خصم|خصمنا|مخصوم|سلفه|سلفة/.test(norm);

  if (hasDeduction && numberMatches.length >= 2) {
    return {
      amount: numberMatches[0],
      deductionAmount: numberMatches[1]
    };
  }

  return {
    amount: numberMatches[0] || undefined,
    deductionAmount: undefined
  };
}

/**
 * Extracts total, paid, and remaining amounts for Customer Sale transactions
 * e.g. "عموري اشترى كرتون ب 500 ألف" => total: 500000, paid: 0, remaining: 500000
 * e.g. "عموري اشترى كرتون ب 500 ألف ودفع 300 ألف" => total: 500000, paid: 300000, remaining: 200000
 * e.g. "عموري اشترى كرتون ب 500 ألف ودفعهم كامل" => total: 500000, paid: 500000, remaining: 0
 */
export function extractCustomerSaleAmounts(text: string): {
  isSale: boolean;
  totalAmount?: number;
  paidAmount?: number;
  remainingAmount?: number;
  paymentStatus?: 'UNPAID' | 'PARTIAL' | 'PAID';
} {
  const converted = convertArabicDigitsToEnglish(text);
  const norm = normalizeArabicText(converted);

  // Must NOT be a supplier purchase intent
  const isSupplierPurchaseKeyword = /اشترينا\s+(?:من|خامات|ورق)|شراء\s+خامات|مورد/.test(norm) && !/مننا|له/.test(norm);
  if (isSupplierPurchaseKeyword) {
    return { isSale: false };
  }

  // Check sale commercial verbs
  const isSaleKeyword = /اشترى|اشتري|اخد|أخذ|بعنا|بعناله|بيع|مبيعات|استلم|عملنا\s*له\s*فاتورة|عملناله\s*فاتورة|عليه\s*فاتورة|عليهم\s*فاتورة|فاتورة\s*بيع/.test(norm);
  if (!isSaleKeyword) {
    return { isSale: false };
  }

  // Tokenize and extract numbers with local context
  const tokens = norm.split(/\s+/);
  const numbersWithContext: { val: number; index: number; textBefore: string; textAfter: string }[] = [];

  for (let i = 0; i < tokens.length; i++) {
    const token = tokens[i];
    if (/^\d+(?:\.\d+)?$/.test(token)) {
      let val = parseFloat(token);
      const nextToken = tokens[i + 1] || '';
      if (/^(الف|الاف|ألف|ألاف|ك|k)$/i.test(nextToken)) {
        val *= 1000;
      } else if (/^(مليون|الملايين|مليونين)$/i.test(nextToken)) {
        val *= 1000000;
      }

      const textBefore = tokens.slice(Math.max(0, i - 4), i).join(' ');
      const textAfter = tokens.slice(i + 1, Math.min(tokens.length, i + 5)).join(' ');
      numbersWithContext.push({ val, index: i, textBefore, textAfter });
    }
  }

  if (numbersWithContext.length === 0) {
    const wordAmt = parseArabicAmount(text);
    if (wordAmt) {
      numbersWithContext.push({ val: wordAmt, index: 0, textBefore: norm, textAfter: '' });
    }
  }

  if (numbersWithContext.length === 0) {
    return { isSale: true };
  }

  let totalAmount: number | undefined;
  let paidAmount: number | undefined;
  let remainingAmount: number | undefined;

  const hasFullPaymentKeywords = /دفعهم\s*كامل|دفع\s*كامل|سدد\s*كامل|دفعهم\s*بالكامل|دفع\s*بالكامل|سدد\s*بالكامل|ودفعهم\s*كامل|كاش\s*كامل|دفع\s*المبلغ\s*كامل|دفعهم\s*كاش/.test(norm);
  const hasNoPaymentKeywords = /ما\s*دفعش|لم\s*يدفع|بدون\s*دفع|ما\s*دفع|ما\s*دفعتش|اجل|آجل|على\s*الحساب|لسه\s*ما\s*دفعش|مش\s*مدفوع/.test(norm);

  if (numbersWithContext.length >= 2) {
    const n1 = numbersWithContext[0];
    const n2 = numbersWithContext[1];

    const isN2Remaining = /ولسه\s*عليه|عليه|والباقي|الباقي|متبقي|باقي/.test(n2.textBefore) && !/ودفع|دفع|سدد/.test(n2.textBefore);

    if (isN2Remaining) {
      totalAmount = n1.val;
      remainingAmount = n2.val;
      paidAmount = Math.max(0, totalAmount - remainingAmount);
    } else {
      totalAmount = Math.max(n1.val, n2.val);
      paidAmount = Math.min(n1.val, n2.val);
      remainingAmount = Math.max(0, totalAmount - paidAmount);
    }
  } else if (numbersWithContext.length === 1) {
    totalAmount = numbersWithContext[0].val;
    if (hasFullPaymentKeywords) {
      paidAmount = totalAmount;
      remainingAmount = 0;
    } else if (hasNoPaymentKeywords) {
      paidAmount = 0;
      remainingAmount = totalAmount;
    } else {
      paidAmount = 0;
      remainingAmount = totalAmount;
    }
  }

  const paymentStatus: 'UNPAID' | 'PARTIAL' | 'PAID' = 
    (remainingAmount === 0 || (paidAmount !== undefined && paidAmount >= (totalAmount || 0))) ? 'PAID' : ((paidAmount || 0) > 0 ? 'PARTIAL' : 'UNPAID');

  return {
    isSale: true,
    totalAmount,
    paidAmount,
    remainingAmount,
    paymentStatus
  };
}

/**
 * Extracts total, paid, and remaining amounts for Supplier Purchase transactions
 * e.g. "اشترينا من منصور باك ب 300 ألف جنيه ودفعنا 200 ألف" => total: 300000, paid: 200000, remaining: 100000
 */
export function extractPurchaseAmounts(text: string): {
  isPurchase: boolean;
  totalAmount?: number;
  paidAmount?: number;
  remainingAmount?: number;
} {
  const converted = convertArabicDigitsToEnglish(text);
  const norm = normalizeArabicText(converted);

  // Must NOT be a customer sale intent
  const isCustomerSaleKeyword = /اشترى\s+مننا|بعنا|بعناله|فاتورة\s+بيع/.test(norm);
  if (isCustomerSaleKeyword) {
    return { isPurchase: false };
  }

  const isPurchaseKeyword = /اشترينا|شراء\s+خامات|خامات|مورد|عايزين\s+نشتري|توريد/.test(norm) || (norm.includes('اشترينا') && !norm.includes('مننا'));
  if (!isPurchaseKeyword) {
    return { isPurchase: false };
  }

  // Tokenize and extract numbers with local context
  const tokens = norm.split(/\s+/);
  const numbersWithContext: { val: number; index: number; textBefore: string; textAfter: string }[] = [];

  for (let i = 0; i < tokens.length; i++) {
    const token = tokens[i];
    if (/^\d+(?:\.\d+)?$/.test(token)) {
      let val = parseFloat(token);
      const nextToken = tokens[i + 1] || '';
      if (/^(الف|الاف|ألف|ألاف|ك|k)$/i.test(nextToken)) {
        val *= 1000;
      } else if (/^(مليون|الملايين)$/i.test(nextToken)) {
        val *= 1000000;
      }

      const textBefore = tokens.slice(Math.max(0, i - 4), i).join(' ');
      const textAfter = tokens.slice(i + 1, Math.min(tokens.length, i + 5)).join(' ');
      numbersWithContext.push({ val, index: i, textBefore, textAfter });
    }
  }

  if (numbersWithContext.length === 0) {
    const wordAmt = parseArabicAmount(text);
    if (wordAmt) {
      numbersWithContext.push({ val: wordAmt, index: 0, textBefore: norm, textAfter: '' });
    }
  }

  if (numbersWithContext.length === 0) {
    return { isPurchase: true };
  }

  let totalAmount: number | undefined;
  let paidAmount: number | undefined;
  let remainingAmount: number | undefined;

  const hasRemainingKeywords = /ولسه علينا|علينا|والباقي|الباقي|متبقي|باقي/.test(norm);
  const hasNoPaymentKeywords = /لسه ما دفعناش|ما دفعناش|لم ندفع|بدون دفع|اجل|على الحساب/.test(norm) && !/دفعنا|دفعت/.test(norm);

  if (numbersWithContext.length >= 2) {
    const n1 = numbersWithContext[0];
    const n2 = numbersWithContext[1];

    const isN2Remaining = /ولسه علينا|علينا|والباقي|الباقي|متبقي|باقي/.test(n2.textBefore) || /ولسه علينا|علينا|متبقي|باقي/.test(n2.textAfter);

    if (isN2Remaining) {
      totalAmount = n1.val;
      remainingAmount = n2.val;
      paidAmount = Math.max(0, totalAmount - remainingAmount);
    } else {
      totalAmount = Math.max(n1.val, n2.val);
      paidAmount = Math.min(n1.val, n2.val);
      remainingAmount = Math.max(0, totalAmount - paidAmount);
    }
  } else if (numbersWithContext.length === 1) {
    totalAmount = numbersWithContext[0].val;
    if (hasNoPaymentKeywords) {
      paidAmount = 0;
      remainingAmount = totalAmount;
    } else if (hasRemainingKeywords && /ولسه علينا|علينا/.test(numbersWithContext[0].textBefore)) {
      remainingAmount = totalAmount;
      paidAmount = 0;
    } else {
      paidAmount = 0;
      remainingAmount = totalAmount;
    }
  }

  return {
    isPurchase: true,
    totalAmount,
    paidAmount,
    remainingAmount
  };
}

/**
 * Parses names, phones, addresses for Customer / Supplier Creation
 */
export function parseCreationDetails(text: string, entityType: 'customer' | 'supplier'): {
  name?: string;
  phone?: string;
  address?: string;
  companyName?: string;
} {
  const cleanPhone = extractPhoneNumber(text);
  const converted = convertArabicDigitsToEnglish(text);

  let raw = converted;
  if (cleanPhone) {
    raw = raw.replace(cleanPhone, '');
  }

  raw = raw
    .replace(/ضيف|اعمل|انشاء|إنشاء|سجل|أضيف|عايز أضيف|عايز اضيف|جديد|جديدة/gi, '')
    .replace(/عميل|مورد/gi, '')
    .replace(/اسمه|اسم|رقم التليفون|تليفونه|تليفون|الهاتف|هاتف|موبايل|فون/gi, '')
    .replace(/عنوانه|عنوان|في|القاهرة|الإسكندرية|الجيزة/gi, (match) => {
      if (/عنوانه|عنوان/.test(match)) return '';
      return match;
    })
    .replace(/ورقم|رقم|تليفونه|تليفون/gi, '')
    .replace(/شركة|مؤسسة|مصنع/gi, (match) => match)
    .replace(/[\:\,\-]/g, ' ')
    .trim();

  let address: string | undefined = undefined;
  const addressMatch = text.match(/(?:عنوانه|عنوان)\s+([^\s\d\:\,]+(?:\s+[^\s\d\:\,]+){0,2})/i);
  if (addressMatch) {
    address = addressMatch[1].trim();
  }

  const nameTokens = raw.split(/\s+/).filter(t => t.length > 1 && !/^\d+$/.test(t) && !/ورقم|تليفون|هاتف|فون|عنوان/.test(t));
  let name = nameTokens.join(' ').trim();

  if (!name || name.length < 2) {
    return { phone: cleanPhone, address };
  }

  const isCompany = /شركة|مؤسسة|مصنع|مجموعة/.test(name);

  return {
    name,
    phone: cleanPhone,
    address: address || (text.includes('القاهرة') ? 'القاهرة' : undefined),
    companyName: isCompany ? name : undefined
  };
}

/**
 * Egyptian Arabic Number Parser:
 * Parses numbers represented as digits or Arabic words (e.g. "200 ألف", "٢٠ ألف", "3 آلاف", "عشرين ألف", "خمسين ألف", "12000").
 */
export function parseArabicAmount(text: string): number | undefined {
  if (!text) return undefined;

  let str = convertArabicDigitsToEnglish(text);
  str = normalizeArabicText(str);

  // Look for number phrases in text
  const tokens = str.split(/\s+/);

  for (let i = 0; i < tokens.length; i++) {
    const token = tokens[i];
    
    // Check if token is digits
    if (/^\d+(?:\.\d+)?$/.test(token)) {
      let num = parseFloat(token);
      
      // Look at next token for multiplier
      const nextToken = tokens[i + 1] ? tokens[i + 1] : '';
      if (/^(الف|الاف|ألف|ألاف|ك|k)$/i.test(nextToken)) {
        num *= 1000;
      } else if (/^(مليون|مليونين|ملايين)$/i.test(nextToken)) {
        num *= 1000000;
      }
      return num;
    }
  }

  // Fallback word-based numbers
  const numberWordsMap: Record<string, number> = {
    'الف': 1000,
    'الاف': 1000,
    'الفين': 2000,
    'تلات': 3000,
    'تلاتة': 3000,
    'تلاته': 3000,
    'ثلاثة': 3000,
    'اربعه': 4000,
    'اربعة': 4000,
    'خمسه': 5000,
    'خمسة': 5000,
    'سته': 6000,
    'ستة': 6000,
    'سبعه': 7000,
    'سبعة': 7000,
    'تمانيه': 8000,
    'ثمانية': 8000,
    'تسعه': 9000,
    'تسعة': 9000,
    'عشره': 10000,
    'عشرة': 10000,
    'عشرين': 20000,
    'تلاتين': 30000,
    'ثلاثين': 30000,
    'اربعين': 40000,
    'خمسين': 50000,
    'ستين': 60000,
    'سبعين': 70000,
    'تمانين': 80000,
    'ثمانين': 80000,
    'تسعين': 90000,
    'ميه': 100000,
    'مية': 100000,
    'مائة': 100000,
    'ميتين': 200000,
    'مليون': 1000000,
    'مليونين': 2000000,
  };

  // Search for compound phrase like "عشرين الف", "مية الف", "خمسين الف"
  for (let i = 0; i < tokens.length; i++) {
    const word = tokens[i];
    const nextWord = tokens[i + 1] || '';

    if (numberWordsMap[word]) {
      let baseVal = numberWordsMap[word];
      if (/^(الف|الاف|ألف|ألاف)$/.test(nextWord)) {
        if (baseVal < 1000) baseVal *= 1000;
      }
      return baseVal;
    }
  }

  return undefined;
}

/**
 * Determines payment method from Arabic text
 */
export function parsePaymentMethod(text: string): 'cash' | 'bank_transfer' | 'check' {
  const norm = normalizeArabicText(text);
  if (/تحويل|بنك|فودافون|انستا|محفظه|حساب/.test(norm)) {
    return 'bank_transfer';
  }
  if (/شيك|شيكات/.test(norm)) {
    return 'check';
  }
  // Default to cash if mentioned or unspecified
  return 'cash';
}

/**
 * Smart Entry Parser Engine
 */
export function parseSmartEntryText(
  rawText: string,
  customers: Customer[],
  suppliers: Supplier[],
  employees: Employee[],
  expenseCategories: string[] = []
): SmartEntryParsedResult {
  const cleanInput = rawText.trim();
  const normalizedInput = normalizeArabicText(cleanInput);
  const todayDate = new Date().toISOString().substring(0, 10);

  if (!cleanInput) {
    return {
      status: 'NEEDS_CLARIFICATION',
      entityType: 'unknown',
      actionType: 'unknown',
      paymentMethod: 'cash',
      date: todayDate,
      notes: '',
      confidence: 0,
      message: 'الرجاء إدخال نص العملية أو التحدث صوتياً.',
      rawText: rawText
    };
  }

  // 1. Identify Intent / Action Type
  let actionType: SmartEntryActionType = 'unknown';
  let entityType: SmartEntryEntityType = 'unknown';

  const saleExtraction = extractCustomerSaleAmounts(cleanInput);
  const purchaseExtraction = extractPurchaseAmounts(cleanInput);

  const isCreateCustomerIntent = /(?:ضيف|اعمل|انشاء|إنشاء|سجل|أضيف|عايز أضيف|عايز اضيف)\s*(?:عميل|عميل جديد)/.test(normalizedInput) || (normalizedInput.includes('عميل جديد') && !normalizedInput.includes('دفع'));
  const isCreateSupplierIntent = /(?:ضيف|اعمل|انشاء|إنشاء|سجل|أضيف|عايز أضيف|عايز اضيف)\s*(?:مورد|مورد جديد)/.test(normalizedInput) || (normalizedInput.includes('مورد جديد') && !normalizedInput.includes('دفع'));

  const isWorkerAdvanceIntent = (/سلفه|سلفيه|خد سلفه|اخد سلفه|اديله سلفة|اديله سلفه/.test(normalizedInput)) && !/خصم|خصمنا|مخصوم/.test(normalizedInput);
  const isWorkerSalaryIntent = (/راتب|مرتب|مرتبه|قبض|صرفنا|مسير|اجر|خد مرتبه/.test(normalizedInput) || (/خد/.test(normalizedInput) && !/عميل|مورد/.test(normalizedInput)) || /خصم|خصمنا|مخصوم/.test(normalizedInput)) && !isWorkerAdvanceIntent;
  
  const isSupplierIntent = !isCreateSupplierIntent && /مورد|دفعنا للمورد|المورد|سددنا للمورد/.test(normalizedInput);
  const isExpenseIntent = /مصروف|مصاريف|كهرباء|مايه|مياه|صيانه|بنزين|ايجار|صرفنا علي/.test(normalizedInput) && !isWorkerSalaryIntent && !isWorkerAdvanceIntent;
  const isCustomerIntent = !isCreateCustomerIntent && /دفع|دفعت|سدد|تحصيل|عربون|حساب|دفعه|عميل|عليه/.test(normalizedInput) && !saleExtraction.isSale && !isSupplierIntent && !isWorkerAdvanceIntent && !isWorkerSalaryIntent && !isExpenseIntent;

  if (isCreateCustomerIntent) {
    actionType = 'create_customer';
    entityType = 'customer';
  } else if (isCreateSupplierIntent) {
    actionType = 'create_supplier';
    entityType = 'supplier';
  } else if (saleExtraction.isSale) {
    entityType = 'customer';
    actionType = (saleExtraction.paidAmount ?? 0) > 0 ? 'customer_sale_with_payment' : 'customer_sale_invoice';
  } else if (purchaseExtraction.isPurchase) {
    entityType = 'supplier';
    actionType = (purchaseExtraction.paidAmount ?? 0) > 0 ? 'purchase_partial_payment' : 'purchase_without_payment';
  } else if (isWorkerAdvanceIntent) {
    actionType = 'worker_advance';
    entityType = 'employee';
  } else if (isWorkerSalaryIntent) {
    actionType = 'worker_salary';
    entityType = 'employee';
  } else if (isSupplierIntent) {
    actionType = 'supplier_payment';
    entityType = 'supplier';
  } else if (isExpenseIntent) {
    actionType = 'expense';
    entityType = 'expense';
  } else if (isCustomerIntent) {
    actionType = 'customer_payment';
    entityType = 'customer';
  } else {
    // General fallback checks
    if (/دفع|دفعت|سدد|تحصيل/.test(normalizedInput)) {
      actionType = 'customer_payment';
      entityType = 'customer';
    } else if (/مصروف|كهرباء|صيانه/.test(normalizedInput)) {
      actionType = 'expense';
      entityType = 'expense';
    }
  }

  // Handle CREATE_CUSTOMER
  if (actionType === 'create_customer') {
    const creation = parseCreationDetails(cleanInput, 'customer');
    if (!creation.name) {
      return {
        status: 'NEEDS_CLARIFICATION',
        entityType: 'customer',
        actionType: 'create_customer',
        paymentMethod: 'cash',
        date: todayDate,
        notes: cleanInput,
        confidence: 0.5,
        message: 'ما اسم العميل الجديد المراد إنشاؤه؟',
        missingFields: ['newEntityName'],
        rawText: rawText
      };
    }

    return {
      status: 'SUCCESS',
      entityType: 'customer',
      actionType: 'create_customer',
      newEntityName: creation.name,
      newEntityPhone: creation.phone || '',
      newEntityAddress: creation.address || 'القاهرة',
      newEntityCompany: creation.companyName || creation.name,
      paymentMethod: 'cash',
      date: todayDate,
      notes: cleanInput,
      confidence: 0.95,
      message: 'تم فهم طلب إنشاء العميل الجديد. يرجى المراجعة والتأكيد.',
      rawText: rawText
    };
  }

  // Handle CREATE_SUPPLIER
  if (actionType === 'create_supplier') {
    const creation = parseCreationDetails(cleanInput, 'supplier');
    if (!creation.name) {
      return {
        status: 'NEEDS_CLARIFICATION',
        entityType: 'supplier',
        actionType: 'create_supplier',
        paymentMethod: 'cash',
        date: todayDate,
        notes: cleanInput,
        confidence: 0.5,
        message: 'ما اسم المورد الجديد المراد إنشاؤه؟',
        missingFields: ['newEntityName'],
        rawText: rawText
      };
    }

    return {
      status: 'SUCCESS',
      entityType: 'supplier',
      actionType: 'create_supplier',
      newEntityName: creation.name,
      newEntityPhone: creation.phone || '',
      newEntityAddress: creation.address || 'القاهرة',
      paymentMethod: 'cash',
      date: todayDate,
      notes: cleanInput,
      confidence: 0.95,
      message: 'تم فهم طلب إنشاء المورد الجديد. يرجى المراجعة والتأكيد.',
      rawText: rawText
    };
  }

  // Parse Amount & Payment Method for standard transactions
  const { amount, deductionAmount } = extractSalaryAndDeduction(cleanInput);
  const paymentMethod = parsePaymentMethod(cleanInput);

  // Match Entity (Customers, Suppliers, Employees)
  let matchedCandidates: MatchedEntityCandidate[] = [];

  if (entityType === 'customer' || actionType === 'customer_payment') {
    matchedCandidates = customers
      .filter(c => {
        const cNorm = normalizeArabicText(c.name);
        const compNorm = normalizeArabicText(c.companyName || '');
        const textWithoutKeywords = normalizedInput.replace(/دفع|دفعت|سدد|تحصيل|200|20|كاش|جنيه|من|حسابه|الف|آلاف|0|1|2|3|4|5|6|7|8|9/g, '').trim();
        return normalizedInput.includes(cNorm) || 
               (textWithoutKeywords.length >= 2 && cNorm.includes(textWithoutKeywords)) ||
               (compNorm && normalizedInput.includes(compNorm));
      })
      .map(c => ({
        id: c.id,
        name: c.name,
        type: 'customer',
        detail: `الرصيد الحالى: ${c.balance.toLocaleString()} ج.م`
      }));

    if (matchedCandidates.length === 0) {
      const words = normalizedInput.split(/\s+/).filter(w => w.length >= 3 && !/دفع|دفعت|سدد|تحصيل|كاش|جنيه|من|حسابه|الف|ألف|آلاف|علي|عليه/.test(w));
      for (const word of words) {
        const matches = customers.filter(c => normalizeArabicText(c.name).includes(word));
        matches.forEach(c => {
          if (!matchedCandidates.some(m => m.id === c.id)) {
            matchedCandidates.push({
              id: c.id,
              name: c.name,
              type: 'customer',
              detail: `الرصيد الحالى: ${c.balance.toLocaleString()} ج.م`
            });
          }
        });
      }
    }
  } else if (entityType === 'supplier' || actionType === 'supplier_payment' || actionType === 'purchase_partial_payment' || actionType === 'purchase_without_payment') {
    matchedCandidates = suppliers
      .filter(s => {
        const sNorm = normalizeArabicText(s.name);
        const textWithoutKeywords = normalizedInput.replace(/مورد|اشترينا|شراء|فاتورة|فاتوره|خامات|بضاعة|بضاعه|دفعنا|سددنا|دفعت|علينا|ولسه|الباقي|300|200|100|الف|آلاف|ألف|كاش|جنيه|من|ب|بـ|على|الحساب/g, '').trim();
        return normalizedInput.includes(sNorm) || 
               sNorm.includes(textWithoutKeywords) ||
               (textWithoutKeywords.length >= 2 && sNorm.includes(textWithoutKeywords));
      })
      .map(s => ({
        id: s.id,
        name: s.name,
        type: 'supplier',
        detail: `الرصيد المديونية: ${s.balance.toLocaleString()} ج.م`
      }));

    if (matchedCandidates.length === 0) {
      const words = normalizedInput.split(/\s+/).filter(w => w.length >= 3 && !/مورد|اشترينا|شراء|فاتورة|فاتوره|خامات|دفعنا|سددنا|دفعت|علينا|ولسه|الباقي|كاش|جنيه|من|ب|بـ/.test(w));
      for (const word of words) {
        const matches = suppliers.filter(s => normalizeArabicText(s.name).includes(word));
        matches.forEach(s => {
          if (!matchedCandidates.some(m => m.id === s.id)) {
            matchedCandidates.push({
              id: s.id,
              name: s.name,
              type: 'supplier',
              detail: `الرصيد: ${s.balance.toLocaleString()} ج.م`
            });
          }
        });
      }
    }
  } else if (entityType === 'employee' || actionType === 'worker_advance' || actionType === 'worker_salary') {
    matchedCandidates = employees
      .filter(e => {
        const eNorm = normalizeArabicText(e.name);
        const textWithoutKeywords = normalizedInput.replace(/عامل|سلفه|خد|اصرف|صرفنا|راتب|مرتب|جنيه|كاش|خصمنا|منه/g, ' ').trim();
        return normalizedInput.includes(eNorm) || 
               eNorm.includes(textWithoutKeywords) ||
               (textWithoutKeywords.length >= 2 && eNorm.includes(textWithoutKeywords));
      })
      .map(e => ({
        id: e.id,
        name: e.name,
        type: 'employee',
        detail: `${e.role} - راتب: ${e.monthlySalary.toLocaleString()} ج.م`
      }));

    if (matchedCandidates.length === 0) {
      const words = normalizedInput
        .split(/\s+/)
        .map(w => w.replace(/^ل(?:ـ)?/, ''))
        .filter(w => w.length >= 3 && !/عامل|سلفه|خد|اخد|اصرف|صرفنا|راتب|مرتب|جنيه|كاش|خصمنا|منه/.test(w));
      for (const word of words) {
        const matches = employees.filter(e => normalizeArabicText(e.name).includes(word));
        matches.forEach(e => {
          if (!matchedCandidates.some(m => m.id === e.id)) {
            matchedCandidates.push({
              id: e.id,
              name: e.name,
              type: 'employee',
              detail: `${e.role}`
            });
          }
        });
      }
    }
  } else if (actionType === 'expense') {
    let matchedCategory = 'مصاريف إدارية وضيافة وتراخيص وعمومية';
    if (/كهرباء|مايه|مياه|غاز/.test(normalizedInput)) {
      matchedCategory = 'كهرباء ومياه وغاز صناعي';
    } else if (/صيانه|إصلاح|قطع غيار/.test(normalizedInput)) {
      matchedCategory = 'صيانة وإصلاحات فنية وآلات';
    } else if (/راتب|مرتب|رواتب/.test(normalizedInput)) {
      matchedCategory = 'رواتب وعمالة وتأمينات';
    } else if (/ايجار|مبنى/.test(normalizedInput)) {
      matchedCategory = 'إيجار مبانى ومصانع ومساحات تخزينية';
    } else if (/نقل|شحن|سيارة/.test(normalizedInput)) {
      matchedCategory = 'نقل ولوجستيات وشحن سيارات';
    }

    return {
      status: amount ? 'SUCCESS' : 'NEEDS_CLARIFICATION',
      entityType: 'expense',
      actionType: 'expense',
      amount: amount,
      paymentMethod,
      date: todayDate,
      notes: cleanInput,
      expenseCategory: matchedCategory,
      confidence: amount ? 0.95 : 0.6,
      message: amount ? 'تم فهم عملية المصروف بنجاح' : 'ما قيمة المبلغ المراد تسجيله كمصروف؟',
      rawText: rawText
    };
  }

  // Check Unknown Action
  if (actionType === 'unknown') {
    return {
      status: 'UNSUPPORTED',
      entityType: 'unknown',
      actionType: 'unknown',
      paymentMethod,
      date: todayDate,
      notes: cleanInput,
      confidence: 0,
      message: 'لم أتمكن من تحديد العملية بشكل واضح.',
      rawText: rawText
    };
  }

  // Check Matched Entities
  if (matchedCandidates.length === 0) {
    let partyTitle = 'طرف';
    if (entityType === 'customer') partyTitle = 'عميل';
    if (entityType === 'supplier') partyTitle = 'مورد';
    if (entityType === 'employee') partyTitle = 'عامل';

    return {
      status: 'NOT_FOUND',
      entityType,
      actionType,
      amount,
      paymentMethod,
      date: todayDate,
      notes: cleanInput,
      confidence: 0.4,
      message: `لم أجد ${partyTitle}اً بهذا الاسم في النظام.`,
      missingFields: ['entityId'],
      rawText: rawText
    };
  }

  if (matchedCandidates.length > 1) {
    let partyTitle = 'طرف';
    if (entityType === 'customer') partyTitle = 'عميل';
    if (entityType === 'supplier') partyTitle = 'مورد';
    if (entityType === 'employee') partyTitle = 'عامل';

    return {
      status: 'AMBIGUOUS_ENTITY',
      entityType,
      actionType,
      matchedCandidates,
      amount,
      deductionAmount,
      paymentMethod,
      date: todayDate,
      notes: cleanInput,
      confidence: 0.7,
      message: `وجدت أكثر من ${partyTitle} باسم مشابه، اختر ${partyTitle} المقصود:`,
      missingFields: ['entityId'],
      rawText: rawText
    };
  }

  // Exactly 1 match found
  const selectedCandidate = matchedCandidates[0];

  if (actionType === 'customer_sale_invoice' || actionType === 'customer_sale_with_payment') {
    if (!saleExtraction.totalAmount || saleExtraction.totalAmount <= 0) {
      return {
        status: 'NEEDS_CLARIFICATION',
        entityType: 'customer',
        actionType,
        entityId: selectedCandidate.id,
        entityName: selectedCandidate.name,
        paymentMethod,
        date: todayDate,
        notes: cleanInput,
        confidence: 0.8,
        message: 'الرجاء تحديد إجمالي قيمة فاتورة المبيعات للعميل.',
        missingFields: ['totalAmount'],
        rawText: rawText
      };
    }

    return {
      status: 'SUCCESS',
      entityType: 'customer',
      actionType,
      entityId: selectedCandidate.id,
      entityName: selectedCandidate.name,
      amount: saleExtraction.totalAmount,
      totalAmount: saleExtraction.totalAmount,
      paidAmount: saleExtraction.paidAmount ?? 0,
      remainingAmount: saleExtraction.remainingAmount ?? saleExtraction.totalAmount,
      paymentMethod,
      date: todayDate,
      notes: cleanInput,
      confidence: 0.95,
      message: (saleExtraction.paidAmount ?? 0) === 0
        ? 'تم فهم عملية فاتورة البيع الآجل للعميل بنجاح. يرجى المراجعة والتأكيد.'
        : 'تم فهم عملية البيع والتحصيل للعميل بنجاح. يرجى المراجعة والتأكيد.',
      rawText: rawText
    };
  }

  if (actionType === 'purchase_partial_payment' || actionType === 'purchase_without_payment') {
    if (!purchaseExtraction.totalAmount || purchaseExtraction.totalAmount <= 0) {
      return {
        status: 'NEEDS_CLARIFICATION',
        entityType: 'supplier',
        actionType,
        entityId: selectedCandidate.id,
        entityName: selectedCandidate.name,
        paymentMethod,
        date: todayDate,
        notes: cleanInput,
        confidence: 0.8,
        message: 'الرجاء تحديد إجمالي قيمة الشراء من المورد.',
        missingFields: ['totalAmount'],
        rawText: rawText
      };
    }

    return {
      status: 'SUCCESS',
      entityType: 'supplier',
      actionType,
      entityId: selectedCandidate.id,
      entityName: selectedCandidate.name,
      amount: purchaseExtraction.totalAmount,
      totalAmount: purchaseExtraction.totalAmount,
      paidAmount: purchaseExtraction.paidAmount ?? 0,
      remainingAmount: purchaseExtraction.remainingAmount ?? purchaseExtraction.totalAmount,
      paymentMethod,
      date: todayDate,
      notes: cleanInput,
      confidence: 0.95,
      message: 'تم فهم عملية الشراء من المورد بنجاح. يرجى المراجعة والتأكيد.',
      rawText: rawText
    };
  }

  if (!amount || amount <= 0) {
    return {
      status: 'NEEDS_CLARIFICATION',
      entityType,
      actionType,
      entityId: selectedCandidate.id,
      entityName: selectedCandidate.name,
      amount: undefined,
      paymentMethod,
      date: todayDate,
      notes: cleanInput,
      confidence: 0.8,
      message: 'العملية تحتاج بعض البيانات:\n- المبلغ\n- طريقة الدفع',
      missingFields: ['amount'],
      rawText: rawText
    };
  }

  const netAmt = deductionAmount ? Math.max(0, amount - deductionAmount) : amount;

  // Fully matched and ready
  return {
    status: 'SUCCESS',
    entityType,
    actionType,
    entityId: selectedCandidate.id,
    entityName: selectedCandidate.name,
    amount,
    deductionAmount,
    netAmount: netAmt,
    paymentMethod,
    date: todayDate,
    notes: cleanInput,
    confidence: 0.95,
    message: 'تم تحليل العملية بنجاح. يرجى مراجعة التفاصيل أدناه قبل التأكيد.',
    rawText: rawText
  };
}
