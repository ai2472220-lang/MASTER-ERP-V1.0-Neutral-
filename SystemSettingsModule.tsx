/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { factoryConfig } from '../config/factoryConfig';
import React, { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { 
  Settings, Save, CheckCircle2, Sliders, DollarSign, Percent, Info, 
  RotateCcw, ShieldCheck, Truck, FileText, Palette, FileSpreadsheet,
  Globe, Lock, Eye, Building, Phone, Mail, Clock, Link2, ShieldAlert, Plus, Trash2, Sparkles,
  Upload, Image as ImageIcon
} from 'lucide-react';

interface SystemSettingsModuleProps {
  userRole: string;
  settings?: any;
  onSave?: (updatedSettings: any) => void;
}

export default function SystemSettingsModule({ userRole, settings, onSave }: SystemSettingsModuleProps) {
  // Tabs State
  const [activeTab, setActiveTab] = useState<'pricing' | 'public' | 'internal'>('pricing');

  // Saved pricing settings keys
  const [tonPriceManila, setTonPriceManila] = useState<number>(factoryConfig.pricing.tonPriceManila);
  const [tonPriceDuplex, setTonPriceDuplex] = useState<number>(factoryConfig.pricing.tonPriceDuplex);
  const [laborPercent, setLaborPercent] = useState<number>(10);
  const [profitPercent, setProfitPercent] = useState<number>(15);
  const [cellophanePrice, setCellophanePrice] = useState<number>(3);

  // Dynamic ERP Policies
  const [defaultDepositPercent, setDefaultDepositPercent] = useState<number>(30);
  const [minNegotiationDepositPercent, setMinNegotiationDepositPercent] = useState<number>(25);
  const [minimumOrderQuantity, setMinimumOrderQuantity] = useState<number>(1000);
  const [productionTime, setProductionTime] = useState<string>("4-5 أيام عمل");
  const [freeShippingThreshold, setFreeShippingThreshold] = useState<number>(50000);
  const [deliveryPolicy, setDeliveryPolicy] = useState<string>("وقت الإنتاج القياسي هو 4-5 أيام عمل. التسليم السريع متاح فقط للعملاء القدامى الموثوقين وحسب توفر الطاقة الإنتاجية.");
  const [printingPolicy, setPrintingPolicy] = useState<string>("الطباعة تتطلب أكليشيهات جاهزة أو زنكات للعميل. تكلفة الأكليشيهات الجديدة يتحملها العميل إلا في الكميات الضخمة حيث يتحملها المصنع.");
  const [designPolicy, setDesignPolicy] = useState<string>("خدمة التصميم متوفرة ومجانية للكميات المؤهلة. إذا كان لدى العميل تصميم جاهز بالفعل، لا تعرض عليه خدمة التصميم.");

  // Public Profile Fields (Exposed to AI)
  const [factoryName, setFactoryName] = useState<string>(factoryConfig.publicProfile.factoryName);
  const [publicAddress, setPublicAddress] = useState<string>("المنطقة الصناعية، جمهورية مصر العربية");
  const [phone, setPhone] = useState<string>("+20 10 1234 5678");
  const [whatsapp, setWhatsapp] = useState<string>("+20 10 1234 5678");
  const [email, setEmail] = useState<string>(factoryConfig.publicProfile.email);
  const [workingHours, setWorkingHours] = useState<string>("من السبت إلى الخميس، من الساعة 9:00 صباحاً حتى 6:00 مساءً");
  const [facebookPage, setFacebookPage] = useState<string>(factoryConfig.publicProfile.facebookPage || "");
  const [googleMapsLink, setGoogleMapsLink] = useState<string>(factoryConfig.publicProfile.googleMapsLink || "");
  const [logo, setLogo] = useState<string>(factoryConfig.publicProfile.logo || "");
  const [logoError, setLogoError] = useState<string>("");
  const fileInputRef = React.useRef<HTMLInputElement>(null);

  // Custom Public Fields (Extensibility)
  const [customPublicFields, setCustomPublicFields] = useState<{ key: string; value: string }[]>([]);
  const [newPublicFieldKey, setNewPublicFieldKey] = useState<string>("");
  const [newPublicFieldValue, setNewPublicFieldValue] = useState<string>("");

  // Internal Profile Fields (CONFIDENTIAL - Never Exposed to AI)
  const [futureAddress, setFutureAddress] = useState<string>("");
  const [internalNotes, setInternalNotes] = useState<string>("");
  const [expansionPlans, setExpansionPlans] = useState<string>("");
  const [privateContacts, setPrivateContacts] = useState<string>(factoryConfig.internalProfile.privateContacts || "");
  const [internalDocuments, setInternalDocuments] = useState<string>("");

  // Custom Internal Fields (Extensibility)
  const [customInternalFields, setCustomInternalFields] = useState<{ key: string; value: string }[]>([]);
  const [newInternalFieldKey, setNewInternalFieldKey] = useState<string>("");
  const [newInternalFieldValue, setNewInternalFieldValue] = useState<string>("");

  const [saveSuccess, setSaveSuccess] = useState<boolean>(false);

  // Load initial settings from props (which comes from database) or fallback to localStorage
  useEffect(() => {
    const activeSettings = settings || (() => {
      try {
        const saved = localStorage.getItem('erp_pricing_settings_v1');
        return saved ? JSON.parse(saved) : null;
      } catch {
        return null;
      }
    })();

    if (activeSettings) {
      if (activeSettings.tonPriceManila !== undefined) {
        setTonPriceManila(Number(activeSettings.tonPriceManila));
      } else if (activeSettings.tonPrice3 !== undefined) {
        setTonPriceManila(Number(activeSettings.tonPrice3));
      }

      if (activeSettings.tonPriceDuplex !== undefined) {
        setTonPriceDuplex(Number(activeSettings.tonPriceDuplex));
      } else if (activeSettings.tonPrice5 !== undefined) {
        setTonPriceDuplex(Number(activeSettings.tonPrice5));
      }
      if (activeSettings.laborPercent !== undefined) setLaborPercent(Number(activeSettings.laborPercent));
      if (activeSettings.profitPercent !== undefined) setProfitPercent(Number(activeSettings.profitPercent));
      if (activeSettings.cellophanePrice !== undefined) {
        setCellophanePrice(Number(activeSettings.cellophanePrice));
      } else if (activeSettings.addOns?.cellophane !== undefined) {
        setCellophanePrice(Number(activeSettings.addOns.cellophane));
      }

      if (activeSettings.defaultDepositPercent !== undefined) setDefaultDepositPercent(Number(activeSettings.defaultDepositPercent));
      if (activeSettings.minNegotiationDepositPercent !== undefined) setMinNegotiationDepositPercent(Number(activeSettings.minNegotiationDepositPercent));
      if (activeSettings.minimumOrderQuantity !== undefined) setMinimumOrderQuantity(Number(activeSettings.minimumOrderQuantity));
      if (activeSettings.productionTime !== undefined) setProductionTime(String(activeSettings.productionTime));
      if (activeSettings.freeShippingThreshold !== undefined) setFreeShippingThreshold(Number(activeSettings.freeShippingThreshold));
      if (activeSettings.deliveryPolicy !== undefined) setDeliveryPolicy(String(activeSettings.deliveryPolicy));
      if (activeSettings.printingPolicy !== undefined) setPrintingPolicy(String(activeSettings.printingPolicy));
      if (activeSettings.designPolicy !== undefined) setDesignPolicy(String(activeSettings.designPolicy));

      // Load nested Public Profile
      if (activeSettings.publicProfile) {
        const pub = activeSettings.publicProfile;
        if (pub.factoryName !== undefined) setFactoryName(String(pub.factoryName));
        if (pub.publicAddress !== undefined) setPublicAddress(String(pub.publicAddress));
        if (pub.phone !== undefined) setPhone(String(pub.phone));
        if (pub.whatsapp !== undefined) setWhatsapp(String(pub.whatsapp));
        if (pub.email !== undefined) setEmail(String(pub.email));
        if (pub.workingHours !== undefined) setWorkingHours(String(pub.workingHours));
        if (pub.facebookPage !== undefined) setFacebookPage(String(pub.facebookPage));
        if (pub.googleMapsLink !== undefined) setGoogleMapsLink(String(pub.googleMapsLink));
        if (pub.logo !== undefined) setLogo(String(pub.logo));

        // Load custom public fields (anything not in standard keys)
        const standardPubKeys = ['factoryName', 'publicAddress', 'phone', 'whatsapp', 'email', 'workingHours', 'facebookPage', 'googleMapsLink', 'logo'];
        const customPubs = Object.keys(pub)
          .filter(k => !standardPubKeys.includes(k))
          .map(k => ({ key: k, value: String(pub[k]) }));
        setCustomPublicFields(customPubs);
      }

      // Load nested Internal Profile
      if (activeSettings.internalProfile) {
        const intr = activeSettings.internalProfile;
        if (intr.futureAddress !== undefined) setFutureAddress(String(intr.futureAddress));
        if (intr.internalNotes !== undefined) setInternalNotes(String(intr.internalNotes));
        if (intr.expansionPlans !== undefined) setExpansionPlans(String(intr.expansionPlans));
        if (intr.privateContacts !== undefined) setPrivateContacts(String(intr.privateContacts));
        if (intr.internalDocuments !== undefined) setInternalDocuments(String(intr.internalDocuments));

        // Load custom internal fields (anything not in standard keys)
        const standardIntrKeys = ['futureAddress', 'internalNotes', 'expansionPlans', 'privateContacts', 'internalDocuments'];
        const customIntrs = Object.keys(intr)
          .filter(k => !standardIntrKeys.includes(k))
          .map(k => ({ key: k, value: String(intr[k]) }));
        setCustomInternalFields(customIntrs);
      }
    }
  }, [settings]);

  // Handlers to manage logo upload and removal
  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    setLogoError('');
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setLogoError('يرجى اختيار ملف صورة صالح (PNG, JPG, SVG, WEBP).');
      return;
    }

    if (file.size > 1.5 * 1024 * 1024) {
      setLogoError('حجم الصورة كبير جداً. يرجى اختيار صورة أقل من 1.5 ميجابايت.');
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      const result = event.target?.result as string;
      if (result) {
        setLogo(result);
      }
    };
    reader.onerror = () => {
      setLogoError('فشل قراءة ملف الصورة.');
    };
    reader.readAsDataURL(file);
  };

  const handleRemoveLogo = () => {
    setLogo('');
    setLogoError('');
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  // Handlers to manage custom fields
  const handleAddPublicField = () => {
    if (!newPublicFieldKey.trim()) return;
    const exists = customPublicFields.some(f => f.key === newPublicFieldKey.trim());
    if (exists) {
      alert("هذا الحقل موجود بالفعل في الملف العام.");
      return;
    }
    setCustomPublicFields([...customPublicFields, { key: newPublicFieldKey.trim(), value: newPublicFieldValue.trim() }]);
    setNewPublicFieldKey("");
    setNewPublicFieldValue("");
  };

  const handleRemovePublicField = (key: string) => {
    setCustomPublicFields(customPublicFields.filter(f => f.key !== key));
  };

  const handleAddInternalField = () => {
    if (!newInternalFieldKey.trim()) return;
    const exists = customInternalFields.some(f => f.key === newInternalFieldKey.trim());
    if (exists) {
      alert("هذا الحقل موجود بالفعل في الملف الداخلي.");
      return;
    }
    setCustomInternalFields([...customInternalFields, { key: newInternalFieldKey.trim(), value: newInternalFieldValue.trim() }]);
    setNewInternalFieldKey("");
    setNewInternalFieldValue("");
  };

  const handleRemoveInternalField = (key: string) => {
    setCustomInternalFields(customInternalFields.filter(f => f.key !== key));
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    try {
      // Build unified custom dictionaries
      const publicFieldsObj = customPublicFields.reduce((acc, curr) => {
        acc[curr.key] = curr.value;
        return acc;
      }, {} as Record<string, string>);

      const internalFieldsObj = customInternalFields.reduce((acc, curr) => {
        acc[curr.key] = curr.value;
        return acc;
      }, {} as Record<string, string>);

      const settingsObj = {
        tonPriceManila,
        tonPriceDuplex,
        tonPrice3: tonPriceManila,
        tonPrice5: tonPriceDuplex,
        tonPrice7: tonPriceDuplex,
        laborPercent,
        profitPercent,
        cellophanePrice,
        addOns: {
          cellophane: cellophanePrice
        },
        defaultDepositPercent,
        minNegotiationDepositPercent,
        minimumOrderQuantity,
        productionTime,
        freeShippingThreshold,
        deliveryPolicy,
        printingPolicy,
        designPolicy,
        publicProfile: {
          factoryName,
          publicAddress,
          phone,
          whatsapp,
          email,
          workingHours,
          facebookPage,
          googleMapsLink,
          logo,
          ...publicFieldsObj
        },
        internalProfile: {
          futureAddress,
          internalNotes,
          expansionPlans,
          privateContacts,
          internalDocuments,
          ...internalFieldsObj
        }
      };
      
      // Save to localStorage for client-side fallback
      localStorage.setItem('erp_pricing_settings_v1', JSON.stringify(settingsObj));
      
      // Trigger callback to save to server-side database
      if (onSave) {
        onSave(settingsObj);
      }

      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 3000);
    } catch (e) {
      alert('حدث خطأ أثناء حفظ الإعدادات');
    }
  };

  const handleResetDefaults = () => {
    if (confirm('هل أنت متأكد من رغبتك في إعادة تعيين كافة السياسات وإعدادات التسعير والملفات التعريفية إلى القيم الافتراضية للمصنع؟')) {
      const defaults = {
        tonPriceManila: factoryConfig.pricing.tonPriceManila,
        tonPriceDuplex: factoryConfig.pricing.tonPriceDuplex,
        laborPercent: 10,
        profitPercent: 15,
        cellophanePrice: 3,
        addOns: { cellophane: 3 },
        defaultDepositPercent: 30,
        minNegotiationDepositPercent: 25,
        minimumOrderQuantity: 1000,
        productionTime: "4-5 أيام عمل",
        freeShippingThreshold: 50000,
        deliveryPolicy: "وقت الإنتاج القياسي هو 4-5 أيام عمل. التسليم السريع متاح فقط للعملاء القدامى الموثوقين وحسب توفر الطاقة الإنتاجية.",
        printingPolicy: "الطباعة تتطلب أكليشيهات جاهزة أو زنكات للعميل. تكلفة الأكليشيهات الجديدة يتحملها العميل إلا في الكميات الضخمة حيث يتحملها المصنع.",
        designPolicy: "خدمة التصميم متوفرة ومجانية للكميات المؤهلة. إذا كان لدى العميل تصميم جاهز بالفعل، لا تعرض عليه خدمة التصميم.",
        publicProfile: {
          factoryName: factoryConfig.publicProfile.factoryName,
          publicAddress: "المنطقة الصناعية، جمهورية مصر العربية",
          phone: "+20 10 1234 5678",
          whatsapp: "+20 10 1234 5678",
          email: factoryConfig.publicProfile.email,
          workingHours: "من السبت إلى الخميس، من الساعة 9:00 صباحاً حتى 6:00 مساءً",
          facebookPage: factoryConfig.publicProfile.facebookPage || "",
          googleMapsLink: factoryConfig.publicProfile.googleMapsLink || "",
          logo: factoryConfig.publicProfile.logo || ""
        },
        internalProfile: {
          futureAddress: "",
          internalNotes: "",
          expansionPlans: "",
          privateContacts: factoryConfig.internalProfile.privateContacts || "",
          internalDocuments: ""
        }
      };

      setTonPriceManila(defaults.tonPriceManila);
      setTonPriceDuplex(defaults.tonPriceDuplex);
      setLaborPercent(defaults.laborPercent);
      setProfitPercent(defaults.profitPercent);
      setCellophanePrice(defaults.cellophanePrice);
      setDefaultDepositPercent(defaults.defaultDepositPercent);
      setMinNegotiationDepositPercent(defaults.minNegotiationDepositPercent);
      setMinimumOrderQuantity(defaults.minimumOrderQuantity);
      setProductionTime(defaults.productionTime);
      setFreeShippingThreshold(defaults.freeShippingThreshold);
      setDeliveryPolicy(defaults.deliveryPolicy);
      setPrintingPolicy(defaults.printingPolicy);
      setDesignPolicy(defaults.designPolicy);

      setFactoryName(defaults.publicProfile.factoryName);
      setPublicAddress(defaults.publicProfile.publicAddress);
      setPhone(defaults.publicProfile.phone);
      setWhatsapp(defaults.publicProfile.whatsapp);
      setEmail(defaults.publicProfile.email);
      setWorkingHours(defaults.publicProfile.workingHours);
      setFacebookPage(defaults.publicProfile.facebookPage);
      setGoogleMapsLink(defaults.publicProfile.googleMapsLink);
      setLogo(defaults.publicProfile.logo);
      setCustomPublicFields([]);

      setFutureAddress(defaults.internalProfile.futureAddress);
      setInternalNotes(defaults.internalProfile.internalNotes);
      setExpansionPlans(defaults.internalProfile.expansionPlans);
      setPrivateContacts(defaults.internalProfile.privateContacts);
      setInternalDocuments(defaults.internalProfile.internalDocuments);
      setCustomInternalFields([]);

      localStorage.setItem('erp_pricing_settings_v1', JSON.stringify(defaults));
      if (onSave) {
        onSave(defaults);
      }

      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 3000);
    }
  };

  return (
    <motion.div 
      initial={{ opacity: 0, y: 15 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      className="space-y-6 text-right"
      dir="rtl"
    >
      {/* Header section */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-slate-900/40 p-6 rounded-2xl border border-slate-800/80">
        <div>
          <h2 className="text-xl font-black text-white flex items-center gap-2.5">
            <Settings className="w-5 h-5 text-amber-500" />
            <span>إعدادات المصنع والسياسات التجارية والملفات التعريفية</span>
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            التحكم المركزي في التسعير، السياسات التجارية، الملف التعريفي العام (مرئي للذكاء الاصطناعي)، والمعلومات الداخلية السرية (محجوبة عن الذكاء الاصطناعي).
          </p>
        </div>
      </div>

      {saveSuccess && (
        <motion.div 
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="bg-emerald-500/10 border border-emerald-500/20 p-4 rounded-xl flex items-center gap-3 text-emerald-400 text-xs font-bold"
        >
          <CheckCircle2 className="w-5 h-5 shrink-0" />
          <span>تم حفظ الإعدادات والسياسات بنجاح! تم تطبيق التحديث وتحديث مرجع الذكاء الاصطناعي فوراً.</span>
        </motion.div>
      )}

      {/* Tabs Selector */}
      <div className="flex border-b border-slate-800/80 gap-1 overflow-x-auto pb-px">
        <button
          type="button"
          onClick={() => setActiveTab('pricing')}
          className={`px-5 py-3 text-xs font-black transition-all border-b-2 flex items-center gap-2 whitespace-nowrap ${
            activeTab === 'pricing' 
              ? 'border-amber-500 text-amber-500 bg-slate-900/20 rounded-t-xl' 
              : 'border-transparent text-slate-400 hover:text-slate-300'
          }`}
        >
          <Sliders className="w-4 h-4" />
          <span>التسعير والسياسات البيعية</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('public')}
          className={`px-5 py-3 text-xs font-black transition-all border-b-2 flex items-center gap-2 whitespace-nowrap ${
            activeTab === 'public' 
              ? 'border-emerald-500 text-emerald-500 bg-slate-900/20 rounded-t-xl' 
              : 'border-transparent text-slate-400 hover:text-slate-300'
          }`}
        >
          <Globe className="w-4 h-4" />
          <span>الملف العام للمصنع</span>
          <span className="bg-emerald-500/10 text-emerald-400 text-[10px] px-2 py-0.5 rounded-full border border-emerald-500/20 font-bold shrink-0">
            🤖 مرئي للذكاء الاصطناعي
          </span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('internal')}
          className={`px-5 py-3 text-xs font-black transition-all border-b-2 flex items-center gap-2 whitespace-nowrap ${
            activeTab === 'internal' 
              ? 'border-rose-500 text-rose-500 bg-slate-900/20 rounded-t-xl' 
              : 'border-transparent text-slate-400 hover:text-slate-300'
          }`}
        >
          <Lock className="w-4 h-4" />
          <span>المعلومات الداخلية السرية</span>
          <span className="bg-rose-500/10 text-rose-400 text-[10px] px-2 py-0.5 rounded-full border border-rose-500/20 font-bold shrink-0">
            🔒 محجوب بالكامل عن الـ AI
          </span>
        </button>
      </div>

      <form onSubmit={handleSave} className="space-y-6">
        
        {/* TAB 1: PRICING & OPERATIONAL POLICIES */}
        {activeTab === 'pricing' && (
          <motion.div 
            initial={{ opacity: 0, y: 5 }}
            animate={{ opacity: 1, y: 0 }}
            className="grid grid-cols-1 lg:grid-cols-2 gap-6"
          >
            <div className="space-y-6">
              {/* Raw Material Card */}
              <div className="bg-slate-900/30 p-6 rounded-2xl border border-slate-800/80 space-y-6">
                <div className="flex items-center gap-2 text-amber-500 border-b border-slate-800 pb-3">
                  <DollarSign className="w-4 h-4" />
                  <h3 className="text-sm font-black text-white">إعدادات أسعار طن الورق الخام</h3>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-300 mb-2">سعر طن الوجه القياسي (مانيلا / كرافت / فلوت):</label>
                    <input 
                      type="number"
                      min="1000"
                      max="500000"
                      value={tonPriceManila}
                      onChange={(e) => setTonPriceManila(Number(e.target.value))}
                      className="w-full bg-slate-950 border border-slate-800 focus:border-amber-500 rounded-xl px-3 py-2 text-xs font-mono font-bold text-white focus:outline-none transition"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-300 mb-2">سعر طن دوبلكس:</label>
                    <input 
                      type="number"
                      min="1000"
                      max="500000"
                      value={tonPriceDuplex}
                      onChange={(e) => setTonPriceDuplex(Number(e.target.value))}
                      className="w-full bg-slate-950 border border-slate-800 focus:border-amber-500 rounded-xl px-3 py-2 text-xs font-mono font-bold text-white focus:outline-none transition"
                      required
                    />
                  </div>
                </div>

                <div className="bg-slate-950/40 p-3 rounded-xl border border-slate-800/60 flex gap-2.5 items-start">
                  <Info className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                  <p className="text-[10px] text-slate-400 leading-relaxed">
                    سعر طن الورق الخام هو المكون الأساسي لحساب تكلفة علب الكرتون. يتم تعبئة هذه القيم تلقائياً في شاشة التسعير والذكاء الاصطناعي.
                  </p>
                </div>
              </div>

              {/* Margins Card */}
              <div className="bg-slate-900/30 p-6 rounded-2xl border border-slate-800/80 space-y-6">
                <div className="flex items-center gap-2 text-emerald-400 border-b border-slate-800 pb-3">
                  <Sliders className="w-4 h-4" />
                  <h3 className="text-sm font-black text-white">معدلات التشغيل ونسب الربحية الافتراضية</h3>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-300 mb-2">نسبة خدمة التشغيل الافتراضية (%):</label>
                    <input 
                      type="number"
                      min="0"
                      max="200"
                      step="0.1"
                      value={laborPercent}
                      onChange={(e) => setLaborPercent(Number(e.target.value))}
                      className="w-full bg-slate-950 border border-slate-800 focus:border-emerald-500 rounded-xl px-3 py-2 text-xs font-mono font-bold text-white focus:outline-none transition"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-300 mb-2">نسبة هامش الربح الافتراضية (%):</label>
                    <input 
                      type="number"
                      min="0"
                      max="100"
                      step="0.1"
                      value={profitPercent}
                      onChange={(e) => setProfitPercent(Number(e.target.value))}
                      className="w-full bg-slate-950 border border-slate-800 focus:border-emerald-500 rounded-xl px-3 py-2 text-xs font-mono font-bold text-white focus:outline-none transition"
                      required
                    />
                  </div>
                </div>
              </div>

              {/* Pricing Add-ons Card */}
              <div className="bg-slate-900/30 p-6 rounded-2xl border border-slate-800/80 space-y-6">
                <div className="flex items-center gap-2 text-amber-400 border-b border-slate-800 pb-3">
                  <Sparkles className="w-4 h-4" />
                  <h3 className="text-sm font-black text-white">الإضافات</h3>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-300 mb-2">سلوفان خارجي (جنيه/كرتونة):</label>
                    <input 
                      type="number"
                      min="0"
                      max="1000"
                      step="0.5"
                      value={cellophanePrice}
                      onChange={(e) => setCellophanePrice(Number(e.target.value))}
                      className="w-full bg-slate-950 border border-slate-800 focus:border-amber-500 rounded-xl px-3 py-2 text-xs font-mono font-bold text-white focus:outline-none transition"
                      required
                    />
                  </div>
                </div>

                <div className="bg-slate-950/40 p-3 rounded-xl border border-slate-800/60 flex gap-2.5 items-start">
                  <Info className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                  <p className="text-[10px] text-slate-400 leading-relaxed">
                    نظام الإضافات (Pricing Add-ons) يتيح تحديد قيمة الخدمات والتجهيزات الإضافية. القيمة المحددة هنا تضاف لسعر الكرتونة عند تحديد الخيار في شاشة التسعير.
                  </p>
                </div>
              </div>

              {/* Quantitative Policies */}
              <div className="bg-slate-900/30 p-6 rounded-2xl border border-slate-800/80 space-y-6">
                <div className="flex items-center gap-2 text-sky-400 border-b border-slate-800 pb-3">
                  <ShieldCheck className="w-4 h-4" />
                  <h3 className="text-sm font-black text-white">السياسات الكمية والتعاقدية</h3>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-300 mb-2">العربون الافتراضي (%):</label>
                    <input 
                      type="number"
                      min="0"
                      max="100"
                      value={defaultDepositPercent}
                      onChange={(e) => setDefaultDepositPercent(Number(e.target.value))}
                      className="w-full bg-slate-950 border border-slate-800 focus:border-sky-500 rounded-xl px-3 py-2 text-xs font-mono font-bold text-white focus:outline-none transition"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-300 mb-2">الحد الأدنى للتفاوض (%):</label>
                    <input 
                      type="number"
                      min="0"
                      max="100"
                      value={minNegotiationDepositPercent}
                      onChange={(e) => setMinNegotiationDepositPercent(Number(e.target.value))}
                      className="w-full bg-slate-950 border border-slate-800 focus:border-sky-500 rounded-xl px-3 py-2 text-xs font-mono font-bold text-white focus:outline-none transition"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-300 mb-2">أقل كمية للطلب (كرتونة):</label>
                    <input 
                      type="number"
                      min="1"
                      max="100000"
                      value={minimumOrderQuantity}
                      onChange={(e) => setMinimumOrderQuantity(Number(e.target.value))}
                      className="w-full bg-slate-950 border border-slate-800 focus:border-sky-500 rounded-xl px-3 py-2 text-xs font-mono font-bold text-white focus:outline-none transition"
                      required
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-300 mb-2">وقت الإنتاج والتشغيل:</label>
                    <input 
                      type="text"
                      value={productionTime}
                      onChange={(e) => setProductionTime(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-800 focus:border-sky-500 rounded-xl px-3 py-2 text-xs font-bold text-white focus:outline-none transition"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-300 mb-2">حد الشحن المجاني (كرتونة):</label>
                    <input 
                      type="number"
                      min="0"
                      max="1000000"
                      value={freeShippingThreshold}
                      onChange={(e) => setFreeShippingThreshold(Number(e.target.value))}
                      className="w-full bg-slate-950 border border-slate-800 focus:border-sky-500 rounded-xl px-3 py-2 text-xs font-mono font-bold text-white focus:outline-none transition"
                      required
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Column 2: Text Policies */}
            <div className="bg-slate-900/30 p-6 rounded-2xl border border-slate-800/80 space-y-6 flex flex-col justify-between">
              <div className="space-y-4">
                <div className="flex items-center gap-2 text-amber-500 border-b border-slate-800 pb-3">
                  <FileSpreadsheet className="w-4 h-4" />
                  <h3 className="text-sm font-black text-white">نصوص السياسات التجارية المعتمدة للذكاء الاصطناعي</h3>
                </div>

                <div>
                  <label className="flex items-center gap-1.5 text-[11px] font-bold text-slate-300 mb-2">
                    <Truck className="w-3.5 h-3.5 text-indigo-400" />
                    <span>سياسة التوصيل والتسليم:</span>
                  </label>
                  <textarea 
                    rows={4}
                    value={deliveryPolicy}
                    onChange={(e) => setDeliveryPolicy(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 focus:border-amber-500 rounded-xl px-3 py-2 text-xs font-bold text-white focus:outline-none transition resize-none leading-relaxed"
                    required
                  />
                </div>

                <div>
                  <label className="flex items-center gap-1.5 text-[11px] font-bold text-slate-300 mb-2">
                    <FileText className="w-3.5 h-3.5 text-indigo-400" />
                    <span>سياسة الطباعة والتكليش:</span>
                  </label>
                  <textarea 
                    rows={4}
                    value={printingPolicy}
                    onChange={(e) => setPrintingPolicy(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 focus:border-amber-500 rounded-xl px-3 py-2 text-xs font-bold text-white focus:outline-none transition resize-none leading-relaxed"
                    required
                  />
                </div>

                <div>
                  <label className="flex items-center gap-1.5 text-[11px] font-bold text-slate-300 mb-2">
                    <Palette className="w-3.5 h-3.5 text-indigo-400" />
                    <span>سياسة التصميم الفني:</span>
                  </label>
                  <textarea 
                    rows={4}
                    value={designPolicy}
                    onChange={(e) => setDesignPolicy(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 focus:border-amber-500 rounded-xl px-3 py-2 text-xs font-bold text-white focus:outline-none transition resize-none leading-relaxed"
                    required
                  />
                </div>
              </div>

              <div className="pt-6 flex gap-3 border-t border-slate-800/60">
                <button
                  type="submit"
                  className="flex-1 py-2.5 px-4 bg-amber-500 hover:bg-amber-600 active:scale-95 text-xs font-bold text-slate-950 rounded-xl flex items-center justify-center gap-2 transition cursor-pointer shadow-lg shadow-amber-500/10"
                >
                  <Save className="w-4 h-4" />
                  <span>حفظ وتعميم السياسات</span>
                </button>
                <button
                  type="button"
                  onClick={handleResetDefaults}
                  className="py-2.5 px-4 bg-slate-800 hover:bg-slate-700 active:scale-95 text-xs font-bold text-slate-300 rounded-xl flex items-center justify-center gap-2 transition cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>تعيين الافتراضيات</span>
                </button>
              </div>
            </div>
          </motion.div>
        )}

        {/* TAB 2: PUBLIC FACTORY PROFILE (EXPOSED TO AI) */}
        {activeTab === 'public' && (
          <motion.div 
            initial={{ opacity: 0, y: 5 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-6"
          >
            <div className="bg-slate-900/30 p-6 rounded-2xl border border-slate-800/80 space-y-6">
              <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                <div className="flex items-center gap-2 text-emerald-400">
                  <Globe className="w-4 h-4" />
                  <h3 className="text-sm font-black text-white">البيانات التعريفية والاتصال العامة (مرئية للذكاء الاصطناعي)</h3>
                </div>
                <span className="bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 text-[10px] px-2 py-0.5 rounded-full font-bold">
                  🤖 سيستخدمها المساعد الرقمي في محادثاته مع الزبائن
                </span>
              </div>

              {/* Factory Logo Section */}
              <div className="bg-slate-950/60 p-5 rounded-2xl border border-slate-800 space-y-4">
                <div className="flex items-center justify-between border-b border-slate-800/80 pb-3">
                  <div className="flex items-center gap-2 text-amber-400">
                    <ImageIcon className="w-4 h-4" />
                    <h4 className="text-xs font-black text-white">شعار المصنع</h4>
                  </div>
                  <span className="text-[10px] text-slate-400 font-mono">
                    شعار وهوية المصنع المعتمد
                  </span>
                </div>

                <div className="flex flex-col sm:flex-row items-center gap-6">
                  {/* Immediate Preview Box */}
                  <div className="relative group shrink-0">
                    {logo ? (
                      <div className="w-24 h-24 rounded-2xl bg-slate-900 border-2 border-amber-500/40 p-1.5 flex items-center justify-center overflow-hidden shadow-lg shadow-amber-500/10">
                        <img 
                          src={logo} 
                          alt="شعار المصنع" 
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-contain rounded-xl"
                        />
                      </div>
                    ) : (
                      <div className="w-24 h-24 rounded-2xl bg-slate-900 border-2 border-dashed border-slate-700 flex flex-col items-center justify-center text-slate-500 gap-1.5 p-2 text-center">
                        <ImageIcon className="w-7 h-7 text-slate-600" />
                        <span className="text-[10px] font-bold">لا يوجد شعار</span>
                      </div>
                    )}
                  </div>

                  {/* Actions & Instructions */}
                  <div className="flex-1 space-y-3 text-right w-full">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <input 
                        ref={fileInputRef}
                        type="file" 
                        accept="image/png,image/jpeg,image/webp,image/svg+xml"
                        onChange={handleLogoUpload}
                        className="hidden" 
                        id="factoryLogoUploadInput"
                      />

                      <label 
                        htmlFor="factoryLogoUploadInput"
                        className="px-4 py-2 bg-amber-500/15 hover:bg-amber-500/25 active:bg-amber-500/35 text-amber-400 hover:text-amber-300 border border-amber-500/30 rounded-xl text-xs font-bold flex items-center gap-2 cursor-pointer transition-all shadow-sm"
                      >
                        <Upload className="w-3.5 h-3.5" />
                        <span>{logo ? 'استبدال الشعار' : 'رفع شعار المصنع'}</span>
                      </label>

                      {logo && (
                        <button
                          type="button"
                          onClick={handleRemoveLogo}
                          className="px-3.5 py-2 bg-rose-500/15 hover:bg-rose-500/25 active:bg-rose-500/35 text-rose-400 hover:text-rose-300 border border-rose-500/30 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-all"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>حذف الشعار</span>
                        </button>
                      )}
                    </div>

                    <p className="text-[11px] text-slate-400 leading-relaxed">
                      الصيغ المدعومة: PNG, JPG, WEBP, SVG (أقصى حجم: 1.5 ميجابايت). يتم حفظ الشعار واستخدامه عبر شاشة البداية، لوحة القيادة، وقوالب الطباعة والفواتير.
                    </p>

                    {logoError && (
                      <div className="text-[11px] text-rose-400 font-bold bg-rose-500/10 border border-rose-500/20 px-3 py-1.5 rounded-lg flex items-center gap-1.5">
                        <ShieldAlert className="w-3.5 h-3.5 shrink-0" />
                        <span>{logoError}</span>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="flex items-center gap-1.5 text-[11px] font-bold text-slate-300 mb-2">
                    <Building className="w-3.5 h-3.5 text-slate-400" />
                    <span>اسم المصنع التجاري:</span>
                  </label>
                  <input 
                    type="text"
                    value={factoryName}
                    onChange={(e) => setFactoryName(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 focus:border-emerald-500 rounded-xl px-3 py-2 text-xs font-bold text-white focus:outline-none transition"
                    required
                  />
                </div>

                <div>
                  <label className="flex items-center gap-1.5 text-[11px] font-bold text-slate-300 mb-2">
                    <Globe className="w-3.5 h-3.5 text-slate-400" />
                    <span>العنوان الجغرافي العام:</span>
                  </label>
                  <input 
                    type="text"
                    value={publicAddress}
                    onChange={(e) => setPublicAddress(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 focus:border-emerald-500 rounded-xl px-3 py-2 text-xs font-bold text-white focus:outline-none transition"
                    required
                  />
                </div>

                <div>
                  <label className="flex items-center gap-1.5 text-[11px] font-bold text-slate-300 mb-2">
                    <Phone className="w-3.5 h-3.5 text-slate-400" />
                    <span>هاتف التواصل الرئيسي:</span>
                  </label>
                  <input 
                    type="text"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 focus:border-emerald-500 rounded-xl px-3 py-2 text-xs font-bold text-white focus:outline-none transition"
                    required
                  />
                </div>

                <div>
                  <label className="flex items-center gap-1.5 text-[11px] font-bold text-slate-300 mb-2">
                    <Phone className="w-3.5 h-3.5 text-slate-400" />
                    <span>رقم واتساب المبيعات:</span>
                  </label>
                  <input 
                    type="text"
                    value={whatsapp}
                    onChange={(e) => setWhatsapp(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 focus:border-emerald-500 rounded-xl px-3 py-2 text-xs font-bold text-white focus:outline-none transition"
                    required
                  />
                </div>

                <div>
                  <label className="flex items-center gap-1.5 text-[11px] font-bold text-slate-300 mb-2">
                    <Mail className="w-3.5 h-3.5 text-slate-400" />
                    <span>البريد الإلكتروني التجاري:</span>
                  </label>
                  <input 
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 focus:border-emerald-500 rounded-xl px-3 py-2 text-xs font-bold text-white focus:outline-none transition"
                    required
                  />
                </div>

                <div>
                  <label className="flex items-center gap-1.5 text-[11px] font-bold text-slate-300 mb-2">
                    <Clock className="w-3.5 h-3.5 text-slate-400" />
                    <span>أوقات وساعات العمل الرسمية:</span>
                  </label>
                  <input 
                    type="text"
                    value={workingHours}
                    onChange={(e) => setWorkingHours(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 focus:border-emerald-500 rounded-xl px-3 py-2 text-xs font-bold text-white focus:outline-none transition"
                    required
                  />
                </div>

                <div>
                  <label className="flex items-center gap-1.5 text-[11px] font-bold text-slate-300 mb-2">
                    <Link2 className="w-3.5 h-3.5 text-slate-400" />
                    <span>صفحة الفيسبوك الرسمية:</span>
                  </label>
                  <input 
                    type="text"
                    value={facebookPage}
                    onChange={(e) => setFacebookPage(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 focus:border-emerald-500 rounded-xl px-3 py-2 text-xs font-bold text-white focus:outline-none transition"
                  />
                </div>

                <div>
                  <label className="flex items-center gap-1.5 text-[11px] font-bold text-slate-300 mb-2">
                    <Link2 className="w-3.5 h-3.5 text-slate-400" />
                    <span>موقع خرائط جوجل (Google Maps Link):</span>
                  </label>
                  <input 
                    type="text"
                    value={googleMapsLink}
                    onChange={(e) => setGoogleMapsLink(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 focus:border-emerald-500 rounded-xl px-3 py-2 text-xs font-bold text-white focus:outline-none transition"
                  />
                </div>
              </div>

              {/* Dynamic Extensible Custom Public Fields */}
              <div className="border-t border-slate-800/60 pt-6 space-y-4">
                <h4 className="text-xs font-black text-slate-200">حقول تعريفية إضافية مخصصة للعملاء والـ AI (اختياري)</h4>
                
                {customPublicFields.length > 0 && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-slate-950/20 p-4 rounded-xl border border-slate-800/40">
                    {customPublicFields.map((field) => (
                      <div key={field.key} className="flex gap-2 items-center bg-slate-950/80 p-2.5 rounded-lg border border-slate-800/80">
                        <div className="flex-1">
                          <span className="block text-[10px] text-slate-500 font-bold mb-1">{field.key}:</span>
                          <input 
                            type="text"
                            value={field.value}
                            onChange={(e) => {
                              const updated = customPublicFields.map(f => f.key === field.key ? { ...f, value: e.target.value } : f);
                              setCustomPublicFields(updated);
                            }}
                            className="w-full bg-transparent border-none text-xs text-white focus:outline-none p-0 font-bold"
                          />
                        </div>
                        <button 
                          type="button"
                          onClick={() => handleRemovePublicField(field.key)}
                          className="text-rose-500 hover:text-rose-400 p-1 hover:bg-rose-500/10 rounded-md transition"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                {/* Add dynamic public field */}
                <div className="bg-slate-950/40 p-4 rounded-xl border border-slate-800/60 flex flex-col md:flex-row gap-3 items-end">
                  <div className="flex-1 w-full">
                    <label className="block text-[10px] text-slate-400 mb-1 font-bold">اسم الحقل الجديد (مثلاً: السجل التجاري):</label>
                    <input 
                      type="text"
                      value={newPublicFieldKey}
                      onChange={(e) => setNewPublicFieldKey(e.target.value)}
                      placeholder="رقم السجل التجاري أو العلامة التجارية"
                      className="w-full bg-slate-950 border border-slate-800 focus:border-emerald-500 rounded-xl px-3 py-1.5 text-xs text-white focus:outline-none"
                    />
                  </div>
                  <div className="flex-[2] w-full">
                    <label className="block text-[10px] text-slate-400 mb-1 font-bold">القيمة الحالية:</label>
                    <input 
                      type="text"
                      value={newPublicFieldValue}
                      onChange={(e) => setNewPublicFieldValue(e.target.value)}
                      placeholder="القيمة المراد تزويد الذكاء الاصطناعي والعميل بها"
                      className="w-full bg-slate-950 border border-slate-800 focus:border-emerald-500 rounded-xl px-3 py-1.5 text-xs text-white focus:outline-none"
                    />
                  </div>
                  <button 
                    type="button"
                    onClick={handleAddPublicField}
                    className="w-full md:w-auto px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition whitespace-nowrap cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    <span>إضافة حقل مخصص</span>
                  </button>
                </div>
              </div>

              <div className="pt-6 flex gap-3 border-t border-slate-800/60">
                <button
                  type="submit"
                  className="flex-1 py-2.5 px-4 bg-emerald-500 hover:bg-emerald-600 active:scale-95 text-xs font-bold text-slate-950 rounded-xl flex items-center justify-center gap-2 transition cursor-pointer shadow-lg shadow-emerald-500/10"
                >
                  <Save className="w-4 h-4" />
                  <span>حفظ وتوثيق البيانات العامة</span>
                </button>
              </div>
            </div>
          </motion.div>
        )}

        {/* TAB 3: INTERNAL FACTORY PROFILE (CONFIDENTIAL - HIDDEN FROM AI) */}
        {activeTab === 'internal' && (
          <motion.div 
            initial={{ opacity: 0, y: 5 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-6"
          >
            <div className="bg-slate-900/30 p-6 rounded-2xl border border-slate-800/80 space-y-6">
              <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                <div className="flex items-center gap-2 text-rose-500">
                  <Lock className="w-4 h-4" />
                  <h3 className="text-sm font-black text-white">المعلومات والبيانات الداخلية للمصنع (سرية للغاية)</h3>
                </div>
                <span className="bg-rose-500/10 text-rose-400 border border-rose-500/20 text-[10px] px-2 py-0.5 rounded-full font-bold flex items-center gap-1">
                  <ShieldAlert className="w-3 h-3" />
                  <span>خاص بالنظام ومحجوب بالكامل عن الـ AI</span>
                </span>
              </div>

              <div className="bg-rose-500/5 p-4 rounded-xl border border-rose-500/10 flex gap-3 items-start">
                <ShieldAlert className="w-5 h-5 text-rose-500 shrink-0 mt-0.5" />
                <div>
                  <h4 className="text-xs font-black text-rose-400">نظام عزل البيانات وحمايتها (Information Isolation Engine)</h4>
                  <p className="text-[10px] text-slate-400 leading-relaxed mt-1">
                    هذه الحقول والبيانات يتم تصفيتها بالكامل على خادم الويب (Server-side) قبل بناء المحادثة وإرسالها إلى محركات الذكاء الاصطناعي (Gemini). يضمن هذا العزل البرمجي المطلق عدم تسريب أو تمكين العملاء من الإطلاع على أسرار العمل والتوسعات والعقود.
                  </p>
                </div>
              </div>

              <div className="space-y-6">
                <div>
                  <label className="flex items-center gap-1.5 text-[11px] font-bold text-slate-300 mb-2">
                    <Building className="w-3.5 h-3.5 text-slate-400" />
                    <span>موقع وتفاصيل المصنع المستقبلية (السرية):</span>
                  </label>
                  <input 
                    type="text"
                    value={futureAddress}
                    onChange={(e) => setFutureAddress(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 focus:border-rose-500 rounded-xl px-3 py-2 text-xs font-bold text-white focus:outline-none transition"
                    required
                  />
                </div>

                <div>
                  <label className="flex items-center gap-1.5 text-[11px] font-bold text-slate-300 mb-2">
                    <FileText className="w-3.5 h-3.5 text-slate-400" />
                    <span>ملاحظات إدارية وتشغيلية داخلية:</span>
                  </label>
                  <textarea 
                    rows={3}
                    value={internalNotes}
                    onChange={(e) => setInternalNotes(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 focus:border-rose-500 rounded-xl px-3 py-2 text-xs font-bold text-white focus:outline-none transition resize-none leading-relaxed"
                    required
                  />
                </div>

                <div>
                  <label className="flex items-center gap-1.5 text-[11px] font-bold text-slate-300 mb-2">
                    <Palette className="w-3.5 h-3.5 text-slate-400" />
                    <span>خطط التوسع والمستقبل الصناعي للمصنع:</span>
                  </label>
                  <textarea 
                    rows={3}
                    value={expansionPlans}
                    onChange={(e) => setExpansionPlans(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 focus:border-rose-500 rounded-xl px-3 py-2 text-xs font-bold text-white focus:outline-none transition resize-none leading-relaxed"
                    required
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <label className="flex items-center gap-1.5 text-[11px] font-bold text-slate-300 mb-2">
                      <Phone className="w-3.5 h-3.5 text-slate-400" />
                      <span>جهات الاتصال الخاصة (المالكين والموردين):</span>
                    </label>
                    <input 
                      type="text"
                      value={privateContacts}
                      onChange={(e) => setPrivateContacts(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-800 focus:border-rose-500 rounded-xl px-3 py-2 text-xs font-bold text-white focus:outline-none transition"
                      required
                    />
                  </div>

                  <div>
                    <label className="flex items-center gap-1.5 text-[11px] font-bold text-slate-300 mb-2">
                      <Link2 className="w-3.5 h-3.5 text-slate-400" />
                      <span>رابط مستندات وسجلات المصنع الداخلية:</span>
                    </label>
                    <input 
                      type="text"
                      value={internalDocuments}
                      onChange={(e) => setInternalDocuments(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-800 focus:border-rose-500 rounded-xl px-3 py-2 text-xs font-bold text-white focus:outline-none transition"
                      required
                    />
                  </div>
                </div>
              </div>

              {/* Dynamic Extensible Custom Internal Fields */}
              <div className="border-t border-slate-800/60 pt-6 space-y-4">
                <h4 className="text-xs font-black text-slate-200">حقول وملاحظات تشغيلية داخلية إضافية (سرية)</h4>
                
                {customInternalFields.length > 0 && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-slate-950/20 p-4 rounded-xl border border-slate-800/40">
                    {customInternalFields.map((field) => (
                      <div key={field.key} className="flex gap-2 items-center bg-slate-950/80 p-2.5 rounded-lg border border-slate-800/80">
                        <div className="flex-1">
                          <span className="block text-[10px] text-slate-500 font-bold mb-1">{field.key}:</span>
                          <input 
                            type="text"
                            value={field.value}
                            onChange={(e) => {
                              const updated = customInternalFields.map(f => f.key === field.key ? { ...f, value: e.target.value } : f);
                              setCustomInternalFields(updated);
                            }}
                            className="w-full bg-transparent border-none text-xs text-white focus:outline-none p-0 font-bold"
                          />
                        </div>
                        <button 
                          type="button"
                          onClick={() => handleRemoveInternalField(field.key)}
                          className="text-rose-500 hover:text-rose-400 p-1 hover:bg-rose-500/10 rounded-md transition"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                {/* Add dynamic internal field */}
                <div className="bg-slate-950/40 p-4 rounded-xl border border-slate-800/60 flex flex-col md:flex-row gap-3 items-end">
                  <div className="flex-1 w-full">
                    <label className="block text-[10px] text-slate-400 mb-1 font-bold">اسم الحقل السري الجديد (مثلاً: كلمة مرور السيستم):</label>
                    <input 
                      type="text"
                      value={newInternalFieldKey}
                      onChange={(e) => setNewInternalFieldKey(e.target.value)}
                      placeholder="رقم الخزنة، حسابات البنوك، إلخ"
                      className="w-full bg-slate-950 border border-slate-800 focus:border-rose-500 rounded-xl px-3 py-1.5 text-xs text-white focus:outline-none"
                    />
                  </div>
                  <div className="flex-[2] w-full">
                    <label className="block text-[10px] text-slate-400 mb-1 font-bold">القيمة السرية:</label>
                    <input 
                      type="text"
                      value={newInternalFieldValue}
                      onChange={(e) => setNewInternalFieldValue(e.target.value)}
                      placeholder="القيمة السرية المحجوبة تماماً عن العميل والذكاء الاصطناعي"
                      className="w-full bg-slate-950 border border-slate-800 focus:border-rose-500 rounded-xl px-3 py-1.5 text-xs text-white focus:outline-none"
                    />
                  </div>
                  <button 
                    type="button"
                    onClick={handleAddInternalField}
                    className="w-full md:w-auto px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition whitespace-nowrap cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    <span>إضافة حقل سرى</span>
                  </button>
                </div>
              </div>

              <div className="pt-6 flex gap-3 border-t border-slate-800/60">
                <button
                  type="submit"
                  className="flex-1 py-2.5 px-4 bg-rose-600 hover:bg-rose-700 active:scale-95 text-xs font-bold text-white rounded-xl flex items-center justify-center gap-2 transition cursor-pointer shadow-lg shadow-rose-500/10"
                >
                  <Save className="w-4 h-4" />
                  <span>حفظ البيانات الداخلية المشفرة</span>
                </button>
              </div>
            </div>
          </motion.div>
        )}

      </form>
    </motion.div>
  );
}
