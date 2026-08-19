import { factoryConfig } from './factoryConfig';

/** Helper to derive dynamic company profile from active factory settings */
export function getCompanyProfile(settings?: any) {
  const pub = settings?.publicProfile || factoryConfig.publicProfile;
  return {
    name: pub.factoryName || factoryConfig.publicProfile.factoryName || 'مصنع الكرتون والتغليف',
    designer: 'Abdullah El-Habbal',
    location: pub.publicAddress || factoryConfig.publicProfile.publicAddress,
    workingHours: pub.workingHours || factoryConfig.publicProfile.workingHours,
    contactPhone: pub.phone || factoryConfig.publicProfile.phone,
    contactEmail: pub.email || factoryConfig.publicProfile.email,
    logo: pub.logo || (factoryConfig.publicProfile as any).logo || '',
    description: factoryConfig.productProfile.description,
    capabilities: factoryConfig.productProfile.capabilities,
    welcomeMessage: factoryConfig.productProfile.welcomeMessage,
    signature: pub.factoryName ? `إدارة ${pub.factoryName}` : factoryConfig.productProfile.signature,
    shortGreeting: pub.factoryName ? `أهلاً بك في ${pub.factoryName}.` : factoryConfig.productProfile.shortGreeting,
    aboutBrief: factoryConfig.productProfile.aboutBrief,
    aiPersona: factoryConfig.aiPersona,
  };
}

/** Single public identity used across the ERP UI and AI-facing services. */
export const companyProfile = {
  name: factoryConfig.publicProfile.factoryName,
  designer: 'Abdullah El-Habbal',
  location: factoryConfig.publicProfile.publicAddress,
  workingHours: factoryConfig.publicProfile.workingHours,
  contactPhone: factoryConfig.publicProfile.phone,
  contactEmail: factoryConfig.publicProfile.email,
  logo: (factoryConfig.publicProfile as any).logo || '',
  description: factoryConfig.productProfile.description,
  capabilities: factoryConfig.productProfile.capabilities,
  welcomeMessage: factoryConfig.productProfile.welcomeMessage,
  signature: factoryConfig.productProfile.signature,
  shortGreeting: factoryConfig.productProfile.shortGreeting,
  aboutBrief: factoryConfig.productProfile.aboutBrief,
  aiPersona: factoryConfig.aiPersona,
};
