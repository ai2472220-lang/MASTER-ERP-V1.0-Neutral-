/**
 * ERPActions Module
 * Contains all interactions between the AI Sales Brain and the ERP system.
 * The ERP system is the single source of truth for all pricing, ordering, and specifications.
 */

import { factoryConfig } from '../config/factoryConfig';

import { calculateStandardMethod } from "../utils/pricingEngine";
import { KnowledgeService } from "./knowledgeService";


export interface PricingParams {
  length?: number;      // الطول بالسم
  width?: number;       // العرض بالسم
  height?: number;      // الارتفاع بالسم
  boxType?: "3-ply" | "5-ply" | "duplex" | string; // نوع الكرتون (3 طبقات، 5 طبقات، دوبلكس)
  quantity?: number;    // الكمية المطلوبة
  hasCellophane?: boolean; // سلوفان خارجي
  cellophane?: boolean;
  addOns?: Record<string, boolean>;
}

export interface PricingResult {
  success: boolean;
  pricePerUnit?: number;
  totalPrice?: number;
  currency?: string;
  estimatedDeliveryDays?: number;
  missingFields?: (keyof PricingParams)[];
  message?: string;
}

export const ERPActions = {
  /**
   * Requests an official price calculation from the ERP Pricing Engine.
   * Note: The AI assistant must NEVER calculate prices by itself. It must always
   * call this function to get the official quote.
   * If any required fields (length, width, height, boxType, quantity) are missing,
   * this will identify them so the AI can ask the customer for only the missing fields.
   */
  calculatePrice(params: PricingParams, settings?: any): PricingResult {
    const requiredFields: (keyof PricingParams)[] = ["length", "width", "height", "boxType", "quantity"];
    const missingFields = requiredFields.filter(field => params[field] === undefined || params[field] === null);

    if (missingFields.length > 0) {
      return {
        success: false,
        missingFields,
        message: "بعض البيانات المطلوبة لحساب السعر بدقة غير مكتملة.",
      };
    }

    try {
      // 1. Load settings (or default to ERP standard defaults)
      const savedSettings = KnowledgeService.getPricingSettings(settings);

      // 2. Parse boxType to extract layersCount & faceType & layerWeight
      let layersCount = 3;
      let faceType = "مانيلا";
      let layerWeight = 350;

      const bt = String(params.boxType || "").toLowerCase();
      
      if (bt.includes("5") || bt.includes("خمس") || bt.includes("five")) {
        layersCount = 5;
        layerWeight = 600;
      } else if (bt.includes("7") || bt.includes("سبع") || bt.includes("seven")) {
        layersCount = 7;
        layerWeight = 900;
      } else {
        layersCount = 3;
        layerWeight = 350;
      }

      if (bt.includes("دوبلكس") || bt.includes("duplex")) {
        faceType = "دوبلكس";
      } else if (bt.includes("كرافت") || bt.includes("kraft")) {
        faceType = "كرافت";
      } else if (bt.includes("فلوت") || bt.includes("flute")) {
        faceType = "فلوت";
      } else {
        faceType = "مانيلا";
      }

      // 3. Determine price per ton based on outer faceType and calculate kilo price
      let pricePerTon = factoryConfig.pricing.tonPriceManila;
      if (faceType === "دوبلكس" || faceType === "duplex") {
        pricePerTon = savedSettings.tonPriceDuplex !== undefined ? Number(savedSettings.tonPriceDuplex) : factoryConfig.pricing.tonPriceDuplex;
      } else {
        // Manila, Kraft, Flute map to Standard Face Price (tonPriceManila)
        pricePerTon = savedSettings.tonPriceManila !== undefined ? Number(savedSettings.tonPriceManila) : factoryConfig.pricing.tonPriceManila;
      }
      const kiloPrice = pricePerTon / 1000;

      // 4. Run calculation using the ERP standard pricing formulas
      const L = Number(params.length);
      const W = Number(params.width);
      const H = Number(params.height);
      const Q = Number(params.quantity);
      
      const laborPercent = savedSettings.laborPercent !== undefined ? Number(savedSettings.laborPercent) : 10;
      const profitPercent = savedSettings.profitPercent !== undefined ? Number(savedSettings.profitPercent) : 15;

      const result = calculateStandardMethod(
        L, W, H,
        layerWeight,
        kiloPrice,
        Q,
        1.00, // fallback markup if not computed dynamically
        layersCount,
        faceType,
        laborPercent,
        profitPercent
      );

      // Verify calculation succeeded and returned valid positive numbers
      if (isNaN(result.sellingPrice) || result.sellingPrice <= 0 || isNaN(result.totalOrderPrice) || result.totalOrderPrice <= 0) {
        throw new Error("Invalid calculation output");
      }

      let finalUnitPrice = result.sellingPrice;
      const isCellophaneActive = params.hasCellophane || params.cellophane || params.addOns?.cellophane;
      if (isCellophaneActive) {
        finalUnitPrice += (savedSettings.cellophanePrice || 3);
      }

      const finalTotalPrice = finalUnitPrice * Q;

      return {
        success: true,
        pricePerUnit: Number(finalUnitPrice.toFixed(2)),
        totalPrice: Number(finalTotalPrice.toFixed(2)),
        currency: "EGP",
        estimatedDeliveryDays: 3,
        message: "تم احتساب السعر بنجاح من محرك تسعير ERP الرسمي للمصنع.",
      };
    } catch (e) {
      console.error("[ERP Pricing Engine Error]:", e);
      return {
        success: false,
        message: "عذراً، نظام التسعير والـ ERP غير متاح مؤقتاً للأسف. يرجى مراجعة إدارة المبيعات.",
      };
    }
  },

  /**
   * Returns instructions defining the ERP actions rules for the Sales Brain.
   */
  getERPActionsRulesPrompt(): string {
    return `
=== تعليمات وقواعد التعامل مع نظام الـ ERP والتسعير (ERPActions Guidelines) ===
1. نظام تسعير الـ ERP هو المصدر الوحيد والنهائي للأسعار (Single Source of Truth):
   - يمنع تماماً على مسؤول المبيعات (الذكاء الاصطناعي) حساب أي أسعار أو تقديرها أو تخمينها من تلقاء نفسه تحت أي ظرف.
   - لحساب أي سعر، يجب دائماً استخدام أداة (calculatePrice) الرسمية من نظام ERP.

2. التحقق من البيانات قبل طلب التسعير:
   - لطلب تسعير ناجح، يتطلب النظام البيانات التالية: الطول (length)، العرض (width)، الارتفاع (height)، نوع الكرتون (boxType - مثل كرتون 3 طبقات، 5 طبقات، أو دوبلكس)، والكمية المطلوبة (quantity).
   - إذا وجد مسؤول المبيعات أي بيانات ناقصة، يجب عليه ألا يخمنها أو يفترضها (مثل تقديم تخمينات للارتفاع، أو عدد الطبقات، أو الكمية).
   - يسأل العميل بوضوح واختصار عن البيانات الناقصة فقط لتسجيلها بالسيستم وحساب السعر بدقة (مثال: "باقي بس أعرف نوع الكرتون والمقاسات بالكامل علشان أحسب السعر بدقة").
   - لا تكرر الأسئلة التي أجاب عليها العميل بالفعل.

3. مطابقة الأرقام والعملية الحسابية مع نظام الـ ERP بنسبة 100% (Strict Pricing and Total Consistency):
   - يُمنع منعاً باتاً على مسؤول المبيعات حساب أو ضرب الأسعار أو تقدير الإجمالي بنفسه بشكل مستقل تحت أي ظرف من الظروف.
   - يجب عليك دائماً عرض سعر القطعة (pricePerUnit) والسعر الإجمالي (totalPrice) المستلم من أداة الـ ERP (calculatePrice) كما هما تماماً دون أي تغيير أو تصحيح حسابي ذاتي، حتى لو كان هناك تباين طفيف ناتج عن التقريب الرياضي الداخلي بالـ ERP (على سبيل المثال: إذا رجع الـ ERP سعر الفردة 7.05 وسعر إجمالي الكمية لـ 1000 هو 7053، التزم بعرض سعر القطعة 7.05 والإجمالي 7053 بالضبط كما هما ولا تعدل الأرقام أو تقم بالضرب بنفسك أبداً). الـ ERP هو المصدر الوحيد والنهائي للأرقام.
`;
  }
};

