/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

// Types & Contracts for Carton Factory ERP System
// Designed by Engineer Abdullah Al-Habbal

export type UserRole = 'admin' | 'sales' | 'production' | 'accountant';

export interface User {
  id: string;
  username: string;
  name: string;
  password?: string;
  role: UserRole;
  avatarUrl?: string;
  permissions: string[];
}

export interface PaymentInstallment {
  id: string;
  date: string;
  amount: number;
  paymentMethod: 'cash' | 'bank_transfer' | 'check';
  notes?: string;
}

export interface InvoiceItem {
  id: string;
  date: string;
  amount: number;
  notes?: string;
}

export interface Supplier {
  id: string;
  name: string;          // اسم المورد
  contactPerson: string; // الشخص المسؤول
  phone: string;         // الهاتف
  email: string;        // البريد الإلكتروني
  address: string;      // العنوان
  materialType: 'raw_paper' | 'ink' | 'glue' | 'cliche' | 'other'; // نوع المادة الموردة
  balance: number;       // الرصيد المالي الحالي (مدين/دائن)
  additionalNotes?: string;
  totalRequired?: number; // إجمالي القيمة المطلوبة للمورد
  paymentsList?: PaymentInstallment[]; // قائمة الدفعات المسددة للمورد
  invoicesList?: InvoiceItem[]; // قائمة الفواتير / أوامر الشغل المستحقة
}

export interface Customer {
  id: string;
  name: string;          // اسم العميل
  companyName?: string;  // اسم الشركة
  phone: string;         // الهاتف
  email: string;        // البريد
  address: string;      // العنوان
  creditLimit: number;   // حد الائتمان المسموح به
  balance: number;       // الحساب الحالي
  additionalNotes?: string;
  totalRequired?: number; // إجمالي القيمة المطلوبة من العميل
  paymentsList?: PaymentInstallment[]; // قائمة الدفعات المسددة من العميل
  invoicesList?: InvoiceItem[]; // قائمة الفواتير / أوامر الشغل المستحقة
  internalProfile?: any; // ملحوظات وحقول إضافية للعميل
}

// Carton box technical properties
export interface CartonSpec {
  length: number;       // الطول بالسم
  width: number;        // العرض بالسم
  height: number;       // الارتفاع بالسم
  boxType: 'slotted' | 'telescopic' | 'folder' | 'die_cut' | 'duplex'; // نوع الصندوق (عادي RSC، غطاء وتلو، قالب مجهز، كرتون مجوف)
  layerCount: 3 | 5 | 7 | 1; // عدد طبقات الكرتون
  paperGSM: number;      // غرام الورق للمتر المربع (وزن الورق المعتمد للإنتاج)
  fluteType: 'A' | 'B' | 'C' | 'E' | 'BC' | 'custom'; // نوع المضلع أو الفلوت
  surfaceColor: 'brown' | 'white' | 'kraft' | 'bleached'; // لون السطح الخارجي
}

// Printing details
export interface PrintingSpec {
  hasPrinting: boolean;   // هل الكرتون مطبوع؟
  colorCount: number;     // عدد الألوان
  colorNames: string[];   // أسماء الألوان المطلوبة (مثال: أحمر، أسود)
  hasCliche: boolean;     // هل يوجد أكليشيه للعميل؟
  clicheOwner: 'factory' | 'customer'; // ملكية الأكليشيه
  clicheCost: number;     // تكلفة الأكليشيه الجديد
  printingDetails?: string; 
}

export interface Order {
  id: string;
  orderNumber: string;    // رقم الطلبية
  customerId: string;     // معرف العميل
  customerName: string;   // اسم العميل للحفظ السريع
  orderDate: string;      // تاريخ الطلب
  deliveryDate: string;    // تاريخ التسليم المخطط له
  cartonSpec: CartonSpec; // مواصفات الكرتونة
  printingSpec: PrintingSpec; // مواصفات الطباعة
  quantity: number;       // الكمية المطلوبة بالقطع
  unitPrice: number;      // سعر القطعة الواحدة (جنيه / دولار)
  clicheCost: number;     // قيمة الأكليشيهات الخاصة بالمقاس
  transportCost: number;  // تكاليف النقل والشحن
  totalPrice: number;     // السعر الإجمالي الكلي للطلب
  depositAmount: number;  // العربون المدفوع
  remainingAmount: number;// المبلغ المتبقي المستحق
  status: 'pending' | 'design' | 'production' | 'printing' | 'completed' | 'delivered' | 'cancelled'; // حالة الطلب الحالية
  additionalNotes?: string;
}

export interface ClichePlate {
  id: string;
  code: string;           // كود الأكليشيه
  customerId: string;     // العميل المالك
  customerName: string;
  dimensions: string;     // الأبعاد والأحجام للأكليشيه
  colorNames: string[];   // ألوان الكليشية
  cabinetLocation: string;// مكان التخزين في خزانة الطباعة
  status: 'active' | 'archived' | 'need_maintenance'; // حالة التشغيل
  createdAt: string;      // تاريخ التصنيع / التسجيل
}

