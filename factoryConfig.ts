/**
 * Factory-specific configuration for the commercial ERP template.
 * Replace this configuration per customer deployment; ERP Core code should remain unchanged.
 */
export const factoryConfig = {
  id: 'factory-template',
  publicProfile: {
    factoryName: 'مصنع الكرتون',
    publicAddress: 'المنطقة الصناعية، جمهورية مصر العربية',
    phone: '',
    whatsapp: '',
    email: '',
    workingHours: 'من السبت إلى الخميس، من الساعة 9:00 صباحاً حتى 6:00 مساءً',
    facebookPage: '',
    googleMapsLink: '',
    logo: '',
  },
  productProfile: {
    description: 'مصنع متخصص في تصنيع وإنتاج الكرتون وحلول التغليف.',
    capabilities: [],
    welcomeMessage: 'أهلاً بك. كيف يمكننا مساعدتك في طلبات الكرتون والتغليف؟',
    shortGreeting: 'أهلاً بك في مصنع الكرتون.',
    aboutBrief: 'حلول متكاملة لتصنيع الكرتون والتغليف.',
    signature: 'إدارة المصنع',
  },
  aiPersona: {
    title: 'Senior Sales Executive',
    experience: 'خبير مبيعات كرتون وتغليف',
    style: 'Egyptian Sales Expert',
  },
  pricing: {
    tonPriceManila: 35000,
    tonPriceDuplex: 55000,
    tonPrice3: 35000,
    tonPrice5: 55000,
    tonPrice7: 55000,
    laborPercent: 10,
    profitPercent: 15,
    cellophanePrice: 0,
    defaultDepositPercent: 30,
    minNegotiationDepositPercent: 25,
    minimumOrderQuantity: 1000,
    productionTime: '4-5 أيام عمل',
    freeShippingThreshold: 50000,
    deliveryPolicy: 'وقت الإنتاج والتسليم حسب سياسة المصنع.',
    printingPolicy: 'الطباعة حسب إمكانيات المصنع واتفاق العميل.',
    designPolicy: 'خدمة التصميم حسب سياسة المصنع.',
  },
  expenseCategories: [
    'إيجار',
    'كهرباء ومياه',
    'صيانة وإصلاحات',
    'خامات ومستلزمات',
    'نقل ولوجستيات',
    'أكل وضيافة',
    'مصاريف إدارية',
    'نثريات وأخرى',
    'رواتب وعمالة',
  ],
  users: [
    { id: 'usr-admin', username: 'admin', password: '123', name: 'مدير النظام', role: 'admin', permissions: ['all'] },
  ],
  productionLines: [],
  printingPresses: [],
  internalProfile: {
    futureAddress: '',
    internalNotes: '',
    expansionPlans: '',
    privateContacts: '',
    internalDocuments: '',
  },
};

export type FactoryConfig = typeof factoryConfig;
