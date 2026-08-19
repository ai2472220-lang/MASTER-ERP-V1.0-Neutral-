/**
 * KnowledgeService Module
 * Centralizes and exposes all business knowledge for the AI system.
 * This is the sole source of truth for:
 * - Factory Settings
 * - Pricing Settings
 * - Sales Policies
 * 
 * Future extensions will include Products, Customers, Inventory, and Orders.
 */

import { factoryConfig } from '../config/factoryConfig';

export interface PublicFactorySettings {
  factoryName: string;
  publicAddress: string;
  phone: string;
  whatsapp: string;
  email: string;
  workingHours: string;
  facebookPage: string;
  googleMapsLink: string;
  logo?: string;
}

export interface PricingSettings {
  tonPriceManila: number;
  tonPriceDuplex: number;
  tonPrice3?: number;
  tonPrice5?: number;
  tonPrice7?: number;
  laborPercent: number;
  profitPercent: number;
  cellophanePrice: number;
  addOns?: Record<string, number>;
}

export interface SalesPolicies {
  minimumOrder: {
    standardCustomMin: number;
    description: string;
  };
  deposit: {
    newCustomerPercent: number;
    negotiationMinPercent: number;
    trustedCustomerPercent: number;
    description: string;
  };
  delivery: {
    standardProductionDays: string;
    expeditedAllowedForTrusted: boolean;
    description: string;
  };
  shipping: {
    paidByCustomerDefault: boolean;
    freeShippingThreshold: number;
    description: string;
  };
  design: {
    available: boolean;
    freeForQualifyingQty: boolean;
    noOfferIfArtworkExists: boolean;
    description: string;
  };
  quality: {
    lowPriceSuggestionEnabled: boolean;
    warningRequirement: string;
    description: string;
  };
  orderModification: {
    allowedBeforeProduction: boolean;
    dimensionsChangeAfterApprovalAllowed: boolean;
    description: string;
  };
  printingPolicy: string;
}

export class KnowledgeService {
  /**
   * Returns the public factory details. Confidential internal information is hidden.
   */
  static getFactorySettings(erpSettings?: any): PublicFactorySettings {
    const publicInfo = erpSettings?.publicProfile || {};
    return {
      factoryName: publicInfo.factoryName || factoryConfig.publicProfile.factoryName,
      publicAddress: publicInfo.publicAddress || "المنطقة الصناعية، جمهورية مصر العربية",
      phone: publicInfo.phone || "+20 10 1234 5678",
      whatsapp: publicInfo.whatsapp || "+20 10 1234 5678",
      email: publicInfo.email || factoryConfig.publicProfile.email,
      workingHours: publicInfo.workingHours || "من السبت إلى الخميس، من الساعة 9:00 صباحاً حتى 6:00 مساءً",
      facebookPage: publicInfo.facebookPage || factoryConfig.publicProfile.facebookPage,
      googleMapsLink: publicInfo.googleMapsLink || factoryConfig.publicProfile.googleMapsLink,
      logo: publicInfo.logo || (factoryConfig.publicProfile as any).logo || ''
    };
  }

  /**
   * Returns standard cardboard raw material prices and pricing variables.
   */
  static getPricingSettings(erpSettings?: any): PricingSettings {
    const manila = erpSettings?.tonPriceManila !== undefined 
      ? Number(erpSettings.tonPriceManila) 
      : (erpSettings?.tonPrice3 !== undefined ? Number(erpSettings.tonPrice3) : factoryConfig.pricing.tonPriceManila);
    const duplex = erpSettings?.tonPriceDuplex !== undefined 
      ? Number(erpSettings.tonPriceDuplex) 
      : (erpSettings?.tonPrice5 !== undefined ? Number(erpSettings.tonPrice5) : factoryConfig.pricing.tonPriceDuplex);

    const cellophane = erpSettings?.cellophanePrice !== undefined
      ? Number(erpSettings.cellophanePrice)
      : (erpSettings?.addOns?.cellophane !== undefined ? Number(erpSettings.addOns.cellophane) : 3);

    return {
      tonPriceManila: manila,
      tonPriceDuplex: duplex,
      tonPrice3: manila,
      tonPrice5: duplex,
      tonPrice7: duplex,
      laborPercent: erpSettings?.laborPercent !== undefined ? Number(erpSettings.laborPercent) : 10,
      profitPercent: erpSettings?.profitPercent !== undefined ? Number(erpSettings.profitPercent) : 15,
      cellophanePrice: cellophane,
      addOns: {
        cellophane,
        ...(erpSettings?.addOns || {})
      }
    };
  }

