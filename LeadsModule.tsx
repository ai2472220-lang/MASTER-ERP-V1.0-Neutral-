import React, { useState } from 'react';
import { 
  Target, Users, Sparkles, MessageSquare, Plus, Edit, Trash2, 
  CheckCircle2, XCircle, Phone, Building, Layers, Calendar, 
  DollarSign, ExternalLink, Search, Filter, HelpCircle, ArrowRight,
  UserCheck, FileText, Check, X, ShieldAlert
} from 'lucide-react';
import type { Lead, Customer } from '../types';

interface LeadsModuleProps {
  leads: Lead[];
  customers: Customer[];
  onSaveLeads: (newLeads: Lead[]) => void;
  onSaveCustomers: (newCustomers: Customer[]) => void;
  userRole: string;
  onNavigate: (module: string) => void;
}

export default function LeadsModule({
  leads = [],
  customers = [],
  onSaveLeads,
  onSaveCustomers,
  userRole,
  onNavigate
}: LeadsModuleProps) {
  // Search and Filter State
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  
  // Modals / Dialogs State
  const [isAddEditModalOpen, setIsAddEditModalOpen] = useState(false);
  const [selectedLead, setSelectedLead] = useState<Lead | null>(null);
  
  const [isConvertModalOpen, setIsConvertModalOpen] = useState(false);
  const [leadToConvert, setLeadToConvert] = useState<Lead | null>(null);
  const [convertedCustomerName, setConvertedCustomerName] = useState('');
  const [convertedCustomerPhone, setConvertedCustomerPhone] = useState('');
  const [convertedCustomerCompany, setConvertedCustomerCompany] = useState('');
  const [convertedCustomerAddress, setConvertedCustomerAddress] = useState('');

  // Form Fields State
  const [customerName, setCustomerName] = useState('');
  const [phone, setPhone] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [interestedProduct, setInterestedProduct] = useState('');
  const [lastQuotationPrice, setLastQuotationPrice] = useState<string>('');
  const [leadStatus, setLeadStatus] = useState<Lead['status']>('New');
  const [shortInternalNote, setShortInternalNote] = useState('');

  // Open modal for Add Manual Lead
  const handleOpenAddModal = () => {
    setSelectedLead(null);
    setCustomerName('');
    setPhone('');
    setCompanyName('');
    setInterestedProduct('');
    setLastQuotationPrice('');
    setLeadStatus('New');
    setShortInternalNote('');
    setIsAddEditModalOpen(true);
  };

  // Open modal for Editing Lead
  const handleOpenEditModal = (lead: Lead) => {
    setSelectedLead(lead);
    setCustomerName(lead.customerName || '');
    setPhone(lead.phone || '');
    setCompanyName(lead.companyName || '');
    setInterestedProduct(lead.interestedProduct || '');
    setLastQuotationPrice(lead.lastQuotationPrice !== undefined ? String(lead.lastQuotationPrice) : '');
    setLeadStatus(lead.status);
    setShortInternalNote(lead.shortInternalNote || '');
    setIsAddEditModalOpen(true);
  };

  // Save Add/Edit Lead
  const handleSaveLead = (e: React.FormEvent) => {
    e.preventDefault();
    const nowIso = new Date().toISOString();
    
    const priceVal = lastQuotationPrice.trim() !== '' ? parseFloat(lastQuotationPrice) : undefined;

    if (selectedLead) {
      // Edit
      const updated = leads.map(l => {
        if (l.id === selectedLead.id) {
          return {
            ...l,
            customerName: customerName.trim() || undefined,
            phone: phone.trim() || undefined,
            companyName: companyName.trim() || undefined,
            interestedProduct: interestedProduct.trim(),
            lastQuotationPrice: priceVal,
            status: leadStatus,
            shortInternalNote: shortInternalNote.trim(),
            updatedAt: nowIso
          };
        }
        return l;
      });
      onSaveLeads(updated);
    } else {
      // Add manual
      const newLead: Lead = {
        id: `lead-${Date.now()}`,
        sessionId: `sess-manual-${Date.now().toString(36)}`,
        customerName: customerName.trim() || "عميل يدوي جديد",
        phone: phone.trim() || undefined,
        companyName: companyName.trim() || undefined,
        interestedProduct: interestedProduct.trim(),
        lastQuotationPrice: priceVal,
        status: leadStatus,
        lastActivityDate: nowIso,
        shortInternalNote: shortInternalNote.trim(),
        createdAt: nowIso,
        updatedAt: nowIso
      };
      onSaveLeads([newLead, ...leads]);
    }
    setIsAddEditModalOpen(false);
  };

  // Delete Lead
  const handleDeleteLead = (id: string) => {
    if (confirm('هل أنت متأكد من حذف هذا العميل المحتمل بالكامل؟')) {
      const filtered = leads.filter(l => l.id !== id);
      onSaveLeads(filtered);
    }
  };

  // Open Convert Modal
  const handleOpenConvertModal = (lead: Lead) => {
    setLeadToConvert(lead);
    setConvertedCustomerName(lead.customerName || '');
    setConvertedCustomerPhone(lead.phone || '');
    setConvertedCustomerCompany(lead.companyName || '');
    setConvertedCustomerAddress('');
    setIsConvertModalOpen(true);
  };

  // Execute Converted Customer
  const handleConvertLead = (e: React.FormEvent) => {
    e.preventDefault();
    if (!leadToConvert) return;

    // 1. Create a permanent record in ERP Customers Database
    const newCustomerId = `cust-${Date.now()}`;
    const newCustomer: Customer = {
      id: newCustomerId,
      name: convertedCustomerName.trim() || "عميل مستورد",
      phone: convertedCustomerPhone.trim(),
      companyName: convertedCustomerCompany.trim(),
      email: "",
      address: convertedCustomerAddress.trim() || "غير محدد",
      creditLimit: 10000,
      balance: 0,
      additionalNotes: `تم تحويله تلقائياً من نظام إدارة العملاء المحتملين (CRM Lead ID: ${leadToConvert.id}). منتج الاهتمام: ${leadToConvert.interestedProduct}`,
      internalProfile: leadToConvert.internalProfile // ترقية ملف العميل الذكي من سجل العميل المحتمل
    };

    const updatedCustomers = [...customers, newCustomer];
    onSaveCustomers(updatedCustomers);

    // 2. Lock the Lead: change status to Won and record the reference Customer ID
    const updatedLeads = leads.map(l => {
      if (l.id === leadToConvert.id) {
        return {
          ...l,
          status: 'Won' as const,
          convertedCustomerId: newCustomerId,
          shortInternalNote: `${l.shortInternalNote || ''} (تم تحويله لعميل دائم برقم: ${newCustomerId})`.trim(),
          updatedAt: new Date().toISOString()
        };
      }
      return l;
    });
    onSaveLeads(updatedLeads);

    setIsConvertModalOpen(false);
    alert(`تم تحويل العميل بنجاح وإضافته لقاعدة بيانات العملاء باسم: ${newCustomer.name}`);
  };

  // Lead Status Styling Helpers
  const getStatusBadge = (status: Lead['status']) => {
    switch (status) {
      case 'New':
        return <span className="bg-blue-500/15 text-blue-400 border border-blue-500/30 px-3 py-1 rounded-full text-xs font-bold">جديد</span>;
      case 'Quoted':
        return <span className="bg-purple-500/15 text-purple-400 border border-purple-500/30 px-3 py-1 rounded-full text-xs font-bold">تم تقديم تسعير</span>;
      case 'Negotiation':
        return <span className="bg-amber-500/15 text-amber-400 border border-amber-500/30 px-3 py-1 rounded-full text-xs font-bold">تفاوض مستمر</span>;
      case 'Won':
        return <span className="bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 px-3 py-1 rounded-full text-xs font-bold">ربحت الصفقة ✓</span>;
      case 'Lost':
        return <span className="bg-rose-500/15 text-rose-400 border border-rose-500/30 px-3 py-1 rounded-full text-xs font-bold">خسرت الصفقة ✕</span>;
      case 'Follow Up Later':
        return <span className="bg-indigo-500/15 text-indigo-400 border border-indigo-500/30 px-3 py-1 rounded-full text-xs font-bold">متابعة لاحقاً</span>;
      default:
        return <span className="bg-slate-500/15 text-slate-400 border border-slate-500/30 px-3 py-1 rounded-full text-xs font-bold">{status}</span>;
    }
  };

  // Metrics computation
  const totalCount = leads.length;
  const wonLeads = leads.filter(l => l.status === 'Won');
  const wonCount = wonLeads.length;
  const activeNegotiations = leads.filter(l => l.status === 'Negotiation').length;
  const quotedLeads = leads.filter(l => l.status === 'Quoted').length;
  
  // Total potential value (all non-lost with prices)
  const potentialValue = leads
    .filter(l => l.status !== 'Lost' && l.lastQuotationPrice)
    .reduce((sum, l) => sum + (l.lastQuotationPrice || 0), 0);

  // Won value
  const wonValue = wonLeads
    .reduce((sum, l) => sum + (l.lastQuotationPrice || 0), 0);

  // Filter and Search Leads
  const filteredLeads = leads
    .filter(l => {
      const q = searchQuery.toLowerCase();
      const matchesSearch = 
        (l.customerName && l.customerName.toLowerCase().includes(q)) ||
        (l.phone && l.phone.toLowerCase().includes(q)) ||
        (l.interestedProduct && l.interestedProduct.toLowerCase().includes(q)) ||
        (l.companyName && l.companyName.toLowerCase().includes(q)) ||
        (l.shortInternalNote && l.shortInternalNote.toLowerCase().includes(q));
        
      if (statusFilter === 'ALL') return matchesSearch;
      return matchesSearch && l.status === statusFilter;
    })
    .sort((a, b) => new Date(b.lastActivityDate || b.updatedAt).getTime() - new Date(a.lastActivityDate || a.updatedAt).getTime());

  return (
    <div className="space-y-6 text-right" dir="rtl">
      {/* Title block */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-slate-800/40 border border-slate-700/30 p-6 rounded-2xl">
        <div className="flex items-center gap-4">
          <div className="bg-amber-500 text-slate-950 p-3 rounded-2xl shadow-lg shadow-amber-500/10">
            <Target className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-white">إدارة العملاء المحتملين وتتبع الفرص (CRM Leads)</h2>
            <p className="text-xs text-slate-400 mt-1">
              تأهيل وتتبع الصفقات والفرص التجارية وتوطين العلاقات مع العملاء المحتملين.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={handleOpenAddModal}
            className="bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold py-2.5 px-4 rounded-xl text-xs transition flex items-center gap-2 shadow-lg shadow-amber-500/15"
          >
            <Plus className="w-4 h-4" />
            <span>إضافة عميل محتمل يدوي</span>
          </button>
        </div>
      </div>

      {/* Metrics Section */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        {/* Metric 1 */}
        <div className="bg-slate-800/40 border border-slate-700/30 p-5 rounded-2xl flex items-center justify-between">
          <div>
            <span className="text-xs text-slate-400 block font-medium">إجمالي العملاء المحتملين</span>
            <span className="text-2xl font-bold text-white mt-1 block">{totalCount} عميل</span>
            <span className="text-[10px] text-blue-400 mt-1 block">توليد تلقائي فوري</span>
          </div>
          <div className="p-3 bg-blue-500/10 rounded-xl text-blue-400">
            <Users className="w-5 h-5" />
          </div>
        </div>

        {/* Metric 2 */}
        <div className="bg-slate-800/40 border border-slate-700/30 p-5 rounded-2xl flex items-center justify-between">
          <div>
            <span className="text-xs text-slate-400 block font-medium">صفقات قيد التفاوض والتسعير</span>
            <span className="text-2xl font-bold text-amber-400 mt-1 block">{activeNegotiations + quotedLeads} صفقة</span>
            <span className="text-[10px] text-slate-400 mt-1 block">بمجموع {quotedLeads} عروض أسعار</span>
          </div>
          <div className="p-3 bg-amber-500/10 rounded-xl text-amber-400">
            <Sparkles className="w-5 h-5" />
          </div>
        </div>

        {/* Metric 3 */}
        <div className="bg-slate-800/40 border border-slate-700/30 p-5 rounded-2xl flex items-center justify-between">
          <div>
            <span className="text-xs text-slate-400 block font-medium">قيمة الصفقات الرابحة (Won)</span>
            <span className="text-2xl font-bold text-emerald-400 mt-1 block">{wonValue.toLocaleString('ar-EG')} ج.م</span>
            <span className="text-[10px] text-emerald-500 block mt-1">من أصل {wonCount} عملاء دائمين</span>
          </div>
          <div className="p-3 bg-emerald-500/10 rounded-xl text-emerald-400">
            <DollarSign className="w-5 h-5" />
          </div>
        </div>

        {/* Metric 4 */}
        <div className="bg-slate-800/40 border border-slate-700/30 p-5 rounded-2xl flex items-center justify-between">
          <div>
            <span className="text-xs text-slate-400 block font-medium">معدل التحويل والمبيعات الرابحة</span>
            <span className="text-2xl font-bold text-indigo-400 mt-1 block">
              {totalCount > 0 ? `${Math.round((wonCount / totalCount) * 100)}%` : '0%'}
            </span>
            <span className="text-[10px] text-slate-400 mt-1 block">من إجمالي قنوات المبيعات</span>
          </div>
          <div className="p-3 bg-indigo-500/10 rounded-xl text-indigo-400">
            <Target className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Filter tabs and search bar */}
      <div className="bg-slate-800/30 border border-slate-700/20 p-4 rounded-2xl flex flex-col md:flex-row md:items-center justify-between gap-4">
        {/* Tabs */}
        <div className="flex flex-wrap gap-1">
          {[
            { id: 'ALL', label: 'الكل' },
            { id: 'New', label: 'جديد' },
            { id: 'Quoted', label: 'تم تسعير' },
            { id: 'Negotiation', label: 'تفاوض' },
            { id: 'Won', label: 'صفقات ناجحة ✓' },
            { id: 'Lost', label: 'صفقات خاسرة ✕' },
            { id: 'Follow Up Later', label: 'متابعة لاحقاً' },
          ].map(tab => (
            <button
              key={tab.id}
              onClick={() => setStatusFilter(tab.id)}
              className={`py-1.5 px-3 rounded-xl text-xs font-bold transition flex items-center gap-1.5 ${
                statusFilter === tab.id 
                  ? 'bg-amber-500 text-slate-950 shadow-md shadow-amber-500/10' 
                  : 'text-slate-400 hover:text-white hover:bg-slate-700/40'
              }`}
            >
              <span>{tab.label}</span>
              {statusFilter === tab.id && <span className="bg-slate-950/20 px-1.5 py-0.5 rounded-md text-[10px]">{filteredLeads.length}</span>}
            </button>
          ))}
        </div>

        {/* Search */}
        <div className="relative max-w-sm w-full">
          <input
            type="text"
            placeholder="بحث في الفرص، الاسم، الهاتف، المنتج..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-slate-900 border border-slate-700 rounded-xl py-2 px-4 pr-10 text-xs text-white focus:outline-none focus:border-amber-500 text-right"
          />
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
        </div>
      </div>

      {/* Table grid of Leads */}
      {filteredLeads.length === 0 ? (
        <div className="bg-slate-800/10 border border-slate-700/20 rounded-2xl p-12 text-center">
          <Target className="w-12 h-12 text-slate-600 mx-auto mb-4" />
          <h3 className="text-base font-bold text-slate-300">لا يوجد عملاء محتملون في هذه الفئة</h3>
          <p className="text-xs text-slate-400 mt-2 max-w-md mx-auto">
            تتم إضافة العملاء المحتملين هنا تلقائياً بمجرد إبداء العميل نية شراء قوية أو تفاوض أو طلب تسعير داخل المساعد الذكي.
          </p>
        </div>
      ) : (
        <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-xl">
          <div className="overflow-x-auto">
            <table className="w-full text-right border-collapse">
              <thead>
                <tr className="bg-slate-800/50 border-b border-slate-800 text-slate-400 text-[11px] font-bold">
                  <th className="p-4">العميل المحتمل</th>
                  <th className="p-4">الاتصال</th>
                  <th className="p-4">المنتج المهتم به</th>
                  <th className="p-4">آخر سعر تسعير</th>
                  <th className="p-4">الحالة</th>
                  <th className="p-4">تاريخ النشاط</th>
                  <th className="p-4 text-left">التحكم والإجراءات</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/40 text-xs text-slate-300">
                {filteredLeads.map(lead => {
                  return (
                    <tr key={lead.id} className="hover:bg-slate-800/20 transition-all">
                      <td className="p-4">
                        <div className="flex flex-col">
                          <span className="font-bold text-white text-xs">{lead.customerName || "عميل محتمل مجهول"}</span>
                          {lead.companyName && (
                            <span className="text-[10px] text-slate-400 mt-1 flex items-center gap-1">
                              <Building className="w-3 h-3 text-slate-500" />
                              {lead.companyName}
                            </span>
                          )}
                        </div>
                      </td>
                      
                      <td className="p-4 font-mono text-slate-400">
                        {lead.phone ? (
                          <div className="flex items-center gap-1.5">
                            <Phone className="w-3.5 h-3.5 text-slate-500" />
                            <span>{lead.phone}</span>
                          </div>
                        ) : (
                          <span className="text-slate-600">غير متوفر</span>
                        )}
                      </td>
                      
                      <td className="p-4">
                        {lead.interestedProduct ? (
                          <span className="bg-slate-800 text-slate-300 px-2 py-1 rounded-md border border-slate-700/50 font-medium">
                            {lead.interestedProduct}
                          </span>
                        ) : (
                          <span className="text-slate-600">المنتج العام</span>
                        )}
                      </td>
                      
                      <td className="p-4 font-bold text-white">
                        {lead.lastQuotationPrice !== undefined ? (
                          <span className="text-amber-400 font-mono">
                            {lead.lastQuotationPrice.toLocaleString('ar-EG')} ج.م
                          </span>
                        ) : (
                          <span className="text-slate-600 font-normal">لم يسعر بعد</span>
                        )}
                      </td>
                      
                      <td className="p-4">
                        <div className="flex items-center gap-2">
                          {getStatusBadge(lead.status)}
                          {lead.convertedCustomerId && (
                            <span className="bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 text-[10px] px-2 py-0.5 rounded flex items-center gap-1 font-bold">
                              <UserCheck className="w-3 h-3" />
                              عميل دائم
                            </span>
                          )}
                        </div>
                      </td>
                      
                      <td className="p-4 text-slate-400 font-mono text-[10px]">
                        {new Date(lead.lastActivityDate || lead.updatedAt).toLocaleString('ar-EG', {
                          month: 'short',
                          day: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit'
                        })}
                      </td>

                      <td className="p-4 text-left">
                        <div className="flex items-center justify-end gap-1.5">
                          {/* Convert to ERP Customer Call-to-Action */}
                          {lead.status === 'Won' && !lead.convertedCustomerId ? (
                            <button
                              onClick={() => handleOpenConvertModal(lead)}
                              className="bg-emerald-500 hover:bg-emerald-600 text-slate-950 px-2.5 py-1.5 rounded-lg text-[10px] font-extrabold transition flex items-center gap-1"
                              title="تسجيل العميل رسمياً كعميل دائم في الـ ERP"
                            >
                              <UserCheck className="w-3.5 h-3.5" />
                              <span>تحويل لعميل دائم</span>
                            </button>
                          ) : lead.convertedCustomerId ? (
                            <span className="text-emerald-500 text-[10px] bg-slate-800/40 px-2.5 py-1.5 rounded-lg border border-slate-700 border-dashed inline-flex items-center gap-1">
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              <span>تم التصدير للعملاء</span>
                            </span>
                          ) : null}

                          {/* Edit Details */}
                          <button
                            onClick={() => handleOpenEditModal(lead)}
                            className="bg-slate-800 hover:bg-slate-700 text-amber-400 p-2 rounded-lg transition"
                            title="تعديل بيانات العميل"
                          >
                            <Edit className="w-3.5 h-3.5" />
                          </button>

                          {/* Delete */}
                          <button
                            onClick={() => handleDeleteLead(lead.id)}
                            className="bg-slate-800 hover:bg-rose-950 text-rose-400 p-2 rounded-lg transition"
                            title="حذف بالكامل"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Internal notes of Lead qualification rules details */}
      <div className="bg-slate-800/10 border border-slate-700/20 p-4 rounded-2xl flex items-start gap-3">
        <ShieldAlert className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" />
        <div className="text-xs text-slate-400 space-y-1">
          <span className="font-bold text-slate-300 block">منشور تشغيل المحرك والتحقق من النوايا:</span>
          <span>
            لا يتم تسجيل أي عميل محتمل يسأل عن الأسئلة العامة مثل (ساعات العمل، عنوان المعرض، أرقام التواصل أو سياسة الشحن). يسجل العميل هنا فقط عند وجود نية حقيقية للشراء كتقديم مقايسة، طلب تسعير مخصص، مفاوضة الأسعار، أو مشاركة معلوماته للتواصل.
          </span>
        </div>
      </div>

      {/* Modal 1: Add / Edit Lead Form */}
      {isAddEditModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl w-full max-w-lg p-6 overflow-y-auto max-h-[90vh] text-right">
            <div className="flex items-center justify-between border-b border-slate-800 pb-4 mb-6">
              <h3 className="text-base font-bold text-white">
                {selectedLead ? 'تعديل بيانات العميل المحتمل' : 'إضافة فرصة بيع جديدة يدوياً'}
              </h3>
              <button 
                onClick={() => setIsAddEditModalOpen(false)} 
                className="text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveLead} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-300 mb-2">اسم العميل</label>
                <input
                  type="text"
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="مثال: أحمد عبد الله"
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl py-2 px-3 text-xs text-white focus:outline-none focus:border-amber-500 text-right"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-2">رقم الهاتف</label>
                  <input
                    type="text"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="مثال: 01012345678"
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl py-2 px-3 text-xs text-white focus:outline-none focus:border-amber-500 text-right font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-2">الشركة / المصنع</label>
                  <input
                    type="text"
                    value={companyName}
                    onChange={(e) => setCompanyName(e.target.value)}
                    placeholder="مثال: مصنع الفجر للأغذية"
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl py-2 px-3 text-xs text-white focus:outline-none focus:border-amber-500 text-right"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-300 mb-2">المنتج المهتم به</label>
                <input
                  type="text"
                  required
                  value={interestedProduct}
                  onChange={(e) => setInterestedProduct(e.target.value)}
                  placeholder="مثال: علب بيتزا 30سم مطبوعة، كرتون شحن 5 طبقات..."
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl py-2 px-3 text-xs text-white focus:outline-none focus:border-amber-500 text-right"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-2">قيمة آخر عرض تسعير (ج.م)</label>
                  <input
                    type="number"
                    value={lastQuotationPrice}
                    onChange={(e) => setLastQuotationPrice(e.target.value)}
                    placeholder="أدخل القيمة بالجنيه"
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl py-2 px-3 text-xs text-white focus:outline-none focus:border-amber-500 text-right font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-2">مرحلة الصفقة الحالية</label>
                  <select
                    value={leadStatus}
                    onChange={(e) => setLeadStatus(e.target.value as Lead['status'])}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl py-2 px-3 text-xs text-white focus:outline-none focus:border-amber-500 text-right"
                  >
                    <option value="New">جديد (New)</option>
                    <option value="Quoted">تم تقديم تسعير (Quoted)</option>
                    <option value="Negotiation">تفاوض (Negotiation)</option>
                    <option value="Won">ربحت الصفقة (Won)</option>
                    <option value="Lost">خسرت الصفقة (Lost)</option>
                    <option value="Follow Up Later">متابعة لاحقاً (Follow Up Later)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-300 mb-2">ملاحظات داخلية للفريق</label>
                <textarea
                  value={shortInternalNote}
                  onChange={(e) => setShortInternalNote(e.target.value)}
                  placeholder="ملاحظات حول طبيعة الفرصة والاتفاق..."
                  rows={3}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl py-2 px-3 text-xs text-white focus:outline-none focus:border-amber-500 text-right"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsAddEditModalOpen(false)}
                  className="bg-slate-800 hover:bg-slate-700 text-white font-bold py-2 px-4 rounded-xl text-xs transition"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  className="bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold py-2 px-4 rounded-xl text-xs transition"
                >
                  {selectedLead ? 'تعديل وحفظ الفرصة' : 'إنشاء الفرصة'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal 2: Convert to Permanent ERP Customer Dialog */}
      {isConvertModalOpen && leadToConvert && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl w-full max-w-md p-6 text-right">
            <div className="flex items-center justify-between border-b border-slate-800 pb-4 mb-6">
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <UserCheck className="w-5 h-5 text-emerald-400" />
                <span>تحويل العميل المحتمل إلى عميل دائم</span>
              </h3>
              <button 
                onClick={() => setIsConvertModalOpen(false)} 
                className="text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-xs text-slate-400 mb-4">
              سيتم تسجيل هذا العميل رسمياً كعميل دائم في قاعدة بيانات نظام الـ ERP الأساسية للمصنع، مما يتيح لك إصدار أوامر إنتاج وفواتير مبيعات باسمه في المستقبل.
            </p>

            <form onSubmit={handleConvertLead} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-300 mb-2">الاسم التجاري للعميل</label>
                <input
                  type="text"
                  required
                  value={convertedCustomerName}
                  onChange={(e) => setConvertedCustomerName(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl py-2.5 px-3 text-xs text-white focus:outline-none focus:border-amber-500 text-right"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-300 mb-2">رقم الهاتف والتواصل</label>
                <input
                  type="text"
                  required
                  value={convertedCustomerPhone}
                  onChange={(e) => setConvertedCustomerPhone(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl py-2.5 px-3 text-xs text-white focus:outline-none focus:border-amber-500 text-right font-mono"
                />
              </div>

              <div className="grid grid-cols-1 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-2">اسم الشركة (اختياري)</label>
                  <input
                    type="text"
                    value={convertedCustomerCompany}
                    onChange={(e) => setConvertedCustomerCompany(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl py-2.5 px-3 text-xs text-white focus:outline-none focus:border-amber-500 text-right"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-2">عنوان المصنع / مقر الشحن</label>
                  <input
                    type="text"
                    value={convertedCustomerAddress}
                    onChange={(e) => setConvertedCustomerAddress(e.target.value)}
                    placeholder="مثال: مدينة العبور، المنطقة الصناعية الثانية"
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl py-2.5 px-3 text-xs text-white focus:outline-none focus:border-amber-500 text-right"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-800 mt-6">
                <button
                  type="button"
                  onClick={() => setIsConvertModalOpen(false)}
                  className="bg-slate-800 hover:bg-slate-700 text-white font-bold py-2 px-4 rounded-xl text-xs transition"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  className="bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-bold py-2 px-4 rounded-xl text-xs transition flex items-center gap-1"
                >
                  <Check className="w-4 h-4" />
                  <span>تأكيد الإضافة للـ ERP</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