export interface ProductionLine {
  id: string;
  name: string;           // اسم ماكينة التشغيل / الخط
  type: 'corrugator' | 'printer_slotter' | 'folder_gluer' | 'die_cutter' | 'manual'; // نوع الماكينة
  status: 'idle' | 'running' | 'maintenance' | 'stopped'; // حالة الخط الحالية
  currentOrderID?: string; // الطلبية الجاري تشغيلها الآن
  currentOrderNumber?: string;
  capacityPerDay: number; // السعة التشغيلية القصوى لليوم
  operatorName: string;   // فني الماكينة والمسؤول عنها
}

export interface InventoryItem {
  id: string;
  code: string;           // كود المادة
  name: string;           // اسم الصنف ومواصفاته المعمارية
  category: 'raw_paper_roll' | 'glue' | 'ink' | 'cliche_raw' | 'packaging_tape' | 'finished_box'; // التصنيف
  quantity: number;       // الكمية المتوفرة حالياً بالمخزن
  unit: string;           // الوحدة (طن، كيلو، لتر، قطعة)
  minThreshold: number;   // حد الأمان (أقل كمية ينصح بالوصول إليها للتنبيه)
  supplierId?: string;    // المعرف الخارجي للمورد الأخير للصنف
  supplierName?: string;
  location: string;       // مكان التخزين (ثلاجة، مخزن أ، مخزن ب، إلخ)
  unitCost: number;       // تكلفة الوحدة الواحدة
  lastRestockDate: string;// تاريخ آخر توريد للصنف
}

export interface Expense {
  id: string;
  date: string;           // تاريخ المصورفات
  category: string;       // تصنيف المصاريف (مثال: كهرباء، عمالة، خامات، صيانة، إلخ)
  amount: number;         // المبلغ
  paidTo: string;         // الجهة المستفيدة / المدفوع له
  notes?: string;         // ملاحظات الفاتورة والسند
  paymentMethod: 'cash' | 'bank_transfer' | 'check' | 'credit'; // طريقة الدفع
  invoiceAttachment?: string; // رابط أو مسمى ملف الفاتورة المرفقة
}

export interface Revenue {
  id: string;
  date: string;           // تاريخ القبض
  orderId?: string;       // الطلب المترابط معه إن وُجد
  customerId: string;     // اسم أو رقم العميل
  customerName: string;
  amount: number;         // المبلغ المستلم
  paymentMethod: 'cash' | 'bank_transfer' | 'check';
  notes?: string;         // رقم السند أو الملاحظة
}

export interface ManufacturingProgress {
  id: string;
  orderId: string;        // كود الطلب
  orderNumber: string;
  customerName: string;
  timestamp: string;      // توقيت التسجيل والتتبع الحالي
  stage: 'raw_materials_cutting' | 'corrugation' | 'printing' | 'slotting_folders' | 'gluing_stitching' | 'quality_check' | 'ready_for_shipping'; // المرحلة الحالية لخط السير
  completedQty: number;   // الكمية التي اكتملت تماماً من الطلب
  wasteQty: number;       // نسبة الهدر أو المعيب بالقطع (لحساب كفاءة الفني)
  operatorName: string;   // اسم المشغل المسؤول عن الوردية
  status: 'ongoing' | 'paused' | 'done'; // حالة المرحلة الحالية للطلب
  notes?: string;         // أي مشاكل فنية بالتشغيل أو الكهرباء
}

export interface OperationalLog {
  id: string;
  date: string;           // تاريخ التقرير اليومي
  shift: 'first' | 'second' | 'night'; // الوردية (صباحي، مسائي، ليلي)
  totalRollsUsedWeight: number; // وزن بكر الكرتون المستعمل بالطن
  totalFinishedBoxes: number; // إجمالي الكرتون الصالح المنتج بالقطع
  totalWasteWeightKg: number; // إجمالي تالف الكرتون بالكجم (القصاصات والهوالك)
  activeMachinesCount: number; // عدد الماكينات النشطة بالفحص
  reportedIssues?: string; // البلاغات والشكاوى الفنية والميكانيكية
}

export type ERPBackupType = 'auto' | 'manual' | 'pre_clean_slate' | 'pre_restore';

export interface ERPBackup {
  id: string;
  filename: string;
  date: string;
  size: string;
  autoGenerated: boolean;
  type?: ERPBackupType;
  factoryId?: string;
  factoryName?: string;
}

// ----------------------
// New Enterprise Extensions
// ----------------------

export type LeadStatus = 'New' | 'Quoted' | 'Negotiation' | 'Won' | 'Lost' | 'Follow Up Later';