  /**
   * Returns all active commercial constraints, guidelines, and limits.
   */
  static getSalesPolicies(erpSettings?: any): SalesPolicies {
    const minQty = erpSettings?.minimumOrderQuantity !== undefined ? Number(erpSettings.minimumOrderQuantity) : 1000;
    const depPercent = erpSettings?.defaultDepositPercent !== undefined ? Number(erpSettings.defaultDepositPercent) : 30;
    const minNegPercent = erpSettings?.minNegotiationDepositPercent !== undefined ? Number(erpSettings.minNegotiationDepositPercent) : 25;
    const prodDays = erpSettings?.productionTime || "4-5 أيام عمل";
    const freeShipThresh = erpSettings?.freeShippingThreshold !== undefined ? Number(erpSettings.freeShippingThreshold) : 50000;
    
    const deliveryPolicy = erpSettings?.deliveryPolicy || "وقت الإنتاج القياسي هو 4-5 أيام عمل. التسليم السريع متاح فقط للعملاء القدامى الموثوقين وحسب توفر الطاقة الإنتاجية.";
    const printingPolicy = erpSettings?.printingPolicy || "الطباعة تتطلب أكليشيهات جاهزة أو زنكات للعميل. تكلفة الأكليشيهات الجديدة يتحملها العميل إلا في الكميات الضخمة حيث يتحملها المصنع.";
    const designPolicy = erpSettings?.designPolicy || "خدمة التصميم متوفرة ومجانية للكميات المؤهلة. إذا كان لدى العميل تصميم جاهز بالفعل، لا تعرض عليه خدمة التصميم.";

    return {
      minimumOrder: {
        standardCustomMin: minQty,
        description: `الحد الأدنى للطلب للمقاسات المخصصة الجديدة هو ${minQty} كرتونة.`
      },
      deposit: {
        newCustomerPercent: depPercent,
        negotiationMinPercent: minNegPercent,
        trustedCustomerPercent: 0,
        description: `العملاء الجدد: عربون ${depPercent}%، ويمكن النزول إلى ${minNegPercent}% أثناء التفاوض. العملاء القدامى الموثوقين: يمكن السير بدون عربون.`
      },
      delivery: {
        standardProductionDays: prodDays,
        expeditedAllowedForTrusted: true,
        description: deliveryPolicy
      },
      shipping: {
        paidByCustomerDefault: true,
        freeShippingThreshold: freeShipThresh,
        description: `الشحن عادة على حساب العميل، والطلبات فوق ${freeShipThresh} كرتونة قد تتأهل لشحن مجاني أو تكلفة مشتركة أثناء التفاوض.`
      },
      design: {
        available: true,
        freeForQualifyingQty: true,
        noOfferIfArtworkExists: true,
        description: designPolicy
      },
      quality: {
        lowPriceSuggestionEnabled: true,
        warningRequirement: "إذا طلب العميل أقل سعر، اقترح خامة أقل تكلفة مع توضيح أن الجودة قد تقل.",
        description: "اقتراح خامات اقتصادية بديلة عند طلب أرخص سعر مع التنبيه بوضوح على انخفاض الجودة المقابل."
      },
      orderModification: {
        allowedBeforeProduction: true,
        dimensionsChangeAfterApprovalAllowed: false,
        description: "يمكن تعديل الكمية قبل بدء الإنتاج، لكن لا يمكن مطلقاً تعديل المقاسات بعد اعتماد العينة وبدء الإنتاج الفعلي."
      },
      printingPolicy
    };
  }

  // Placeholders for future Knowledge Layer extensions:
  static getProducts(erpSettings?: any): any[] {
    return [];
  }

  static getCustomers(erpSettings?: any): any[] {
    return [];
  }

  static getInventory(erpSettings?: any): any[] {
    return [];
  }

  static getOrders(erpSettings?: any): any[] {
    return [];
  }
}
