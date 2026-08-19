/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { motion } from 'motion/react';
import { Factory, Sparkles, Building2, MapPin, Phone, ShieldCheck, ArrowLeft, Image as ImageIcon } from 'lucide-react';

interface FirstRunSetupProps {
  onComplete?: (newDb: any) => void;
  onInitialize?: (data: {
    factoryName: string;
    legalName?: string;
    address?: string;
    phone?: string;
    logo?: string;
  }) => Promise<void>;
}

export default function FirstRunSetup({ onComplete, onInitialize }: FirstRunSetupProps) {
  const [factoryName, setFactoryName] = useState('');
  const [legalName, setLegalName] = useState('');
  const [address, setAddress] = useState('');
  const [phone, setPhone] = useState('');
  const [logo, setLogo] = useState('');
  const [showOptionalFields, setShowOptionalFields] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    const trimmedName = factoryName.trim();
    if (!trimmedName) {
      setErrorMsg('يرجى إدخال اسم المصنع للمتابعة.');
      return;
    }

    setIsSubmitting(true);
    try {
      if (onInitialize) {
        await onInitialize({
          factoryName: trimmedName,
          legalName: legalName.trim() || undefined,
          address: address.trim() || undefined,
          phone: phone.trim() || undefined,
          logo: logo.trim() || undefined
        });
      } else {
        const response = await fetch('/api/erp/factory/init', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            factoryName: trimmedName,
            legalName: legalName.trim() || undefined,
            address: address.trim() || undefined,
            phone: phone.trim() || undefined,
            logo: logo.trim() || undefined
          })
        });

        if (!response.ok) {
          const errData = await response.json().catch(() => ({}));
          throw new Error(errData.error || 'فشلت عملية تهيئة المصنع في الخادم');
        }

        const data = await response.json();
        if (onComplete && data.database) {
          onComplete(data.database);
        }
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'حدث خطأ أثناء تهيئة المصنع، يرجى المحاولة مرة أخرى.');
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0f172a] text-slate-200 flex flex-col justify-between relative overflow-hidden font-sans select-none" dir="rtl">
      {/* Visual background accents */}
      <div className="absolute top-[-20%] left-[-10%] w-[50%] h-[50%] rounded-full bg-amber-500/10 blur-[120px]" />
      <div className="absolute bottom-[-20%] right-[-10%] w-[50%] h-[50%] rounded-full bg-blue-500/10 blur-[120px]" />

      {/* Grid Pattern */}
      <div className="absolute inset-0 bg-[linear-gradient(to_right,#1e293b_1px,transparent_1px),linear-gradient(to_bottom,#1e293b_1px,transparent_1px)] bg-[size:4rem_4rem] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_50%,#000_70%,transparent_100%)] opacity-20 pointer-events-none" />

      {/* Top Bar */}
      <header className="p-6 md:p-8 flex justify-between items-center border-b border-slate-700/50 bg-[#1e293b]/50 backdrop-blur-md relative z-10">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-amber-500 text-slate-950 rounded-xl shadow-lg flex items-center justify-center font-extrabold">
            <Factory className="w-7 h-7" />
          </div>
          <div>
            <h1 className="text-lg md:text-xl font-black tracking-tight text-white">
              نظام إدارة مصانع الكرتون والتغليف
            </h1>
            <p className="text-xs text-amber-400/90 font-mono tracking-wider">ENTERPRISE ERP MULTI-TENANT</p>
          </div>
        </div>

        <div className="bg-slate-900/60 border border-slate-700/50 rounded-xl px-4 py-1.5 flex items-center gap-2 shadow-sm text-xs text-slate-400">
          <ShieldCheck className="w-4 h-4 text-emerald-400" />
          <span>تهيئة المصنع الجديد (First-Run Setup)</span>
        </div>
      </header>

      {/* Main Container */}
      <main className="flex-1 flex flex-col items-center justify-center p-4 md:p-8 relative z-10 max-w-2xl mx-auto w-full">
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          className="w-full bg-[#1e293b]/80 border border-slate-700/60 rounded-3xl p-6 sm:p-10 shadow-2xl backdrop-blur-xl"
        >
          {/* Greeting Icon & Title */}
          <div className="text-center space-y-3 mb-8">
            <div className="inline-flex p-4 rounded-2xl bg-amber-500/10 border border-amber-500/20 text-amber-400 shadow-inner">
              <Sparkles className="w-8 h-8 animate-pulse" />
            </div>
            <h2 className="text-2xl sm:text-3xl font-black text-white">
              مرحبًا بك في نظام ERP
            </h2>
            <p className="text-sm text-slate-400 max-w-md mx-auto leading-relaxed">
              يرجى إدخال اسم المصنع لبدء إنشاء وتجهيز مساحة العمل المستقلة وقواعد البيانات التشغيلية.
            </p>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Required Factory Name Field */}
            <div className="space-y-2">
              <label htmlFor="factoryNameInput" className="block text-sm font-bold text-white flex items-center justify-between">
                <span>ما اسم المصنع؟ <span className="text-rose-400">*</span></span>
                <span className="text-[11px] text-amber-400/80 font-normal">مطلوب لإنشاء بيئة المصنع</span>
              </label>
              <div className="relative">
                <input
                  id="factoryNameInput"
                  type="text"
                  value={factoryName}
                  onChange={(e) => setFactoryName(e.target.value)}
                  placeholder="مثال: مصنع العبد للكرتون والتغليف"
                  disabled={isSubmitting}
                  autoFocus
                  required
                  className="w-full bg-slate-900/80 border-2 border-amber-500/40 focus:border-amber-500 rounded-2xl py-3.5 px-4 text-white text-base font-semibold placeholder:text-slate-500 focus:outline-none transition-all shadow-inner"
                />
                <Factory className="w-5 h-5 text-slate-500 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>
            </div>

            {/* Optional Fields Toggle */}
            <div>
              <button
                type="button"
                onClick={() => setShowOptionalFields(!showOptionalFields)}
                className="text-xs text-amber-400 hover:text-amber-300 font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <span>{showOptionalFields ? '− إخفاء البيانات الاختيارية' : '+ إضافة بيانات اختيارية (العنوان، الهاتف، الاسم القانوني)'}</span>
              </button>
            </div>

            {/* Optional Fields Accordion */}
            {showOptionalFields && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                className="space-y-4 pt-2 border-t border-slate-700/40"
              >
                {/* Legal Name */}
                <div className="space-y-1.5">
                  <label htmlFor="legalNameInput" className="block text-xs font-semibold text-slate-300">
                    الاسم التجاري / القانوني
                  </label>
                  <div className="relative">
                    <input
                      id="legalNameInput"
                      type="text"
                      value={legalName}
                      onChange={(e) => setLegalName(e.target.value)}
                      placeholder="الاسم المسجل بالسجل التجاري أو الضريبي"
                      disabled={isSubmitting}
                      className="w-full bg-slate-900/60 border border-slate-700 rounded-xl py-2.5 px-3.5 text-sm text-white placeholder:text-slate-600 focus:outline-none focus:border-amber-500 transition-all"
                    />
                    <Building2 className="w-4 h-4 text-slate-600 absolute left-3 top-1/2 -translate-y-1/2" />
                  </div>
                </div>

                {/* Address */}
                <div className="space-y-1.5">
                  <label htmlFor="addressInput" className="block text-xs font-semibold text-slate-300">
                    عنوان ومقر المصنع
                  </label>
                  <div className="relative">
                    <input
                      id="addressInput"
                      type="text"
                      value={address}
                      onChange={(e) => setAddress(e.target.value)}
                      placeholder="المنطقة الصناعية، المدينة، المحافظة"
                      disabled={isSubmitting}
                      className="w-full bg-slate-900/60 border border-slate-700 rounded-xl py-2.5 px-3.5 text-sm text-white placeholder:text-slate-600 focus:outline-none focus:border-amber-500 transition-all"
                    />
                    <MapPin className="w-4 h-4 text-slate-600 absolute left-3 top-1/2 -translate-y-1/2" />
                  </div>
                </div>

                {/* Phone */}
                <div className="space-y-1.5">
                  <label htmlFor="phoneInput" className="block text-xs font-semibold text-slate-300">
                    رقم الهاتف / الواتساب
                  </label>
                  <div className="relative">
                    <input
                      id="phoneInput"
                      type="text"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="مثال: +20 10 1234 5678"
                      disabled={isSubmitting}
                      className="w-full bg-slate-900/60 border border-slate-700 rounded-xl py-2.5 px-3.5 text-sm text-white placeholder:text-slate-600 focus:outline-none focus:border-amber-500 transition-all"
                    />
                    <Phone className="w-4 h-4 text-slate-600 absolute left-3 top-1/2 -translate-y-1/2" />
                  </div>
                </div>

                {/* Logo URL */}
                <div className="space-y-1.5">
                  <label htmlFor="logoInput" className="block text-xs font-semibold text-slate-300">
                    رابط الشعار (اختياري)
                  </label>
                  <div className="relative">
                    <input
                      id="logoInput"
                      type="text"
                      value={logo}
                      onChange={(e) => setLogo(e.target.value)}
                      placeholder="https://..."
                      disabled={isSubmitting}
                      className="w-full bg-slate-900/60 border border-slate-700 rounded-xl py-2.5 px-3.5 text-sm text-white placeholder:text-slate-600 focus:outline-none focus:border-amber-500 transition-all"
                    />
                    <ImageIcon className="w-4 h-4 text-slate-600 absolute left-3 top-1/2 -translate-y-1/2" />
                  </div>
                </div>
              </motion.div>
            )}

            {/* Error Message Display */}
            {errorMsg && (
              <div className="p-3 bg-rose-500/10 border border-rose-500/30 rounded-xl text-rose-400 text-xs font-bold text-center">
                {errorMsg}
              </div>
            )}

            {/* Submit Button */}
            <button
              id="initFactorySubmitBtn"
              type="submit"
              disabled={isSubmitting || !factoryName.trim()}
              className="w-full py-4 px-6 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 active:from-amber-600 active:to-amber-700 disabled:opacity-50 disabled:cursor-not-allowed text-slate-950 font-black text-base rounded-2xl shadow-xl shadow-amber-500/20 flex items-center justify-center gap-3 transition-all cursor-pointer"
            >
              {isSubmitting ? (
                <>
                  <div className="w-5 h-5 border-2 border-slate-950 border-t-transparent rounded-full animate-spin" />
                  <span>جاري تهيئة مساحة عمل المصنع الجديد...</span>
                </>
              ) : (
                <>
                  <span>تهيئة وتشغيل المصنع</span>
                  <ArrowLeft className="w-5 h-5" />
                </>
              )}
            </button>
          </form>
        </motion.div>
      </main>

      {/* Footer */}
      <footer className="p-6 text-center text-xs text-slate-500 border-t border-slate-800">
        نظام ERP الكرتون والتغليف • معزول ومخصص للمصانع المستقلة • م. عبدالله الحبال
      </footer>
    </div>
  );
}