export interface Lead {
  id: string;                  // Lead ID
  sessionId: string;           // Session ID
  customerName?: string;       // Customer Name (optional)
  phone?: string;              // Phone Number (optional)
  companyName?: string;        // Company Name (optional)
  interestedProduct?: string;  // Interested Product (optional)
  lastQuotationPrice?: number; // Last Quotation Price (if available)
  status: LeadStatus;          // Lead Status
  lastActivityDate: string;    // Last Activity Date
  shortInternalNote?: string;  // Short Internal Note
  convertedCustomerId?: string;// Reference to permanent customer ID if converted
  createdAt: string;           // Created At
  updatedAt: string;           // Updated At
  internalProfile?: any;       // ملحوظات وحقول إضافية للعميل المحتمل
}

export interface EmployeeAdvance {
  id: string;
  date: string;
  amount: number;
  repaidAmount: number;
  status: 'outstanding' | 'partially_repaid' | 'repaid';
  notes?: string;
}

export interface EmployeePayout {
  id: string;
  date: string;
  period: string;
  basicSalary: number;
  workingDays: number;
  advancesDeducted: number;
  otherDeductions: number;
  netDue: number;
  amountPaid: number;
  remainingAmount: number;
  paymentMethod: 'cash' | 'bank_transfer' | 'check';
  notes?: string;
}

export interface Employee {
  id: string;
  name: string;
  role: string;               // وظيفة ونشاط العامل والمنصب
  monthlySalary: number;      // الراتب الأساسي الشهري
  workingDays: number;        // عدد أيام حضور العامل
  advances: number;           // السلفيات المقتطعة والخصومات
  otherDeductions?: number;   // الخصومات والمستقطعات الأخرى
  netSalary: number;          // الراتب الصافي تلقائي الحساب
  amountPaid?: number;        // المبلغ المصروف بالفعل لهذا الشهر
  status: 'paid' | 'pending' | 'partially_paid'; // حالة سداد الدفعة (تم صرفه / معلق / مصروف جزئياً)
  phone?: string;             // رقم الهاتف
  notes?: string;             // ملاحظات إضافية
  payoutDate?: string;        // تاريخ آخر صرف
  payoutMethod?: 'cash' | 'bank_transfer' | 'check'; // طريقة آخر صرف
  advancesList?: EmployeeAdvance[]; // سجل السلف بالتفصيل
  payoutsList?: EmployeePayout[];   // سجل دفعات صرف المرتب
}

export interface ZincPlate {
  id: string;
  code: string;               // كود الزانكة الخاص
  customerId: string;         // معرّف العميل المالك
  customerName: string;       // اسم العميل
  dimensions: string;         // أبعاد وحجم الزانكة سم
  colorNames: string[];       // قائمة الألوان للزنك
  cabinetLocation: string;    // موقع الرف والدُرج
  status: 'active' | 'archived' | 'need_remake'; // حالة الزانكة الجارية
  createdAt: string;          // تاريخ التصنيع
}

export interface PrintingPress {
  id: string;
  name: string;               // اسم آلة الطباعة / الماكينة
  type: 'flexo' | 'offset' | 'digital' | 'external'; // نوع المطبعة المتاحة
  status: 'idle' | 'running' | 'maintenance' | 'stopped'; // الحالة الفنية
  maxColors: number;          // أقصى عدد ألوان للماكينة
  operatorName: string;       // المشرف / الفني المسؤول
  plateType: 'cliche' | 'zinc' | 'both'; // الألواح المستخدمة
  notes?: string;
}

export interface PublicFactoryProfile {
  factoryName: string;
  publicAddress: string;
  phone: string;
  whatsapp: string;
  email: string;
  workingHours: string;
  facebookPage?: string;
  googleMapsLink?: string;
  logo?: string;
  [key: string]: any; // Extensible for future fields
}

export interface InternalFactoryProfile {
  futureAddress?: string;
  internalNotes?: string;
  expansionPlans?: string;
  privateContacts?: string;
  internalDocuments?: string;
  [key: string]: any; // Extensible for future fields
}

export interface FactoryTenantInfo {
  isInitialized: boolean;
  factoryId: string;
  factoryName: string;
  legalName?: string;
  address?: string;
  phone?: string;
  logo?: string;
  createdAt?: string;
}

export interface ERPSettings {
  factoryId?: string;
  isInitialized?: boolean;
  tonPriceManila: number;
  tonPriceDuplex: number;
  tonPrice3?: number;
  tonPrice5?: number;
  tonPrice7?: number;
  laborPercent: number;
  profitPercent: number;
  cellophanePrice?: number;
  addOns?: Record<string, number>;
  defaultDepositPercent: number;
  minNegotiationDepositPercent: number;
  minimumOrderQuantity: number;
  productionTime: string;
  freeShippingThreshold: number;
  deliveryPolicy: string;
  printingPolicy: string;
  designPolicy: string;
  publicProfile?: PublicFactoryProfile;
  internalProfile?: InternalFactoryProfile;
}




