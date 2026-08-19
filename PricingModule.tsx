/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { 
  Calculator, Box, DollarSign, Layers, Printer, RefreshCw, 
  Plus, Scale, FileText, AlertCircle, HelpCircle, Info, Sparkles
} from 'lucide-react';
import { factoryConfig } from '../config/factoryConfig';
import { companyProfile } from '../config/companyProfile';
import { KnowledgeService } from '../services/knowledgeService';

// ==========================================
// CORE COMPUTATION FUNCTIONS
// ==========================================
import {
  calculateCost,
  calculateSellingPrice,
  calculateStandardMethod
} from '../utils/pricingEngine';

interface PricingModuleProps {
  userRole: string;
  settings?: any;
}

export default function PricingModule({ userRole, settings }: PricingModuleProps) {
  // Shared geometric states
  const [length, setLength] = useState<string>('40');
  const [width, setWidth] = useState<string>('30');
  const [height, setHeight] = useState<string>('20');
  const [kiloPrice, setKiloPrice] = useState<string>('55');
  const [quantity, setQuantity] = useState<string>('1000');
  const [markup, setMarkup] = useState<string>('1.00');

  // Standard Method specific states
  const [standardWeights, setStandardWeights] = useState<number[]>([350, 600, 900]);
  const [selectedStandardWeight, setSelectedStandardWeight] = useState<number>(350);
  const [layersCount, setLayersCount] = useState<number>(3); // 3, 5, 7
  const [faceType, setFaceType] = useState<string>('مانيلا'); // مانيلا, دوبلكس

  // Pricing Add-ons state
  const [hasCellophane, setHasCellophane] = useState<boolean>(false); // سلوفان خارجي (افتراضي: غير محدد)

  // Custom weight creation
  const [newWeightInput, setNewWeightInput] = useState<string>('');

  // Results State
  const [calculatedResults, setCalculatedResults] = useState<any | null>(null);
  const [errorMsg, setErrorMsg] = useState<string>('');

  // Active validation state
  const isValid = () => {
    const L = parseFloat(length);
    const W = parseFloat(width);
    const H = parseFloat(height);
    const P = parseFloat(kiloPrice);
    const Q = parseInt(quantity);
    const M = parseFloat(markup);

    return (
      !isNaN(L) && L > 0 &&
      !isNaN(W) && W > 0 &&
      !isNaN(H) && H > 0 &&
      !isNaN(P) && P >= 0 &&
      !isNaN(Q) && Q > 0 &&
      !isNaN(M) && M >= 0
    );
  };

  // Perform active calculations
  const handleCalculate = () => {
    setErrorMsg('');
    if (!isValid()) {
      setErrorMsg('الرجاء التأكد من ملء جميع الحقول بقيم صحيحة وأكبر من الصفر قبل البدء.');
      setCalculatedResults(null);
      return;
    }

    const L = parseFloat(length);
    const W = parseFloat(width);
    const H = parseFloat(height);
    const P = parseFloat(kiloPrice);
    const Q = parseInt(quantity);
    const M = parseFloat(markup);

    // Get active pricing settings to compute percentages dynamically
    let activeSettings: any = null;
    try {
      const saved = localStorage.getItem('erp_pricing_settings_v1');
      activeSettings = settings || (saved ? JSON.parse(saved) : null);
    } catch (e) {
      console.error(e);
    }
    const pricingSettings = KnowledgeService.getPricingSettings(activeSettings);

    const res = calculateStandardMethod(
      L, W, H,
      selectedStandardWeight,
      P, Q,
      M,
      layersCount,
      faceType,
      pricingSettings.laborPercent,
      pricingSettings.profitPercent
    );

    let finalSellingPrice = res.sellingPrice;
    if (hasCellophane) {
      finalSellingPrice += pricingSettings.cellophanePrice;
    }
    const finalThousandPrice = finalSellingPrice * 1000;
    const finalTotalOrderPrice = finalSellingPrice * Q;

    setCalculatedResults({
      ...res,
      sellingPrice: finalSellingPrice,
      thousandPrice: finalThousandPrice,
      totalOrderPrice: finalTotalOrderPrice,
      hasCellophane,
      cellophanePrice: pricingSettings.cellophanePrice,
      mode: 'standard',
      layerWeight: selectedStandardWeight,
      laborPercent: pricingSettings.laborPercent,
      profitPercent: pricingSettings.profitPercent
    });
  };

  // Dynamic Markup auto-calculation from active ERP settings
  useEffect(() => {
    const L = parseFloat(length);
    const W = parseFloat(width);
    const H = parseFloat(height);
    const P = parseFloat(kiloPrice);

    if (!isNaN(L) && L > 0 && !isNaN(W) && W > 0 && !isNaN(H) && H > 0 && !isNaN(P) && P >= 0) {
      const boxWidthCm = W + H + 3;
      const boxLengthCm = ((L + W) * 2) + 3;
      const boxWidthM = boxWidthCm / 100;
      const boxLengthM = boxLengthCm / 100;
      const unfoldedAreaM2 = boxWidthM * boxLengthM;
      const paperWeightKg = selectedStandardWeight / 1000;
      const boxCost = unfoldedAreaM2 * paperWeightKg * P;

      let activeSettings: any = null;
      try {
        const saved = localStorage.getItem('erp_pricing_settings_v1');
        activeSettings = settings || (saved ? JSON.parse(saved) : null);
      } catch (e) {
        console.error(e);
      }
      
      const prSettings = KnowledgeService.getPricingSettings(activeSettings);
      const laborCost = boxCost * (prSettings.laborPercent / 100);
      const profitAmount = (boxCost + laborCost) * (prSettings.profitPercent / 100);
      const calculatedMarkup = laborCost + profitAmount;
      
      setMarkup(calculatedMarkup.toFixed(2));
    }
  }, [length, width, height, kiloPrice, selectedStandardWeight, settings]);

  // Auto-run calculation on any state change for real-time responsiveness
  useEffect(() => {
    if (isValid()) {
      handleCalculate();
    } else {
      setCalculatedResults(null);
    }
  }, [
    length, width, height, kiloPrice, quantity, markup, 
    selectedStandardWeight, layersCount, faceType, hasCellophane, settings
  ]);

  // Handle Layer weight default updates according to layersCount
  useEffect(() => {
    if (layersCount === 3) {
      setSelectedStandardWeight(350);
    } else if (layersCount === 5) {
      setSelectedStandardWeight(600);
    } else if (layersCount === 7) {
      setSelectedStandardWeight(900);
    }
  }, [layersCount]);

  // Handle price per kg loading according to outer faceType (Duplex vs Standard Face [Manila, Kraft, Flute])
  useEffect(() => {
    let pricePerTon = factoryConfig.pricing.tonPriceManila;
    try {
      const saved = localStorage.getItem('erp_pricing_settings_v1');
      const activeSettings = settings || (saved ? JSON.parse(saved) : null);
      const pricingSettings = KnowledgeService.getPricingSettings(activeSettings);
      
      const normalizedFace = String(faceType || '').toLowerCase();
      if (normalizedFace.includes('دوبلكس') || normalizedFace.includes('duplex')) {
        pricePerTon = pricingSettings.tonPriceDuplex;
      } else {
        // Manila, Kraft, Flute all use Standard Face Price (tonPriceManila)
        pricePerTon = pricingSettings.tonPriceManila;
      }
    } catch (e) {
      console.error('Error loading pricing settings:', e);
      const normalizedFace = String(faceType || '').toLowerCase();
      if (normalizedFace.includes('دوبلكس') || normalizedFace.includes('duplex')) {
        pricePerTon = factoryConfig.pricing.tonPriceDuplex;
      } else {
        pricePerTon = factoryConfig.pricing.tonPriceManila;
      }
    }
    setKiloPrice(String(pricePerTon / 1000));
  }, [faceType, settings]);

  // Reset inputs to original state
  const handleReset = () => {
    setLength('40');
    setWidth('30');
    setHeight('20');
    setQuantity('1000');
    setSelectedStandardWeight(350);
    setLayersCount(3);
    setFaceType('مانيلا');
    setErrorMsg('');
    setCalculatedResults(null);
    
    // Load default price based on Manila outer face
    let pricePerTon = factoryConfig.pricing.tonPriceManila;
    try {
      const saved = localStorage.getItem('erp_pricing_settings_v1');
      const activeSettings = settings || (saved ? JSON.parse(saved) : null);
      const pricingSettings = KnowledgeService.getPricingSettings(activeSettings);
      pricePerTon = pricingSettings.tonPriceManila;
    } catch (e) {
      console.error(e);
    }
    setKiloPrice(String(pricePerTon / 1000));
  };

  // Add new layer weight to lists dynamically
  const addNewWeight = () => {
    const val = parseInt(newWeightInput);
    if (isNaN(val) || val <= 0) {
      alert('الرجاء إدخال وزن صحيح بالجرام');
      return;
    }

    if (!standardWeights.includes(val)) {
      const updated = [...standardWeights, val].sort((a, b) => a - b);
      setStandardWeights(updated);
    }
    setSelectedStandardWeight(val);
    setNewWeightInput('');
  };

  // Get active sales policies & pricing settings for information display
  let activeSettings: any = null;
  try {
    const saved = localStorage.getItem('erp_pricing_settings_v1');
    activeSettings = settings || (saved ? JSON.parse(saved) : null);
  } catch (e) {}
  const policies = KnowledgeService.getSalesPolicies(activeSettings);
  const activePricingSettings = KnowledgeService.getPricingSettings(activeSettings);
  const cellophanePriceVal = activePricingSettings.cellophanePrice || 3;

  return (
    <div className="space-y-6 max-w-7xl mx-auto p-4 md:p-6" id="pricing-module-root">
      
      {/* Printable Invoice wrapper (hidden on screen, visible only on print) */}
      <div className="hidden print:block text-slate-900 bg-white p-8 space-y-6 font-sans dir-rtl text-right" style={{ direction: 'rtl' }}>
        <div className="flex justify-between items-center border-b pb-4 border-slate-300">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">{companyProfile.name}</h1>
            <p className="text-xs text-slate-500 mt-1">قسم المبيعات وعروض الأسعار الفورية</p>
          </div>
          <div className="text-left">
            <span className="text-xs text-slate-600 block">التاريخ: {new Date().toLocaleDateString('ar-EG')}</span>
            <span className="text-xs text-slate-600 block">رقم العرض: Q-{Math.floor(100000 + Math.random() * 900000)}</span>
          </div>
        </div>

        <div className="my-6">
          <p className="font-bold text-sm text-slate-800">السادة شركة / ............................................................................................... الموقرين</p>
          <p className="text-xs text-slate-600 mt-1">بناءً على طلبكم الكريم، يسعدنا أن نتقدم لكم بعرض السعر الفوري التالي لتوريد الكرتون وفقاً للمواصفات الحالية:</p>
        </div>

        <table className="w-full text-xs text-right border-collapse border border-slate-300 my-4">
          <thead>
            <tr className="bg-slate-100 text-slate-800">
              <th className="border border-slate-300 p-2">البند / المواصفات</th>
              <th className="border border-slate-300 p-2 text-center">القيم المدرجة</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td className="border border-slate-300 p-2 font-bold">طريقة التسعير المستخدمة</td>
              <td className="border border-slate-300 p-2 text-center">
                طريقة الفردة الاحترافية المعتمدة
              </td>
            </tr>
            <tr>
              <td className="border border-slate-300 p-2 font-bold">الأبعاد الأساسية (الطول × العرض × الارتفاع)</td>
              <td className="border border-slate-300 p-2 text-center font-mono">{length} × {width} × {height} سم</td>
            </tr>
            <tr>
              <td className="border border-slate-300 p-2 font-bold">وزن الطبقات المعتمد</td>
              <td className="border border-slate-300 p-2 text-center font-mono">
                {selectedStandardWeight} جرام/م²
              </td>
            </tr>
            <tr>
              <td className="border border-slate-300 p-2 font-bold">عدد الطبقات الأساسية</td>
              <td className="border border-slate-300 p-2 text-center font-mono">{layersCount} طبقات</td>
            </tr>
            <tr>
              <td className="border border-slate-300 p-2 font-bold">نوع خامة الوجه خارجي</td>
              <td className="border border-slate-300 p-2 text-center">{faceType}</td>
            </tr>
            <tr>
              <td className="border border-slate-300 p-2 font-bold text-slate-800 bg-slate-50">تكلفة الكرتونة الأساسية (صافي)</td>
              <td className="border border-slate-300 p-2 text-center font-mono text-slate-800 bg-slate-50 font-bold">{calculatedResults?.boxCost.toFixed(2)} جنيه</td>
            </tr>
            <tr>
              <td className="border border-slate-300 p-2 font-bold text-slate-800">هامش الربح والتشغيل المضاف</td>
              <td className="border border-slate-300 p-2 text-center font-mono text-slate-800">{Number(markup).toFixed(2)} جنيه</td>
            </tr>
            {calculatedResults?.hasCellophane && (
              <tr className="bg-amber-50/60">
                <td className="border border-slate-300 p-2 font-bold text-amber-900">إضافة سلوفان خارجي (Pricing Add-on)</td>
                <td className="border border-slate-300 p-2 text-center font-mono text-amber-900 font-bold">+{calculatedResults.cellophanePrice.toFixed(2)} جنيه / كرتونة</td>
              </tr>
            )}
            <tr className="bg-slate-50 text-emerald-900 font-extrabold text-sm">
              <td className="border border-slate-300 p-2 font-black">سعر بيع الكرتونة النهائي</td>
              <td className="border border-slate-300 p-2 text-center font-mono">{calculatedResults?.sellingPrice.toFixed(2)} جنيه</td>
            </tr>
            <tr>
              <td className="border border-slate-300 p-2 font-bold text-slate-800">سعر الألف كرتونة</td>
              <td className="border border-slate-300 p-2 text-center font-mono text-slate-800 font-bold">{calculatedResults?.thousandPrice.toLocaleString(undefined, {minimumFractionDigits: 2, maximumFractionDigits: 2})} جنيه</td>
            </tr>
            <tr className="bg-slate-100 text-slate-900 font-black text-sm">
              <td className="border border-slate-300 p-2">إجمالي قيمة الطلب للكمية ({quantity} كرتونة)</td>
              <td className="border border-slate-300 p-2 text-center font-mono">{calculatedResults?.totalOrderPrice.toLocaleString(undefined, {minimumFractionDigits: 2, maximumFractionDigits: 2})} جنيه</td>
            </tr>
          </tbody>
        </table>

        <div className="mt-10 pt-4 border-t border-slate-200 text-xs text-slate-500 space-y-1">
          <p>* الأسعار أعلاه خاضعة للتحديث الفوري طبقاً لتغيرات أسعار البورصة للورق الخام ونسب التشغيل.</p>
          <p>* فترة صلاحية عرض السعر هي 7 أيام فقط من تاريخ الإصدار.</p>
        </div>

        <div className="mt-12 flex justify-between items-center text-xs">
          <div>
            <p className="font-bold">مُعِد عرض السعر:</p>
            <p className="mt-6">.....................................................</p>
          </div>
          <div className="text-left">
            <p className="font-bold">اعتماد إدارة المبيعات:</p>
            <p className="mt-6">.....................................................</p>
          </div>
        </div>
      </div>

      {/* Screen Interface */}
      <div className="print:hidden space-y-6">
        
        {/* Top Header Card */}
        <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 relative overflow-hidden" id="pricing-header-card">
          <div className="absolute top-0 right-0 w-64 h-64 bg-emerald-500/5 rounded-full blur-3xl -z-10" />
          <div className="absolute bottom-0 left-1/3 w-72 h-72 bg-amber-500/5 rounded-full blur-3xl -z-10" />
          
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-2xl bg-emerald-500/10 flex items-center justify-center border border-emerald-500/20 text-emerald-400">
                <Calculator className="w-6 h-6" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-white flex items-center gap-2">
                  مُدير التسعير الاحترافي
                  <span className="px-2 py-0.5 text-[10px] font-medium bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 rounded-full">معتمد ERP</span>
                </h1>
                <p className="text-xs text-slate-400 mt-1">نظام حساب تكاليف الإنتاج وتسعير الكرتون المضلع بدقة متناهية وفق متغيرات المصنع المعتمدة لطبقة الفردة</p>
              </div>
            </div>
            
            {/* Action controls for reset / print */}
            <div className="flex items-center gap-2">
              <button
                onClick={handleReset}
                type="button"
                className="px-4 py-2 bg-slate-800 hover:bg-slate-750 text-slate-300 text-xs font-semibold rounded-xl transition flex items-center gap-2 border border-slate-700 cursor-pointer"
                title="إعادة تعيين كافة البيانات للمصنع"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>إعادة تعيين</span>
              </button>
              
              <button
                onClick={() => window.print()}
                type="button"
                className="px-4 py-2 bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-bold rounded-xl transition flex items-center gap-1.5 cursor-pointer shadow-lg shadow-emerald-500/10"
                disabled={!calculatedResults}
              >
                <Printer className="w-3.5 h-3.5" />
                <span>طباعة عرض سعر</span>
              </button>
            </div>
          </div>
        </div>

        {/* Info Banner indicating standard method is now the only active method */}
        <div className="bg-emerald-500/5 border border-emerald-500/10 p-4 rounded-2xl flex items-start gap-3 text-emerald-400" id="pricing-banner-info">
          <Info className="w-5 h-5 flex-shrink-0 mt-0.5" />
          <div className="text-xs leading-relaxed">
            <span className="font-bold block text-white mb-0.5">الطريقة القياسية المعتمدة (طريقة مساحة الفردة الكلية)</span>
            تم تثبيت "طريقة الفردة الاحترافية" كطريقة وحيدة معتمدة للتسعير بدلاً من طريقة فرخ المصنع الإنتاجية، وذلك لضمان أقصى درجات العدالة والدقة البرمجية في حساب تكاليف الخامات والهالك والتشغيل والربحية بالتكامل المباشر مع لوحة تحكم إعدادات المصنع.
          </div>
        </div>

        {/* Main Content Workspace Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          
          {/* LEFT: Inputs Form (Column span 7) */}
          <div className="lg:col-span-7 space-y-6">
            <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 space-y-6">
              
              <div className="flex items-center gap-2 border-b border-slate-800 pb-3">
                <Box className="w-5 h-5 text-emerald-400" />
                <span className="text-sm font-bold text-white">مدخلات أبعاد ومواصفات الكرتونة</span>
              </div>

              {/* Geometric Core Dimensions Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-400 mb-1.5">الطول (سم)</label>
                  <div className="relative">
                    <input
                      type="number"
                      value={length}
                      onChange={(e) => setLength(e.target.value)}
                      placeholder="سم"
                      min="1"
                      className="w-full bg-slate-950 text-white font-mono text-sm px-4 py-3 rounded-xl border border-slate-800 focus:border-emerald-500/50 focus:ring-1 focus:ring-emerald-500/20 focus:outline-none transition text-left"
                    />
                    <span className="absolute left-3 top-3.5 text-[10px] text-slate-600 font-mono">L</span>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-400 mb-1.5">العرض (سم)</label>
                  <div className="relative">
                    <input
                      type="number"
                      value={width}
                      onChange={(e) => setWidth(e.target.value)}
                      placeholder="سم"
                      min="1"
                      className="w-full bg-slate-950 text-white font-mono text-sm px-4 py-3 rounded-xl border border-slate-800 focus:border-emerald-500/50 focus:ring-1 focus:ring-emerald-500/20 focus:outline-none transition text-left"
                    />
                    <span className="absolute left-3 top-3.5 text-[10px] text-slate-600 font-mono">W</span>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-400 mb-1.5">الارتفاع (سم)</label>
                  <div className="relative">
                    <input
                      type="number"
                      value={height}
                      onChange={(e) => setHeight(e.target.value)}
                      placeholder="سم"
                      min="1"
                      className="w-full bg-slate-950 text-white font-mono text-sm px-4 py-3 rounded-xl border border-slate-800 focus:border-emerald-500/50 focus:ring-1 focus:ring-emerald-500/20 focus:outline-none transition text-left"
                    />
                    <span className="absolute left-3 top-3.5 text-[10px] text-slate-600 font-mono">H</span>
                  </div>
                </div>
              </div>

              {/* Standard Method Inputs */}
              <div className="space-y-4" id="standard-inputs-container">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  {/* Number of layers */}
                  <div>
                    <label className="block text-xs font-semibold text-slate-400 mb-1.5">عدد الطبقات</label>
                    <select
                      value={layersCount}
                      onChange={(e) => setLayersCount(Number(e.target.value))}
                      className="w-full bg-slate-950 text-white text-sm px-4 py-3 rounded-xl border border-slate-800 focus:border-emerald-500/50 focus:ring-1 focus:outline-none transition text-right"
                    >
                      <option value={3}>3 طبقات</option>
                      <option value={5}>5 طبقات</option>
                      <option value={7}>7 طبقات</option>
                    </select>
                  </div>

                  {/* Face type */}
                  <div>
                    <label className="block text-xs font-semibold text-slate-400 mb-1.5">نوع الوجه الخارجي</label>
                    <select
                      value={faceType}
                      onChange={(e) => setFaceType(e.target.value)}
                      className="w-full bg-slate-950 text-white text-sm px-4 py-3 rounded-xl border border-slate-800 focus:border-emerald-500/50 focus:ring-1 focus:outline-none transition text-right"
                    >
                      <option value="دوبلكس">دوبلكس (Duplex)</option>
                      <option value="مانيلا">مانيلا (Manila)</option>
                      <option value="كرافت">كرافت (Kraft)</option>
                      <option value="فلوت">فلوت (Flute)</option>
                    </select>
                  </div>

                  {/* Layer weight with selection update */}
                  <div>
                    <label className="block text-xs font-semibold text-slate-400 mb-1.5">وزن الطبقات المعتمد (جرام/م²)</label>
                    <select
                      value={selectedStandardWeight}
                      onChange={(e) => setSelectedStandardWeight(Number(e.target.value))}
                      className="w-full bg-slate-950 text-white font-mono text-sm px-4 py-3 rounded-xl border border-slate-800 focus:border-emerald-500/50 focus:ring-1 focus:outline-none transition text-right"
                    >
                      {standardWeights.map((w) => (
                        <option key={w} value={w}>
                          {w} جرام/م²
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>

              {/* Dynamic Weight Addition Input */}
              <div className="bg-slate-950/60 p-4 rounded-2xl border border-slate-850 space-y-3">
                <div className="flex items-center gap-1.5 text-slate-300">
                  <Plus className="w-4 h-4 text-emerald-400" />
                  <span className="text-xs font-bold">إضافة وزن طبقات جديد للخيارات مستقبلاً:</span>
                </div>
                <div className="flex gap-2">
                  <input
                    type="number"
                    value={newWeightInput}
                    onChange={(e) => setNewWeightInput(e.target.value)}
                    placeholder="مثال: 450 جرام"
                    className="flex-1 bg-slate-900 text-white font-mono text-xs px-3 py-2.5 rounded-xl border border-slate-800 focus:outline-none focus:border-emerald-500/40 text-left"
                  />
                  <button
                    type="button"
                    onClick={addNewWeight}
                    className="px-4 py-2 bg-slate-800 hover:bg-slate-750 text-emerald-400 hover:text-emerald-300 text-xs font-bold rounded-xl border border-slate-700 transition cursor-pointer"
                  >
                    إضافة للقائمة
                  </button>
                </div>
              </div>

              {/* Price & Quantity shared inputs */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 border-t border-slate-800/80 pt-4">
                <div>
                  <div className="flex justify-between items-center mb-1.5">
                    <label className="block text-xs font-semibold text-slate-400">سعر الكيلو (جنيه مصري)</label>
                    <span className="text-[10px] text-emerald-400 font-semibold bg-emerald-500/10 px-2 py-0.5 rounded-full">يقرأ من الـ ERP</span>
                  </div>
                  <div className="relative">
                    <input
                      type="number"
                      value={kiloPrice}
                      onChange={(e) => setKiloPrice(e.target.value)}
                      placeholder="جنيه للكيلو"
                      min="0.01"
                      className="w-full bg-slate-950 text-white font-mono text-sm px-4 py-3 rounded-xl border border-slate-800 focus:border-emerald-500/50 focus:ring-1 focus:ring-emerald-500/20 focus:outline-none transition text-left"
                    />
                    <span className="absolute left-3 top-3 text-[10px] text-slate-500 font-bold">ج/كجم</span>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-400 mb-1.5">كمية الكرتون المطلوبة</label>
                  <div className="relative">
                    <input
                      type="number"
                      value={quantity}
                      onChange={(e) => setQuantity(e.target.value)}
                      placeholder="مثال: 1000 كرتونة"
                      min="1"
                      className="w-full bg-slate-950 text-white font-mono text-sm px-4 py-3 rounded-xl border border-slate-800 focus:border-emerald-500/50 focus:ring-1 focus:ring-emerald-500/20 focus:outline-none transition text-left"
                    />
                    <span className="absolute left-3 top-3 text-[10px] text-slate-500 font-bold">كرتونة</span>
                  </div>
                </div>
              </div>

              {/* Dynamic Markup (الزيادة) Slider & Input block */}
              <div className="bg-emerald-500/[0.02] border border-emerald-500/10 p-5 rounded-2xl space-y-3">
                <div className="flex justify-between items-center">
                  <div className="flex items-center gap-2">
                    <DollarSign className="w-4 h-4 text-emerald-400" />
                    <span className="text-xs font-bold text-slate-200">الزيادة المضافة لسعر البيع (جنيه / كرتونة)</span>
                  </div>
                  <span className="text-[10px] text-emerald-400 font-bold bg-emerald-500/10 px-2 py-0.5 rounded-full">محسوب تلقائياً من الـ ERP</span>
                </div>
                <div className="flex items-center gap-4">
                  <input
                    type="range"
                    min="0"
                    max="15"
                    step="0.05"
                    value={markup}
                    onChange={(e) => setMarkup(e.target.value)}
                    className="flex-1 accent-emerald-500 cursor-pointer"
                  />
                  <div className="w-24 relative">
                    <input
                      type="number"
                      step="0.01"
                      value={markup}
                      onChange={(e) => setMarkup(e.target.value)}
                      className="w-full bg-slate-950 text-white font-mono text-xs px-3 py-2 rounded-lg border border-slate-800 text-center focus:outline-none focus:border-emerald-500"
                    />
                    <span className="absolute left-1.5 top-2 text-[10px] text-slate-600">جنيه</span>
                  </div>
                </div>
                <p className="text-[10px] text-slate-500">
                  * يتم حساب هذه القيمة تلقائياً بناءً على نسبة التشغيل المعتمدة ({calculatedResults?.laborPercent || 10}%) ونسبة الربح المستهدفة ({calculatedResults?.profitPercent || 15}%) المحددة حالياً في إعدادات التسعير، ويمكنك تعديلها يدوياً حسب الرغبة.
                </p>
              </div>

              {/* Pricing Add-ons Section */}
              <div className="bg-slate-950/60 p-4 rounded-2xl border border-slate-800 space-y-3" id="pricing-addons-container">
                <div className="flex items-center justify-between border-b border-slate-800/80 pb-2.5">
                  <div className="flex items-center gap-2 text-slate-200">
                    <Sparkles className="w-4 h-4 text-amber-400" />
                    <span className="text-xs font-bold text-slate-200">الإضافات والخدمات (Pricing Add-ons)</span>
                  </div>
                  <span className="text-[10px] text-amber-400 font-semibold bg-amber-500/10 px-2.5 py-0.5 rounded-full border border-amber-500/20">تضاف لسعر الكرتونة النهائي</span>
                </div>

                <div className="flex items-center justify-between p-3.5 bg-slate-900/60 rounded-xl border border-slate-800 hover:border-amber-500/40 transition">
                  <label className="flex items-center gap-3 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      id="cellophane-checkbox"
                      checked={hasCellophane}
                      onChange={(e) => setHasCellophane(e.target.checked)}
                      className="w-4.5 h-4.5 rounded text-amber-500 bg-slate-950 border-slate-700 focus:ring-amber-500/20 focus:ring-offset-0 cursor-pointer accent-amber-500"
                    />
                    <div>
                      <span className="text-xs font-bold text-white block">سلوفان خارجي</span>
                      <span className="text-[10px] text-slate-400 block">إضافة طبقة سلوفان خارجية حامية للسطح الخارجي للكرتونة</span>
                    </div>
                  </label>
                  <span className={`text-xs font-mono font-bold px-3 py-1.5 rounded-lg border transition ${
                    hasCellophane 
                      ? 'bg-amber-500/20 text-amber-300 border-amber-500/40 shadow-sm shadow-amber-500/10' 
                      : 'bg-slate-950 text-slate-500 border-slate-800'
                  }`}>
                    +{cellophanePriceVal} جنيه / كرتونة
                  </span>
                </div>
              </div>

              {/* Action Trigger Buttons */}
              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={handleCalculate}
                  className="w-full px-6 py-3.5 bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-400 hover:to-teal-500 text-slate-950 text-sm font-black rounded-2xl transition shadow-lg shadow-emerald-500/10 flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Calculator className="w-4 h-4" />
                  احسب سعر البيع الفوري
                </button>
              </div>

              {errorMsg && (
                <div className="bg-rose-500/10 border border-rose-500/20 p-3 rounded-xl flex items-center gap-2 text-rose-400 text-xs">
                  <AlertCircle className="w-4 h-4 flex-shrink-0" />
                  <span>{errorMsg}</span>
                </div>
              )}

            </div>
          </div>

          {/* RIGHT: High-fidelity Results Panel (Column span 5) */}
          <div className="lg:col-span-5 space-y-6">
            
            {calculatedResults ? (
              <motion.div
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3 }}
                className="bg-slate-900 border border-slate-800 rounded-3xl p-6 space-y-6 relative overflow-hidden"
                id="pricing-results-panel"
              >
                <div className="absolute top-0 left-0 w-32 h-32 bg-emerald-500/5 rounded-full blur-2xl" />
                
                <div className="flex justify-between items-center border-b border-slate-800 pb-3">
                  <div className="flex items-center gap-2">
                    <Scale className="w-5 h-5 text-emerald-400" />
                    <span className="text-sm font-bold text-white">بطاقة النتائج الرسمية المعتمدة</span>
                  </div>
                  <span className="px-2.5 py-1 text-[10px] font-mono font-bold bg-slate-950 text-amber-400 border border-slate-800 rounded-lg">
                    طريقة الفردة المعتمدة
                  </span>
                </div>

                {/* Selling Price Huge Metrics */}
                <div className="bg-slate-950 p-6 rounded-2xl border border-slate-850 text-center space-y-2 relative">
                  <span className="block text-[11px] text-slate-400 font-semibold uppercase tracking-wider">سعر البيع النهائي للكرتونة</span>
                  <div className="text-4xl font-black text-emerald-400 font-mono tracking-tight">
                    {calculatedResults.sellingPrice.toFixed(2)}
                    <span className="text-base text-slate-300 font-bold mr-1.5">جنيه</span>
                  </div>
                  <div className="text-[10px] text-slate-500 flex flex-wrap justify-center gap-x-3 gap-y-1">
                    <span>تكلفة الخامة: {calculatedResults.boxCost.toFixed(2)} جنيه</span>
                    <span>•</span>
                    <span>الزيادة المضافة: {Number(calculatedResults.markup).toFixed(2)} جنيه</span>
                    {calculatedResults.hasCellophane && (
                      <>
                        <span>•</span>
                        <span className="text-amber-400 font-bold">سلوفان خارجي: +{calculatedResults.cellophanePrice.toFixed(2)} جنيه</span>
                      </>
                    )}
                  </div>
                </div>

                {/* Sub-results metrics grid */}
                <div className="grid grid-cols-2 gap-4">
                  <div className="bg-slate-950/70 p-4 rounded-xl border border-slate-850">
                    <span className="block text-[10px] text-slate-400 mb-1">سعر الألف كرتونة</span>
                    <span className="font-mono text-base font-bold text-white">
                      {calculatedResults.thousandPrice.toLocaleString(undefined, {minimumFractionDigits: 2, maximumFractionDigits: 2})}
                      <span className="text-[10px] text-slate-400 mr-1">جنيه</span>
                    </span>
                  </div>

                  <div className="bg-slate-950/70 p-4 rounded-xl border border-slate-850">
                    <span className="block text-[10px] text-slate-400 mb-1">إجمالي قيمة الدفعة</span>
                    <span className="font-mono text-base font-bold text-amber-400">
                      {calculatedResults.totalOrderPrice.toLocaleString(undefined, {minimumFractionDigits: 2, maximumFractionDigits: 2})}
                      <span className="text-[10px] text-slate-400 mr-1">جنيه</span>
                    </span>
                  </div>
                </div>

                {/* Dimensions specifications list */}
                <div className="space-y-3 bg-slate-950/40 p-4 rounded-2xl border border-slate-850/60">
                  <span className="block text-xs font-bold text-slate-300 border-b border-slate-800 pb-1.5">المواصفات الهندسية للفردة والمقاسات</span>
                  
                  <div className="space-y-2 text-xs">
                    <div className="flex justify-between items-center">
                      <span className="text-slate-400">عرض الكرتونة المسطح (W + H + 3):</span>
                      <span className="font-mono text-white font-semibold">{calculatedResults.boxWidthCm} سم</span>
                    </div>

                    <div className="flex justify-between items-center">
                      <span className="text-slate-400">طول الكرتونة المسطح ((L + W) * 2 + 3):</span>
                      <span className="font-mono text-white font-semibold">{calculatedResults.boxLengthCm} سم</span>
                    </div>

                    <div className="flex justify-between items-center">
                      <span className="text-slate-400">مساحة الفردة الكلية:</span>
                      <span className="font-mono text-emerald-400 font-bold">{calculatedResults.unfoldedAreaM2?.toFixed(3)} م²</span>
                    </div>

                    <div className="flex justify-between items-center">
                      <span className="text-slate-400">وزن الكرتونة المقدر:</span>
                      <span className="font-mono text-amber-400 font-bold">{(calculatedResults.unfoldedAreaM2 * selectedStandardWeight / 1000).toFixed(3)} كجم</span>
                    </div>
                  </div>
                </div>

                {/* Active policies and terms card */}
                <div className="space-y-3 bg-slate-950/30 p-4 rounded-2xl border border-slate-850/40 text-xs">
                  <span className="block text-xs font-bold text-slate-300 border-b border-slate-800 pb-1.5">الالتزامات والسياسات التجارية والإنتاجية للـ ERP</span>
                  
                  <div className="space-y-2">
                    <div className="flex justify-between items-center">
                      <span className="text-slate-400">الحد الأدنى للطلب (MOQ):</span>
                      <span className="text-white font-semibold">{policies.minimumOrder.standardCustomMin} كرتونة</span>
                    </div>
                    
                    <div className="flex justify-between items-center">
                      <span className="text-slate-400">العربون المستحق (العملاء الجدد):</span>
                      <span className="text-amber-400 font-bold">{policies.deposit.newCustomerPercent}%</span>
                    </div>

                    <div className="flex justify-between items-center">
                      <span className="text-slate-400">زمن التصنيع والإنتاج بالصالة:</span>
                      <span className="text-white font-semibold">{policies.delivery.standardProductionDays}</span>
                    </div>

                    <div className="flex justify-between items-center">
                      <span className="text-slate-400">توصيل مجاني عند تجاوز طلب:</span>
                      <span className="text-emerald-400 font-semibold">{policies.shipping.freeShippingThreshold} كرتونة</span>
                    </div>
                  </div>
                </div>

                {/* Printable alert box */}
                <div className="bg-slate-950 p-4.5 rounded-xl border border-slate-850 flex items-start gap-2.5">
                  <FileText className="w-4 h-4 text-emerald-400 mt-0.5 flex-shrink-0" />
                  <div className="text-[10px] text-slate-400 space-y-1">
                    <p className="font-bold text-slate-300">جاهز للطباعة وتصدير عروض الأسعار</p>
                    <p>انقر على "طباعة عرض سعر" في الأعلى لإخراج المقايسة الحالية كعرض سعر رسمي جاهز للإمضاء والتسليم للعميل مباشرة.</p>
                  </div>
                </div>

              </motion.div>
            ) : (
              // Empty fallback prompt
              <div className="bg-slate-900 border border-slate-800 rounded-3xl p-10 text-center space-y-4" id="pricing-results-empty">
                <div className="w-16 h-16 rounded-2xl bg-slate-950 border border-slate-800 flex items-center justify-center text-slate-500 mx-auto">
                  <HelpCircle className="w-8 h-8" />
                </div>
                <div className="space-y-1 max-w-xs mx-auto">
                  <h3 className="text-sm font-bold text-slate-200">بانتظار المدخلات</h3>
                  <p className="text-xs text-slate-500">الرجاء إدخال أبعاد صحيحة للطول والعرض والارتفاع وباقي الحقول لعرض تفاصيل الأسعار والفرخ مباشرة.</p>
                </div>
              </div>
            )}

          </div>

        </div>

      </div>

    </div>
  );
}
