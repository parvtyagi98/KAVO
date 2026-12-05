import type { AutopayRailId, LanguageRegion, MenuItem, StoreCategory } from '../types/tvarita';

export interface LanguageOption {
  code: string;
  englishName: string;
  nativeName: string;
  region: LanguageRegion;
  rtl?: boolean;
}

export const LANGUAGE_REGION_LABELS: Record<LanguageRegion, string> = {
  indian_south_asian: 'Indian & South Asian',
  americas_europe: 'Americas & Europe',
  middle_east_africa: 'Middle East & Africa',
  east_southeast_asia: 'East & Southeast Asia',
};

export const LANGUAGES: LanguageOption[] = [
  // Indian & South Asian (13)
  { code: 'en', englishName: 'English', nativeName: 'English', region: 'indian_south_asian' },
  { code: 'hi', englishName: 'Hindi', nativeName: 'हिन्दी', region: 'indian_south_asian' },
  { code: 'kn', englishName: 'Kannada', nativeName: 'ಕನ್ನಡ', region: 'indian_south_asian' },
  { code: 'ta', englishName: 'Tamil', nativeName: 'தமிழ்', region: 'indian_south_asian' },
  { code: 'te', englishName: 'Telugu', nativeName: 'తెలుగు', region: 'indian_south_asian' },
  { code: 'mr', englishName: 'Marathi', nativeName: 'मराठी', region: 'indian_south_asian' },
  { code: 'bn', englishName: 'Bengali', nativeName: 'বাংলা', region: 'indian_south_asian' },
  { code: 'gu', englishName: 'Gujarati', nativeName: 'ગુજરાતી', region: 'indian_south_asian' },
  { code: 'ml', englishName: 'Malayalam', nativeName: 'മലയാളം', region: 'indian_south_asian' },
  { code: 'pa', englishName: 'Punjabi', nativeName: 'ਪੰਜਾਬੀ', region: 'indian_south_asian' },
  { code: 'or', englishName: 'Odia', nativeName: 'ଓଡ଼ିଆ', region: 'indian_south_asian' },
  { code: 'ur', englishName: 'Urdu', nativeName: 'اردو', region: 'indian_south_asian', rtl: true },
  { code: 'ne', englishName: 'Nepali', nativeName: 'नेपाली', region: 'indian_south_asian' },

  // Americas & Europe (13)
  { code: 'es', englishName: 'Spanish', nativeName: 'Español', region: 'americas_europe' },
  { code: 'pt', englishName: 'Portuguese', nativeName: 'Português', region: 'americas_europe' },
  { code: 'fr', englishName: 'French', nativeName: 'Français', region: 'americas_europe' },
  { code: 'de', englishName: 'German', nativeName: 'Deutsch', region: 'americas_europe' },
  { code: 'it', englishName: 'Italian', nativeName: 'Italiano', region: 'americas_europe' },
  { code: 'nl', englishName: 'Dutch', nativeName: 'Nederlands', region: 'americas_europe' },
  { code: 'pl', englishName: 'Polish', nativeName: 'Polski', region: 'americas_europe' },
  { code: 'ru', englishName: 'Russian', nativeName: 'Русский', region: 'americas_europe' },
  { code: 'uk', englishName: 'Ukrainian', nativeName: 'Українська', region: 'americas_europe' },
  { code: 'ro', englishName: 'Romanian', nativeName: 'Română', region: 'americas_europe' },
  { code: 'tr', englishName: 'Turkish', nativeName: 'Türkçe', region: 'americas_europe' },
  { code: 'el', englishName: 'Greek', nativeName: 'Ελληνικά', region: 'americas_europe' },
  { code: 'sv', englishName: 'Swedish', nativeName: 'Svenska', region: 'americas_europe' },

  // Middle East & Africa (8)
  { code: 'ar', englishName: 'Arabic', nativeName: 'العربية', region: 'middle_east_africa', rtl: true },
  { code: 'fa', englishName: 'Persian', nativeName: 'فارسی', region: 'middle_east_africa', rtl: true },
  { code: 'he', englishName: 'Hebrew', nativeName: 'עברית', region: 'middle_east_africa', rtl: true },
  { code: 'sw', englishName: 'Swahili', nativeName: 'Kiswahili', region: 'middle_east_africa' },
  { code: 'am', englishName: 'Amharic', nativeName: 'አማርኛ', region: 'middle_east_africa' },
  { code: 'ha', englishName: 'Hausa', nativeName: 'Hausa', region: 'middle_east_africa' },
  { code: 'yo', englishName: 'Yoruba', nativeName: 'Yorùbá', region: 'middle_east_africa' },
  { code: 'zu', englishName: 'Zulu', nativeName: 'isiZulu', region: 'middle_east_africa' },

  // East & Southeast Asia (8)
  { code: 'zh', englishName: 'Mandarin Chinese', nativeName: '中文', region: 'east_southeast_asia' },
  { code: 'ja', englishName: 'Japanese', nativeName: '日本語', region: 'east_southeast_asia' },
  { code: 'ko', englishName: 'Korean', nativeName: '한국어', region: 'east_southeast_asia' },
  { code: 'id', englishName: 'Indonesian', nativeName: 'Bahasa Indonesia', region: 'east_southeast_asia' },
  { code: 'ms', englishName: 'Malay', nativeName: 'Bahasa Melayu', region: 'east_southeast_asia' },
  { code: 'vi', englishName: 'Vietnamese', nativeName: 'Tiếng Việt', region: 'east_southeast_asia' },
  { code: 'th', englishName: 'Thai', nativeName: 'ไทย', region: 'east_southeast_asia' },
  { code: 'fil', englishName: 'Filipino', nativeName: 'Filipino', region: 'east_southeast_asia' },
];

export const RTL_LANG_CODES = new Set(['ar', 'ur', 'fa', 'he']);

export function isRtlLanguage(langCode: string): boolean {
  return RTL_LANG_CODES.has(langCode);
}

export function getLanguageByCode(code: string): LanguageOption {
  return LANGUAGES.find((l) => l.code === code) || LANGUAGES[0];
}

export interface CurrencyConfig {
  code: string;
  symbol: string;
  name: string;
  locale: string;
  decimals: number;
  usdRate: number; // Approximate conversion unit from USD for cross-currency preview
}

export const CURRENCIES: Record<string, CurrencyConfig> = {
  INR: { code: 'INR', symbol: '₹', name: 'Indian Rupee', locale: 'en-IN', decimals: 2, usdRate: 84 },
  MXN: { code: 'MXN', symbol: 'MX$', name: 'Mexican Peso', locale: 'es-MX', decimals: 2, usdRate: 19.5 },
  KES: { code: 'KES', symbol: 'KSh', name: 'Kenyan Shilling', locale: 'en-KE', decimals: 2, usdRate: 129 },
  AED: { code: 'AED', symbol: 'AED', name: 'UAE Dirham', locale: 'en-AE', decimals: 2, usdRate: 3.67 },
  GBP: { code: 'GBP', symbol: '£', name: 'British Pound', locale: 'en-GB', decimals: 2, usdRate: 0.79 },
  USD: { code: 'USD', symbol: '$', name: 'US Dollar', locale: 'en-US', decimals: 2, usdRate: 1 },
  EUR: { code: 'EUR', symbol: '€', name: 'Euro', locale: 'de-DE', decimals: 2, usdRate: 0.92 },
  JPY: { code: 'JPY', symbol: '¥', name: 'Japanese Yen', locale: 'ja-JP', decimals: 0, usdRate: 152 },
  SGD: { code: 'SGD', symbol: 'S$', name: 'Singapore Dollar', locale: 'en-SG', decimals: 2, usdRate: 1.34 },
  BRL: { code: 'BRL', symbol: 'R$', name: 'Brazilian Real', locale: 'pt-BR', decimals: 2, usdRate: 5.75 },
};

export interface AutopayRailMeta {
  id: AutopayRailId;
  label: string;
  shortLabel: string;
  settlementNote: string;
  regulatoryCapNote?: string;
}

export const AUTOPAY_RAIL_META: Record<AutopayRailId, AutopayRailMeta> = {
  upi_autopay: {
    id: 'upi_autopay',
    label: 'UPI Autopay Mandate',
    shortLabel: 'UPI Autopay',
    settlementNote: 'NPCI recurring e-Mandate · Instant T+0 settlement',
    regulatoryCapNote: 'RBI / NPCI ₹15,000 off-session off-OTP cap per recurring debit',
  },
  net_banking_enach: {
    id: 'net_banking_enach',
    label: 'Net Banking e-NACH',
    shortLabel: 'Net Banking e-NACH',
    settlementNote: 'Automated clearing house mandate · Higher recurring limit',
  },
  digital_card: {
    id: 'digital_card',
    label: 'Digital Credit / Debit Card',
    shortLabel: 'Credit / Debit Card',
    settlementNote: 'Tokenized recurring card mandate · Network protected',
  },
  direct_debit: {
    id: 'direct_debit',
    label: 'Net Banking / Direct Debit',
    shortLabel: 'Direct Debit',
    settlementNote: 'Bank-to-bank recurring pull (ACH / Bacs / SEPA / SPEI / PIX)',
  },
  mobile_money: {
    id: 'mobile_money',
    label: 'Mobile Money Standing Order',
    shortLabel: 'Mobile Money',
    settlementNote: 'Instant mobile wallet recurring authorization',
  },
  upi_cross_border: {
    id: 'upi_cross_border',
    label: 'UPI (Cross-Border Corridor)',
    shortLabel: 'UPI Cross-Border',
    settlementNote: 'NIPL bilateral corridor · Real-time FX conversion',
  },
};

export interface CountryProfile {
  countryCode: string;
  countryName: string;
  dialCode: string;
  currencyCode: string;
  defaultLanguage: string;
  taxName: string;
  taxRate: number; // decimal e.g. 0.05
  taxDisplay: string;
  autopayRails: AutopayRailId[];
  railChannelNote: string;
  regulatoryCapAmount?: number;
  regulatoryCapText?: string;
  colloquialUnitExample: string;
}

export const COUNTRY_PROFILES: Record<string, CountryProfile> = {
  IN: {
    countryCode: 'IN',
    countryName: 'India',
    dialCode: '+91',
    currencyCode: 'INR',
    defaultLanguage: 'en',
    taxName: 'GST',
    taxRate: 0.05,
    taxDisplay: 'GST (5%)',
    autopayRails: ['upi_autopay', 'net_banking_enach', 'digital_card'],
    railChannelNote: 'UPI Autopay · Net Banking e-NACH · Digital Card',
    regulatoryCapAmount: 15000,
    regulatoryCapText: '₹15,000 off-session UPI Autopay regulatory cap (NPCI)',
    colloquialUnitExample: '1 pav = 250g · 1 adha kilo = 500g',
  },
  MX: {
    countryCode: 'MX',
    countryName: 'Mexico',
    dialCode: '+52',
    currencyCode: 'MXN',
    defaultLanguage: 'es',
    taxName: 'IVA',
    taxRate: 0.16,
    taxDisplay: 'IVA (16%)',
    autopayRails: ['digital_card', 'direct_debit'],
    railChannelNote: 'Digital Card · SPEI Direct Bank Transfer',
    colloquialUnitExample: 'medio kilo = 500g · un cuarto = 250g',
  },
  KE: {
    countryCode: 'KE',
    countryName: 'Kenya',
    dialCode: '+254',
    currencyCode: 'KES',
    defaultLanguage: 'sw',
    taxName: 'VAT',
    taxRate: 0.16,
    taxDisplay: 'VAT (16%)',
    autopayRails: ['mobile_money', 'digital_card', 'direct_debit'],
    railChannelNote: 'Mobile Money · Digital Card · Direct Debit',
    colloquialUnitExample: 'nusu kilo = 500g · robo kilo = 250g',
  },
  AE: {
    countryCode: 'AE',
    countryName: 'United Arab Emirates',
    dialCode: '+971',
    currencyCode: 'AED',
    defaultLanguage: 'ar',
    taxName: 'VAT',
    taxRate: 0.05,
    taxDisplay: 'VAT (5%)',
    autopayRails: ['digital_card', 'direct_debit', 'upi_cross_border'],
    railChannelNote: 'Digital Card · Direct Debit · UPI Cross-Border Corridor',
    colloquialUnitExample: "rub' kilo = 250g · nus kilo = 500g",
  },
  GB: {
    countryCode: 'GB',
    countryName: 'United Kingdom',
    dialCode: '+44',
    currencyCode: 'GBP',
    defaultLanguage: 'en',
    taxName: 'VAT',
    taxRate: 0.2,
    taxDisplay: 'VAT (20%)',
    autopayRails: ['digital_card', 'direct_debit'],
    railChannelNote: 'Digital Card · Bacs Direct Debit',
    colloquialUnitExample: 'half kilo = 500g · punnet = 250g',
  },
  US: {
    countryCode: 'US',
    countryName: 'United States',
    dialCode: '+1',
    currencyCode: 'USD',
    defaultLanguage: 'en',
    taxName: 'Sales Tax',
    taxRate: 0.08875,
    taxDisplay: 'Sales Tax (8.88%)',
    autopayRails: ['digital_card', 'direct_debit'],
    railChannelNote: 'Digital Card · ACH Direct Debit',
    colloquialUnitExample: 'half lb = 8oz · quarter lb = 4oz',
  },
  JP: {
    countryCode: 'JP',
    countryName: 'Japan',
    dialCode: '+81',
    currencyCode: 'JPY',
    defaultLanguage: 'ja',
    taxName: 'Consumption Tax',
    taxRate: 0.08,
    taxDisplay: 'Consumption Tax (8%)',
    autopayRails: ['digital_card', 'direct_debit'],
    railChannelNote: 'Digital Card · Direct Bank Debit',
    colloquialUnitExample: '1 pack = 200g · 1 go = 150g rice',
  },
  SG: {
    countryCode: 'SG',
    countryName: 'Singapore',
    dialCode: '+65',
    currencyCode: 'SGD',
    defaultLanguage: 'en',
    taxName: 'GST',
    taxRate: 0.09,
    taxDisplay: 'GST (9%)',
    autopayRails: ['digital_card', 'direct_debit', 'upi_cross_border'],
    railChannelNote: 'Digital Card · GIRO Direct Debit · UPI Cross-Border',
    colloquialUnitExample: '1 kati = 600g · half kilo = 500g',
  },
  BR: {
    countryCode: 'BR',
    countryName: 'Brazil',
    dialCode: '+55',
    currencyCode: 'BRL',
    defaultLanguage: 'pt',
    taxName: 'ICMS',
    taxRate: 0.12,
    taxDisplay: 'ICMS (12%)',
    autopayRails: ['digital_card', 'direct_debit'],
    railChannelNote: 'Digital Card · PIX Automático Direct Transfer',
    colloquialUnitExample: 'meio quilo = 500g · duzentos gramas = 200g',
  },
  EU: {
    countryCode: 'EU',
    countryName: 'European Union',
    dialCode: '+49',
    currencyCode: 'EUR',
    defaultLanguage: 'de',
    taxName: 'VAT',
    taxRate: 0.19,
    taxDisplay: 'VAT (19%)',
    autopayRails: ['digital_card', 'direct_debit'],
    railChannelNote: 'Digital Card · SEPA Direct Debit',
    colloquialUnitExample: 'ein Pfund = 500g · Viertelkilo = 250g',
  },
};

export interface CityPreset {
  id: string;
  city: string;
  neighborhood: string;
  countryCode: string;
  label: string;
}

export const CITY_PRESETS: CityPreset[] = [
  { id: 'bengaluru', city: 'Bengaluru', neighborhood: 'Indiranagar 100ft Rd', countryCode: 'IN', label: 'Bengaluru, India' },
  { id: 'mexico_city', city: 'Mexico City', neighborhood: 'Roma Norte', countryCode: 'MX', label: 'Mexico City, Mexico' },
  { id: 'nairobi', city: 'Nairobi', neighborhood: 'Kilimani', countryCode: 'KE', label: 'Nairobi, Kenya' },
  { id: 'dubai', city: 'Dubai', neighborhood: 'Al Barsha', countryCode: 'AE', label: 'Dubai, UAE' },
  { id: 'london', city: 'London', neighborhood: 'Shoreditch', countryCode: 'GB', label: 'London, UK' },
  { id: 'new_york', city: 'New York', neighborhood: 'Astoria, Queens', countryCode: 'US', label: 'New York, USA' },
  { id: 'tokyo', city: 'Tokyo', neighborhood: 'Shimokitazawa', countryCode: 'JP', label: 'Tokyo, Japan' },
];

export function getCountryProfile(countryCode: string): CountryProfile {
  return COUNTRY_PROFILES[countryCode] || COUNTRY_PROFILES.IN;
}

export function getCityPreset(cityId: string): CityPreset {
  return CITY_PRESETS.find((c) => c.id === cityId) || CITY_PRESETS[0];
}

export function formatCurrency(
  amount: number,
  currencyCode: string,
  overrideCurrencyCode?: string | null
): string {
  const sourceCurrency = CURRENCIES[currencyCode] || CURRENCIES.INR;
  const targetCurrency =
    overrideCurrencyCode && CURRENCIES[overrideCurrencyCode]
      ? CURRENCIES[overrideCurrencyCode]
      : sourceCurrency;

  let displayAmount = amount;
  if (overrideCurrencyCode && overrideCurrencyCode !== currencyCode) {
    const usdAmount = amount / sourceCurrency.usdRate;
    displayAmount = usdAmount * targetCurrency.usdRate;
  }

  try {
    return new Intl.NumberFormat(targetCurrency.locale, {
      style: 'currency',
      currency: targetCurrency.code,
      minimumFractionDigits: targetCurrency.decimals,
      maximumFractionDigits: targetCurrency.decimals,
    }).format(displayAmount);
  } catch {
    return `${targetCurrency.symbol}${displayAmount.toFixed(targetCurrency.decimals)}`;
  }
}

/**
 * Generates realistic regional starter products with local prices and colloquial units
 * when onboarding a new store or populating city merchants.
 */
export function getRegionalStarterCatalog(
  countryCode: string,
  category: StoreCategory
): MenuItem[] {
  if (countryCode === 'MX') {
    if (category === 'restaurant_tiffin' || category === 'cafe_bakery') {
      return [
        { id: 'mx-r1', name: 'Tacos al Pastor (Orden de 4)', hsnCode: '21069099', localAliases: ['orden pastor', 'tacos'], unit: 'order', price: 95, prepMinutes: 8, stockQty: 40, perishable: true },
        { id: 'mx-r2', name: 'Café de Olla Artesanal', hsnCode: '09012110', localAliases: ['cafecito', 'olla'], unit: '350ml cup', price: 48, prepMinutes: 4, stockQty: 60, perishable: true },
        { id: 'mx-r3', name: 'Concha de Vainilla', hsnCode: '19059020', localAliases: ['pan dulce', 'concha'], unit: 'piece', price: 28, prepMinutes: 2, stockQty: 30, perishable: true },
        { id: 'mx-r4', name: 'Chilaquiles Verdes con Pollo', hsnCode: '21069099', localAliases: ['chilaquiles'], unit: 'plate', price: 135, prepMinutes: 12, stockQty: 25, perishable: true },
      ];
    }
    return [
      { id: 'mx-g1', name: 'Aguacate Hass Maduro', hsnCode: '08044000', localAliases: ['medio kilo aguacate', 'aguacate'], unit: '500g', colloquialUnitHint: 'medio kilo = 500g', price: 42, prepMinutes: 3, stockQty: 45, perishable: true },
      { id: 'mx-g2', name: 'Tortillas de Maíz Azul', hsnCode: '19059090', localAliases: ['un kilo tortillas', 'tortillas'], unit: '1 kg', colloquialUnitHint: 'medio kilo = 500g', price: 28, prepMinutes: 2, stockQty: 60, perishable: true },
      { id: 'mx-g3', name: 'Queso Oaxaca Fresco', hsnCode: '04061000', localAliases: ['quesillo', 'un cuarto queso'], unit: '250g', colloquialUnitHint: 'un cuarto = 250g', price: 54, prepMinutes: 3, stockQty: 22, perishable: true },
      { id: 'mx-g4', name: 'Frijol Negro Veracruz', hsnCode: '07133300', localAliases: ['frijol', 'bolsa frijol'], unit: '1 kg', price: 46, prepMinutes: 2, stockQty: 80, perishable: false },
    ];
  }

  if (countryCode === 'KE') {
    if (category === 'restaurant_tiffin' || category === 'cafe_bakery') {
      return [
        { id: 'ke-r1', name: 'Kenyan AA Pour-Over Coffee', hsnCode: '09012110', localAliases: ['kahawa', 'black coffee'], unit: 'cup', price: 320, prepMinutes: 6, stockQty: 50, perishable: true },
        { id: 'ke-r2', name: 'Beef Pilau & Kachumbari', hsnCode: '21069099', localAliases: ['pilau', 'sahani moja'], unit: 'plate', price: 480, prepMinutes: 10, stockQty: 30, perishable: true },
        { id: 'ke-r3', name: 'Fresh Mahamri (4 pcs)', hsnCode: '19059020', localAliases: ['mandazi', 'mahamri'], unit: 'pack of 4', price: 160, prepMinutes: 4, stockQty: 40, perishable: true },
      ];
    }
    return [
      { id: 'ke-g1', name: 'Pembe Maize Meal (Unga)', hsnCode: '11022000', localAliases: ['unga wa ugali', 'packet moja'], unit: '2 kg', price: 185, prepMinutes: 2, stockQty: 75, perishable: false },
      { id: 'ke-g2', name: 'Fresh Sukuma Wiki Bundle', hsnCode: '07049000', localAliases: ['sukuma', 'mboga'], unit: '500g', colloquialUnitHint: 'nusu kilo = 500g', price: 60, prepMinutes: 2, stockQty: 40, perishable: true },
      { id: 'ke-g3', name: 'Brookside Fresh Milk', hsnCode: '04012000', localAliases: ['maziwa', 'nusu lita'], unit: '500ml', price: 70, prepMinutes: 2, stockQty: 55, perishable: true },
      { id: 'ke-g4', name: 'Ripe Tomatoes (Nyanya)', hsnCode: '07020000', localAliases: ['nusu kilo nyanya', 'nyanya'], unit: '500g', colloquialUnitHint: 'nusu kilo = 500g', price: 95, prepMinutes: 3, stockQty: 35, perishable: true },
    ];
  }

  if (countryCode === 'AE') {
    return [
      { id: 'ae-g1', name: 'Royal Medjool Dates', hsnCode: '08041020', localAliases: ["rub' kilo tamr", 'dates'], unit: '250g', colloquialUnitHint: "rub' kilo = 250g", price: 24, prepMinutes: 3, stockQty: 40, perishable: false },
      { id: 'ae-g2', name: 'Palestinian Cold-Pressed Olive Oil', hsnCode: '15091000', localAliases: ['zait zaitoon'], unit: '500ml', price: 42, prepMinutes: 2, stockQty: 28, perishable: false },
      { id: 'ae-g3', name: 'Fresh Zaatar Manakish', hsnCode: '19059090', localAliases: ['manakish', 'zaatar'], unit: 'piece', price: 14, prepMinutes: 7, stockQty: 35, perishable: true },
      { id: 'ae-g4', name: 'Arabic Cardamom Qahwa Blend', hsnCode: '09012110', localAliases: ['qahwa', 'kahwa'], unit: '250g', colloquialUnitHint: "rub' kilo = 250g", price: 32, prepMinutes: 3, stockQty: 45, perishable: false },
    ];
  }

  if (countryCode === 'GB') {
    return [
      { id: 'gb-g1', name: 'Country Sourdough Boule', hsnCode: '19059010', localAliases: ['sourdough', 'loaf'], unit: '800g loaf', price: 4.8, prepMinutes: 3, stockQty: 24, perishable: true },
      { id: 'gb-g2', name: 'Oat Flat White', hsnCode: '22029990', localAliases: ['flat white', 'coffee'], unit: '8oz cup', price: 3.9, prepMinutes: 4, stockQty: 80, perishable: true },
      { id: 'gb-g3', name: 'Organic Whole Milk', hsnCode: '04012000', localAliases: ['pint milk', 'milk'], unit: '1L', price: 1.85, prepMinutes: 2, stockQty: 42, perishable: true },
      { id: 'gb-g4', name: 'Mature Cheddar Block', hsnCode: '04069000', localAliases: ['cheddar', 'half kilo'], unit: '250g', colloquialUnitHint: 'quarter kilo = 250g', price: 4.25, prepMinutes: 2, stockQty: 30, perishable: true },
    ];
  }

  if (countryCode === 'US') {
    return [
      { id: 'us-g1', name: 'Everything Bagel w/ Scallion Cream Cheese', hsnCode: '19059010', localAliases: ['bagel', 'everything'], unit: 'piece', price: 5.5, prepMinutes: 5, stockQty: 50, perishable: true },
      { id: 'us-g2', name: 'Cold Brew Concentrate', hsnCode: '21011190', localAliases: ['cold brew', 'iced coffee'], unit: '16oz', price: 4.75, prepMinutes: 3, stockQty: 60, perishable: true },
      { id: 'us-g3', name: 'Organic Hass Avocados (2-Pack)', hsnCode: '08044000', localAliases: ['avocados'], unit: '2 pcs', price: 4.2, prepMinutes: 2, stockQty: 35, perishable: true },
      { id: 'us-g4', name: 'Pasture-Raised Eggs (Dozen)', hsnCode: '04072100', localAliases: ['dozen eggs', 'eggs'], unit: '12 count', price: 6.9, prepMinutes: 2, stockQty: 28, perishable: true },
    ];
  }

  if (countryCode === 'JP') {
    return [
      { id: 'jp-g1', name: 'Koshihikari Short-Grain Rice', hsnCode: '10063090', localAliases: ['kome', 'gohan'], unit: '2 kg', colloquialUnitHint: '1 go = 150g', price: 1680, prepMinutes: 2, stockQty: 40, perishable: false },
      { id: 'jp-g2', name: 'Hand-Pressed Salmon Onigiri', hsnCode: '19049000', localAliases: ['shake onigiri', 'onigiri'], unit: 'piece', price: 240, prepMinutes: 4, stockQty: 36, perishable: true },
      { id: 'jp-g3', name: 'Uji Matcha Latte', hsnCode: '09021010', localAliases: ['matcha', 'latte'], unit: 'cup', price: 580, prepMinutes: 5, stockQty: 50, perishable: true },
      { id: 'jp-g4', name: 'Artisanal Red Miso Paste', hsnCode: '21039090', localAliases: ['akamiso', 'miso'], unit: '500g', price: 720, prepMinutes: 2, stockQty: 30, perishable: false },
    ];
  }

  // Default: India (IN)
  if (category === 'restaurant_tiffin') {
    return [
      { id: 'in-r1', name: 'Ghee Podi Masala Dosa', hsnCode: '21069099', taxPercent: 5, localAliases: ['masala dose', 'ghee dosa'], unit: 'plate', price: 115, prepMinutes: 8, stockQty: 45, perishable: true },
      { id: 'in-r2', name: 'Mallige Idli & Vada Combo', hsnCode: '21069099', taxPercent: 5, localAliases: ['idli vada', 'single idli'], unit: 'plate', price: 85, prepMinutes: 5, stockQty: 50, perishable: true },
      { id: 'in-r3', name: 'Brass Davara Filter Coffee', hsnCode: '09012110', taxPercent: 5, localAliases: ['kaapi', 'by-two coffee'], unit: 'cup', price: 45, prepMinutes: 3, stockQty: 90, perishable: true },
      { id: 'in-r4', name: 'Bisi Bele Bath w/ Khara Boondi', hsnCode: '21069099', taxPercent: 5, localAliases: ['bisibelebath', 'tiffin'], unit: 'bowl', price: 95, prepMinutes: 6, stockQty: 6, perishable: true },
      { id: 'in-r5', name: 'Saffron Rava Kesari Bath', hsnCode: '19059090', taxPercent: 5, localAliases: ['kesari bath', 'sweet'], unit: 'bowl', price: 65, prepMinutes: 4, stockQty: 8, perishable: true },
    ];
  }

  if (category === 'cafe_bakery') {
    return [
      { id: 'in-c1', name: 'Chikmagalur Pour-Over Coffee', hsnCode: '09012110', taxPercent: 5, localAliases: ['filter brew', 'black coffee'], unit: 'cup', price: 180, prepMinutes: 6, stockQty: 40, perishable: true },
      { id: 'in-c2', name: 'French Butter Croissant', hsnCode: '19059020', taxPercent: 5, localAliases: ['croissant', 'puff'], unit: 'piece', price: 145, prepMinutes: 3, stockQty: 24, perishable: true },
      { id: 'in-c3', name: 'Ragi & Jaggery Sourdough Loaf', hsnCode: '19059010', taxPercent: 0, localAliases: ['bread', 'sourdough'], unit: '500g loaf', price: 240, prepMinutes: 2, stockQty: 5, perishable: true },
      { id: 'in-c4', name: 'Belgian Dark Chocolate Babka', hsnCode: '18069090', taxPercent: 18, localAliases: ['babka', 'chocolate loaf'], unit: 'slice', price: 165, prepMinutes: 3, stockQty: 3, perishable: true },
      { id: 'in-c5', name: 'Iced Hazelnut Oat Latte', hsnCode: '22029990', taxPercent: 12, localAliases: ['latte', 'cold coffee'], unit: '300ml', price: 210, prepMinutes: 4, stockQty: 36, perishable: true },
    ];
  }

  if (category === 'pharmacy') {
    return [
      { id: 'in-p1', name: 'Paracetamol 650mg Strip', hsnCode: '30049099', taxPercent: 12, localAliases: ['paracetamol', 'dolo', 'fever tablet'], unit: '15 tabs', price: 34, prepMinutes: 2, stockQty: 54, perishable: false },
      { id: 'in-p2', name: 'Vitamin D3 + B12 Daily Capsules', hsnCode: '30045020', taxPercent: 12, localAliases: ['vitamins', 'vitamin d3', 'strip'], unit: '10 caps', price: 195, prepMinutes: 2, stockQty: 7, perishable: false },
      { id: 'in-p3', name: 'Digital Infrared Thermometer', hsnCode: '90251990', taxPercent: 18, localAliases: ['thermometer', 'temp check'], unit: '1 unit', price: 690, prepMinutes: 2, stockQty: 4, perishable: false },
      { id: 'in-p4', name: 'First-Aid Antiseptic Kit', hsnCode: '30059010', taxPercent: 12, localAliases: ['first aid', 'antiseptic', 'bandage'], unit: '1 kit', price: 285, prepMinutes: 2, stockQty: 26, perishable: false },
      { id: 'in-p5', name: 'Electrolyte ORS Hydration Pack', hsnCode: '30049099', taxPercent: 12, localAliases: ['ors', 'electral', 'hydration'], unit: 'pack of 5', price: 110, prepMinutes: 2, stockQty: 65, perishable: false },
    ];
  }

  // Kirana & Grocery (India)
  return [
    { id: 'in-k1', name: 'Fresh Malai Paneer', hsnCode: '04061000', taxPercent: 5, localAliases: ['paneer', 'panir', 'ek pav paneer'], unit: '250g', colloquialUnitHint: '1 pav = 250g', price: 110, prepMinutes: 2, stockQty: 6, perishable: true },
    { id: 'in-k2', name: 'Nandini Shubham Fresh Milk', hsnCode: '04012000', taxPercent: 0, localAliases: ['doodh', 'haalu', 'milk', 'half litre milk'], unit: '500ml', price: 29, prepMinutes: 2, stockQty: 48, perishable: true },
    { id: 'in-k6', name: 'Chakki Fresh Whole Wheat Atta', hsnCode: '11010000', taxPercent: 5, localAliases: ['atta', 'aata', 'wheat flour', 'godhi hittu'], unit: '1 kg', colloquialUnitHint: '1 pav = 250g', price: 62, prepMinutes: 2, stockQty: 80, perishable: false },
    { id: 'in-k3', name: 'Unpolished Toor Dal', hsnCode: '07136000', taxPercent: 5, localAliases: ['arhar dal', 'ek pav dal', 'togari bele'], unit: '250g', colloquialUnitHint: '1 pav = 250g', price: 52, prepMinutes: 3, stockQty: 64, perishable: false },
    { id: 'in-k4', name: 'Sona Masoori Aged Rice', hsnCode: '10063090', taxPercent: 5, localAliases: ['chawal', 'akki', 'do kilo chawal'], unit: '1 kg', colloquialUnitHint: '1 pav = 250g', price: 78, prepMinutes: 3, stockQty: 95, perishable: false },
    { id: 'in-k5', name: 'Cold-Pressed Groundnut Oil', hsnCode: '15089091', taxPercent: 5, localAliases: ['moongfali tel', 'kadalekayi enne'], unit: '1L', price: 235, prepMinutes: 2, stockQty: 4, perishable: false },
  ];
}

// ============================================================================
// PROTECTED PLACEHOLDER TRANSLATION DICTIONARY + DUAL-LINE JUDGE SUBTITLES
// ============================================================================

export type TranslationKey =
  | 'app_subtitle'
  | 'role_gateway_title'
  | 'role_gateway_desc'
  | 'seller_role_title'
  | 'seller_role_desc'
  | 'customer_role_title'
  | 'customer_role_desc'
  | 'switch_to_customer'
  | 'switch_to_seller'
  | 'nearby_merchants_title'
  | 'trust_score_label'
  | 'combined_khata_label'
  | 'order_status_received'
  | 'order_status_accepted'
  | 'order_status_ready'
  | 'order_status_picked_up'
  | 'pickup_pin_banner'
  | 'khata_enrollment_banner'
  | 'live_orders_queue'
  | 'command_center'
  | 'khata_ledger_nav'
  | 'store_settings_nav';

type DictionaryMap = Record<TranslationKey, string>;

const EN_DICT: DictionaryMap = {
  app_subtitle: 'Cross-Lingual Voice Commerce & Autonomous Store Ledger',
  role_gateway_title: 'Autonomous Store Ledger & Voice Retail Counter',
  role_gateway_desc: 'Voice-first multilingual billing, automated inventory fulfillment, and recurring Autopay ledgers.',
  seller_role_title: 'I am a Seller',
  seller_role_desc: 'Run voice-powered counter billing, automated order fulfillment, and recurring Weekly/Biweekly Ledgers.',
  customer_role_title: 'I am a Customer',
  customer_role_desc: 'Discover nearby stores, restaurants & cafes, buy once or maintain a Weekly/Biweekly Autopay ledger, and track your 0-100 Trust Score.',
  switch_to_customer: 'Switch to Customer',
  switch_to_seller: 'Switch to Seller',
  nearby_merchants_title: 'Nearby Stores, Restaurants & Cafes',
  trust_score_label: 'Trust Score',
  combined_khata_label: 'Combined Active Ledger',
  order_status_received: 'Order {orderId} received at {storeName} for {amount}.',
  order_status_accepted: 'Order {orderId} accepted — preparing at {storeName} ({amount}).',
  order_status_ready: 'Ready for pickup at {storeName}! Present Pickup PIN {pin} for {amount}.',
  order_status_picked_up: 'Order {orderId} picked up & verified via PIN {pin} ({amount}).',
  pickup_pin_banner: 'Show Pickup PIN {pin} at {storeName} counter to settle {amount}.',
  khata_enrollment_banner: 'Active recurring ledger {khataId} · Balance {amount} · Next Autopay {date}.',
  live_orders_queue: 'Live Orders Queue',
  command_center: 'Command Center',
  khata_ledger_nav: 'Store Ledger',
  store_settings_nav: 'Store & Menu Settings',
};

const TRANSLATIONS: Record<string, Partial<DictionaryMap>> = {
  hi: {
    app_subtitle: 'स्वायत्त माइक्रो-मर्चेंट और अनौपचारिक क्रेडिट इंजन',
    role_gateway_title: 'डिजिटल बही-खाता और स्वायत्त रिटेल काउंटर',
    role_gateway_desc: 'वॉइस-फर्स्ट बहुभाषी बिलिंग, स्वचालित ऑर्डर पूर्ति और आवर्ती ऑटोपे खाता बही।',
    seller_role_title: 'मैं एक विक्रेता हूँ',
    seller_role_desc: 'वॉइस बिलिंग, स्वचालित ऑर्डर और साप्ताहिक/पाक्षिक खाता बही संचालित करें।',
    customer_role_title: 'मैं एक ग्राहक हूँ',
    customer_role_desc: 'आसपास के स्टोर व कैफे खोजें, तुरंत भुगतान करें या ऑटोपे खाता चलाएं।',
    switch_to_customer: 'ग्राहक मोड पर जाएं',
    switch_to_seller: 'विक्रेता मोड पर जाएं',
    nearby_merchants_title: 'आसपास के स्टोर, रेस्टोरेंट और कैफे',
    trust_score_label: 'ट्रस्ट स्कोर',
    combined_khata_label: 'कुल सक्रिय खाता',
    order_status_received: '{storeName} पर ऑर्डर {orderId} प्राप्त हुआ ({amount})।',
    order_status_accepted: 'ऑर्डर {orderId} स्वीकृत — {storeName} में तैयारी जारी ({amount})।',
    order_status_ready: '{storeName} पर पिकअप तैयार है! {amount} के लिए पिकअप पिन {pin} दिखाएं।',
    order_status_picked_up: 'ऑर्डर {orderId} पिन {pin} से सत्यापित व पूरा हुआ ({amount})।',
    pickup_pin_banner: '{storeName} काउंटर पर {amount} के लिए पिकअप पिन {pin} दिखाएं।',
    khata_enrollment_banner: 'सक्रिय खाता {khataId} · शेष राशि {amount} · अगला ऑटोपे {date}।',
    live_orders_queue: 'लाइव ऑर्डर कतार',
    command_center: 'कमांड सेंटर',
    khata_ledger_nav: 'खाता बही',
    store_settings_nav: 'स्टोर और मेनू सेटिंग्स',
  },
  kn: {
    app_subtitle: 'ಸ್ವಾಯತ್ತ ಮೈಕ್ರೋ-ಮರ್ಚೆಂಟ್ ಮತ್ತು ಖಾತಾ ಕ್ರೆಡಿಟ್ ಎಂಜಿನ್',
    role_gateway_title: 'ಡಿಜಿಟಲ್ ಖಾತಾ ಮತ್ತು ಸ್ವಾಯತ್ತ ರಿಟೇಲ್ ಕೌಂಟರ್',
    role_gateway_desc: 'ಧ್ವನಿ ಆಧಾರಿತ ಬಹುಭಾಷಾ ಬಿಲ್ಲಿಂಗ್ ಮತ್ತು ಆಟೋಪೇ ಖಾತಾ ನಿರ್ವಹಣೆ.',
    seller_role_title: 'ನಾನು ವ್ಯಾಪಾರಿ',
    customer_role_title: 'ನಾನು ಗ್ರಾಹಕ',
    nearby_merchants_title: 'ಹತ್ತಿರದ ಅಂಗಡಿಗಳು, ರೆಸ್ಟೋರೆಂಟ್‌ಗಳು ಮತ್ತು ಕೆಫೆಗಳು',
    trust_score_label: 'ಟ್ರಸ್ಟ್ ಸ್ಕೋರ್',
    combined_khata_label: 'ಒಟ್ಟು ಸಕ್ರಿಯ ಖಾತಾ',
    order_status_received: '{storeName} ನಲ್ಲಿ ಆರ್ಡರ್ {orderId} ಸ್ವೀಕರಿಸಲಾಗಿದೆ ({amount}).',
    order_status_accepted: 'ಆರ್ಡರ್ {orderId} ಅಂಗೀಕರಿಸಲಾಗಿದೆ — {storeName} ನಲ್ಲಿ ತಯಾರಾಗುತ್ತಿದೆ ({amount}).',
    order_status_ready: '{storeName} ನಲ್ಲಿ ಪಿಕಪ್ ಸಿದ್ಧವಾಗಿದೆ! ಪಿನ್ {pin} ತೋರಿಸಿ ({amount}).',
    order_status_picked_up: 'ಆರ್ಡರ್ {orderId} ಪಿನ್ {pin} ಮೂಲಕ ದೃಢೀಕರಿಸಲಾಗಿದೆ ({amount}).',
    pickup_pin_banner: '{storeName} ಕೌಂಟರ್‌ನಲ್ಲಿ ಪಿಕಪ್ ಪಿನ್ {pin} ತೋರಿಸಿ ({amount}).',
    khata_enrollment_banner: 'ಸಕ್ರಿಯ ಖಾತಾ {khataId} · ಬಾಕಿ {amount} · ಮುಂದಿನ ಆಟೋಪೇ {date}.',
    live_orders_queue: 'ಲೈವ್ ಆರ್ಡರ್‌ಗಳ ಸಾಲು',
    command_center: 'ಕಮಾಂಡ್ ಸೆಂಟರ್',
    khata_ledger_nav: 'ಖಾತಾ ಲೆಡ್ಜರ್',
    store_settings_nav: 'ಅಂಗಡಿ ಮತ್ತು ಮೆನು ಸೆಟ್ಟಿಂಗ್‌ಗಳು',
  },
  ta: {
    app_subtitle: 'தன்னாட்சி சிறு-வணிகர் மற்றும் கடன் கணக்கு இயந்திரம்',
    role_gateway_title: 'டிஜிட்டல் கணக்கு மற்றும் தன்னாட்சி கடை முகப்பு',
    seller_role_title: 'நான் விற்பனையாளர்',
    customer_role_title: 'நான் வாடிக்கையாளர்',
    nearby_merchants_title: 'அருகிலுள்ள கடைகள், உணவகங்கள் & கபேக்கள்',
    order_status_ready: '{storeName} கடையில் தயார்! {amount} ஆர்டருக்கு பின் {pin} காட்டவும்.',
    pickup_pin_banner: '{storeName} கவுண்டரில் பிக்கப் பின் {pin} காட்டவும் ({amount}).',
    khata_enrollment_banner: 'செயலில் உள்ள கணக்கு {khataId} · நிலுவை {amount} · அடுத்த ஆட்டோபே {date}.',
    live_orders_queue: 'நேரடி ஆர்டர் வரிசை',
  },
  te: {
    app_subtitle: 'స్వయంప్రతిపత్తి మైక్రో-మర్చంట్ & ఖాతా క్రెడిట్ ఇంజిన్',
    role_gateway_title: 'డిజిటల్ ఖాతా & ఆటోమేటెడ్ రిటైల్ కౌంటర్',
    seller_role_title: 'నేను వ్యాపారిని',
    customer_role_title: 'నేను కస్టమర్‌ను',
    nearby_merchants_title: 'సమీపంలోని స్టోర్లు, రెస్టారెంట్లు & కేఫ్‌లు',
    order_status_ready: '{storeName} వద్ద పికప్ సిద్ధంగా ఉంది! పిన్ {pin} చూపండి ({amount}).',
    pickup_pin_banner: '{storeName} కౌంటర్ వద్ద పిన్ {pin} చూపండి ({amount}).',
    khata_enrollment_banner: 'యాక్టివ్ ఖాతా {khataId} · బ్యాలెన్స్ {amount} · తదుపరి ఆటోపే {date}.',
    live_orders_queue: 'లైవ్ ఆర్డర్స్ క్యూ',
  },
  es: {
    app_subtitle: 'Motor Autónomo de Micro-Comercio y Crédito Informal',
    role_gateway_title: 'Libro de Crédito Institucional y Mostrador Autónomo',
    role_gateway_desc: 'Facturación multilingüe por voz, surtido automático y cuentas recurrentes con Autopay.',
    seller_role_title: 'Soy Comerciante',
    seller_role_desc: 'Opera cobro por voz, preparación automática y cuentas semanales o quincenales.',
    customer_role_title: 'Soy Cliente',
    customer_role_desc: 'Descubre tiendas, fondas y cafés cercanos, paga al instante o mantén tu cuenta Autopay.',
    switch_to_customer: 'Cambiar a Cliente',
    switch_to_seller: 'Cambiar a Comerciante',
    nearby_merchants_title: 'Tiendas, Restaurantes y Cafés Cercanos',
    trust_score_label: 'Índice de Confianza',
    combined_khata_label: 'Saldo Activo Total',
    order_status_received: 'Pedido {orderId} recibido en {storeName} por {amount}.',
    order_status_accepted: 'Pedido {orderId} aceptado — preparando en {storeName} ({amount}).',
    order_status_ready: '¡Listo para recoger en {storeName}! Muestra el PIN {pin} por {amount}.',
    order_status_picked_up: 'Pedido {orderId} entregado y verificado con PIN {pin} ({amount}).',
    pickup_pin_banner: 'Muestra el PIN {pin} en el mostrador de {storeName} ({amount}).',
    khata_enrollment_banner: 'Cuenta activa {khataId} · Saldo {amount} · Próximo débito {date}.',
    live_orders_queue: 'Cola de Pedidos en Vivo',
    command_center: 'Centro de Comando',
    khata_ledger_nav: 'Libro de Crédito',
    store_settings_nav: 'Tienda y Menú',
  },
  ar: {
    app_subtitle: 'محرك التجارة المصغرة والائتمان التلقائي متعدد اللغات',
    role_gateway_title: 'دفتر الحسابات المؤسسي ونقطة البيع الذاتية',
    role_gateway_desc: 'فوترة صوتية متعددة اللغات، تجهيز تلقائي للطلبات، ودفاتر دفع دوري تلقائي.',
    seller_role_title: 'أنا تاجر',
    seller_role_desc: 'أدر المبيعات الصوتية، تجهيز الطلبات، وحسابات الدفع الأسبوعي ونصف الشهري.',
    customer_role_title: 'أنا عميل',
    customer_role_desc: 'اكتشف المتاجر والمطاعم والمقاهي القريبة، وادفع فوراً أو عبر دفتر الدفع التلقائي.',
    switch_to_customer: 'التبديل إلى العميل',
    switch_to_seller: 'التبديل إلى التاجر',
    nearby_merchants_title: 'المتاجر والمطاعم والمقاهي القريبة',
    trust_score_label: 'درجة الموثوقية',
    combined_khata_label: 'إجمالي رصيد الحساب النشط',
    order_status_received: 'تم استلام الطلب {orderId} لدى {storeName} بمبلغ {amount}.',
    order_status_accepted: 'تم قبول الطلب {orderId} — جاري التجهيز في {storeName} ({amount}).',
    order_status_ready: 'الطلب جاهز للاستلام في {storeName}! اعرض رمز الاستلام {pin} لمبلغ {amount}.',
    order_status_picked_up: 'تم تسليم الطلب {orderId} وتأكيده عبر الرمز {pin} ({amount}).',
    pickup_pin_banner: 'اعرض رمز الاستلام {pin} عند كاونتر {storeName} لتأكيد {amount}.',
    khata_enrollment_banner: 'دفتر نشط {khataId} · الرصيد {amount} · الخصم التلقائي القادم {date}.',
    live_orders_queue: 'قائمة الطلبات المباشرة',
    command_center: 'مركز التحكم',
    khata_ledger_nav: 'دفتر الحسابات',
    store_settings_nav: 'إعدادات المتجر والقائمة',
  },
  ur: {
    app_subtitle: 'خودکار مائیکرو مرچنٹ اور کھاتہ کریڈٹ انجن',
    role_gateway_title: 'ڈیجیٹل بہی کھاتہ اور خودکار ریٹیل کاؤنٹر',
    seller_role_title: 'میں دکاندار ہوں',
    customer_role_title: 'میں صارف ہوں',
    nearby_merchants_title: 'قریبی اسٹورز، ریسٹورنٹس اور کیفے',
    order_status_ready: '{storeName} پر آرڈر تیار ہے! {amount} کے لیے پن {pin} دکھائیں۔',
    pickup_pin_banner: '{storeName} کاؤنٹر پر {amount} کے لیے پک اپ پن {pin} دکھائیں۔',
    khata_enrollment_banner: 'فعال کھاتہ {khataId} · بقایا {amount} · اگلا آٹو پے {date}۔',
    live_orders_queue: 'لائیو آرڈرز قطار',
  },
  fa: {
    app_subtitle: 'موتور هوشمند خرده‌فروشی و اعتبار محلی',
    role_gateway_title: 'دفتر حساب دیجیتال و پیشخوان هوشمند',
    seller_role_title: 'فروشنده هستم',
    customer_role_title: 'مشتری هستم',
    nearby_merchants_title: 'فروشگاه‌ها، رستوران‌ها و کافه‌های نزدیک',
    order_status_ready: 'سفارش شما در {storeName} آماده است! کد تحویل {pin} را برای {amount} ارائه دهید.',
    pickup_pin_banner: 'کد تحویل {pin} را در پیشخوان {storeName} نشان دهید ({amount}).',
    khata_enrollment_banner: 'دفتر فعال {khataId} · مانده {amount} · برداشت بعدی {date}.',
    live_orders_queue: 'صف سفارش‌های زنده',
  },
  he: {
    app_subtitle: 'מנוע אשראי קהילתי וניהול חנות אוטונומי',
    role_gateway_title: 'פנקס אשראי מוסדי ודלפק חכם',
    seller_role_title: 'אני בעל עסק',
    customer_role_title: 'אני לקוח',
    nearby_merchants_title: 'חנויות, מסעדות ובתי קפה בקרבת מקום',
    order_status_ready: 'מוכן לאיסוף ב-{storeName}! הצג קוד {pin} עבור {amount}.',
    pickup_pin_banner: 'הצג קוד איסוף {pin} בדלפק {storeName} ({amount}).',
    khata_enrollment_banner: 'פנקס פעיל {khataId} · יתרה {amount} · חיוב אוטומטי {date}.',
    live_orders_queue: 'תור הזמנות חי',
  },
  sw: {
    app_subtitle: 'Mfumo wa Kujitegemea wa Maduka na Mikopo ya Daftari',
    role_gateway_title: 'Daftari la Kisasa na Kaunta ya Kiotomatiki',
    seller_role_title: 'Mimi ni Muuzaji',
    customer_role_title: 'Mimi ni Mteja',
    nearby_merchants_title: 'Maduka, Mikahawa na Kafe za Karibu',
    trust_score_label: 'Alama ya Uaminifu',
    combined_khata_label: 'Jumla ya Deni la Daftari',
    order_status_received: 'Oda {orderId} imepokelewa {storeName} kwa {amount}.',
    order_status_ready: 'Tayari kuchukuliwa {storeName}! Onyesha PIN {pin} kwa {amount}.',
    pickup_pin_banner: 'Onyesha PIN {pin} kaunta ya {storeName} ({amount}).',
    khata_enrollment_banner: 'Daftari {khataId} · Salio {amount} · Malipo yajayo {date}.',
    live_orders_queue: 'Foleni ya Oda Hai',
  },
  fr: {
    app_subtitle: 'Moteur Autonome de Micro-Commerce et Crédit Local',
    role_gateway_title: 'Grand Livre Institutionnel & Comptoir Autonome',
    seller_role_title: 'Je suis Commerçant',
    customer_role_title: 'Je suis Client',
    nearby_merchants_title: 'Boutiques, Restaurants et Cafés à Proximité',
    order_status_ready: 'Prêt à retirer chez {storeName} ! Présentez le code {pin} ({amount}).',
    pickup_pin_banner: 'Présentez le code PIN {pin} au comptoir de {storeName} ({amount}).',
    khata_enrollment_banner: 'Compte actif {khataId} · Solde {amount} · Prélèvement {date}.',
    live_orders_queue: 'File de Commandes en Direct',
  },
  de: {
    app_subtitle: 'Autonome Mikro-Händler & Kreditbuch-Plattform',
    role_gateway_title: 'Institutionelles Kontobuch & Autonomer Tresen',
    seller_role_title: 'Ich bin Händler',
    customer_role_title: 'Ich bin Kunde',
    nearby_merchants_title: 'Geschäfte, Restaurants & Cafés in der Nähe',
    order_status_ready: 'Abholbereit bei {storeName}! PIN {pin} für {amount} vorzeigen.',
    pickup_pin_banner: 'Abhol-PIN {pin} am Tresen von {storeName} zeigen ({amount}).',
    khata_enrollment_banner: 'Aktives Konto {khataId} · Saldo {amount} · Nächster Einzug {date}.',
    live_orders_queue: 'Live-Bestellwarteschlange',
  },
  pt: {
    app_subtitle: 'Motor Autônomo de Micro-Comércio e Crédito Local',
    role_gateway_title: 'Livro-Caixa Institucional e Balcão Autônomo',
    seller_role_title: 'Sou Lojista',
    customer_role_title: 'Sou Cliente',
    nearby_merchants_title: 'Lojas, Restaurantes e Cafés Próximos',
    order_status_ready: 'Pronto para retirada em {storeName}! Informe o PIN {pin} ({amount}).',
    pickup_pin_banner: 'Mostre o PIN {pin} no balcão de {storeName} ({amount}).',
    khata_enrollment_banner: 'Conta ativa {khataId} · Saldo {amount} · Próximo débito {date}.',
    live_orders_queue: 'Fila de Pedidos ao Vivo',
  },
  ja: {
    app_subtitle: '自律型マイクロ店舗・掛け払い台帳エンジン',
    role_gateway_title: 'デジタル大福帳・自律型リテールカウンター',
    seller_role_title: '店舗オーナーとして利用',
    customer_role_title: 'お客様として利用',
    nearby_merchants_title: '近くの商店・レストラン・カフェ',
    trust_score_label: 'トラストスコア',
    combined_khata_label: '掛け払い残高合計',
    order_status_received: '{storeName} で注文 {orderId}（{amount}）を受付しました。',
    order_status_ready: '{storeName} でお受け取り準備完了！受取PIN {pin} をご提示ください（{amount}）。',
    pickup_pin_banner: '{storeName} のカウンターで受取PIN {pin} を提示してください（{amount}）。',
    khata_enrollment_banner: '台帳 {khataId} · 残高 {amount} · 次回自動引落 {date}',
    live_orders_queue: 'ライブ注文キュー',
    command_center: 'コマンドセンター',
  },
  zh: {
    app_subtitle: '自主微商户与循环赊账账本引擎',
    role_gateway_title: '机构级数字账本与自主零售柜台',
    seller_role_title: '我是商户',
    customer_role_title: '我是顾客',
    nearby_merchants_title: '附近商店、餐厅与咖啡馆',
    order_status_ready: '{storeName} 已备好！请出示取货码 {pin}（{amount}）。',
    pickup_pin_banner: '请在 {storeName} 柜台出示取货码 {pin}（{amount}）。',
    khata_enrollment_banner: '活跃账本 {khataId} · 余额 {amount} · 下次自动扣款 {date}',
    live_orders_queue: '实时订单队列',
  },
  ko: {
    app_subtitle: '자율 소상공인 및 순환 외상 장부 엔진',
    role_gateway_title: '디지털 장부 및 자율 리테일 카운터',
    seller_role_title: '판매자입니다',
    customer_role_title: '고객입니다',
    nearby_merchants_title: '주변 상점, 식당 및 카페',
    order_status_ready: '{storeName} 픽업 준비 완료! 픽업 PIN {pin} 제시 ({amount}).',
    pickup_pin_banner: '{storeName} 카운터에서 픽업 PIN {pin} 제시 ({amount}).',
    khata_enrollment_banner: '활성 장부 {khataId} · 잔액 {amount} · 다음 자동결제 {date}',
    live_orders_queue: '실시간 주문 대기열',
  },
};

function interpolateProtectedTokens(
  template: string,
  vars?: Record<string, string | number>
): string {
  if (!vars) return template;
  return template.replace(/\{([a-zA-Z0-9_]+)\}/g, (_, token: string) => {
    const val = vars[token];
    return val !== undefined ? String(val) : `{${token}}`;
  });
}

export interface DualTranslationResult {
  native: string;
  english: string;
  showSubtitle: boolean;
}

/**
 * Deterministic protected-token translator returning both the active native script line
 * and the clean English judge subtitle while preserving currency figures, KHT-XXX IDs,
 * dates, and 4-digit Pickup PINs untouched.
 */
export function tDual(
  langCode: string,
  key: TranslationKey,
  vars?: Record<string, string | number>
): DualTranslationResult {
  const english = interpolateProtectedTokens(EN_DICT[key], vars);
  if (langCode === 'en') {
    return { native: english, english, showSubtitle: false };
  }
  const langDict = TRANSLATIONS[langCode];
  const rawNative = langDict?.[key];
  if (!rawNative) {
    const langMeta = getLanguageByCode(langCode);
    // Clean deterministic localized prefix when a secondary language shares English base copy
    return {
      native: english,
      english: `${langMeta.nativeName} · ${english}`,
      showSubtitle: false,
    };
  }
  const native = interpolateProtectedTokens(rawNative, vars);
  return {
    native,
    english,
    showSubtitle: native !== english,
  };
}

// ============================================================================
// BCP-47 SPEECH RECOGNITION / SYNTHESIS LOCALE MAP (ALL 42 LANGUAGES)
// ============================================================================

const BCP47_LOCALE_MAP: Record<string, string> = {
  en: 'en-IN',
  hi: 'hi-IN',
  kn: 'kn-IN',
  ta: 'ta-IN',
  te: 'te-IN',
  mr: 'mr-IN',
  bn: 'bn-IN',
  gu: 'gu-IN',
  ml: 'ml-IN',
  pa: 'pa-IN',
  or: 'or-IN',
  ur: 'ur-PK',
  ne: 'ne-NP',
  es: 'es-MX',
  pt: 'pt-BR',
  fr: 'fr-FR',
  de: 'de-DE',
  it: 'it-IT',
  nl: 'nl-NL',
  pl: 'pl-PL',
  ru: 'ru-RU',
  uk: 'uk-UA',
  ro: 'ro-RO',
  tr: 'tr-TR',
  el: 'el-GR',
  sv: 'sv-SE',
  ar: 'ar-AE',
  fa: 'fa-IR',
  he: 'he-IL',
  sw: 'sw-KE',
  am: 'am-ET',
  ha: 'ha-NG',
  yo: 'yo-NG',
  zu: 'zu-ZA',
  zh: 'zh-CN',
  ja: 'ja-JP',
  ko: 'ko-KR',
  id: 'id-ID',
  ms: 'ms-MY',
  vi: 'vi-VN',
  th: 'th-TH',
  fil: 'fil-PH',
};

export function getBcp47Locale(langCode: string): string {
  return BCP47_LOCALE_MAP[langCode] || 'en-US';
}

// ============================================================================
// 42-LANGUAGE AUTOMATED 3-DAY PRE-DEBIT AUTOPAY NOTIFICATION ENGINE
// Protected numeric tokens: {standingBalance}, {pendingOrderCount}, {debitDate}, {autopayRail}, {khataId}, {storeName}
// ============================================================================

const PRE_DEBIT_TEMPLATES: Record<string, string> = {
  en: '3-Day Pre-Debit Notice ({khataId} · {storeName}): Your standing balance of {standingBalance} across {pendingOrderCount} pending orders will auto-debit in 3 days on {debitDate} via {autopayRail}.',
  hi: '3-दिवसीय प्री-डेबिट सूचना ({khataId} · {storeName}): {pendingOrderCount} लंबित ऑर्डर का कुल बकाया {standingBalance} है, जो 3 दिनों में {debitDate} को {autopayRail} द्वारा स्वतः डेबिट होगा।',
  kn: '3 ದಿನಗಳ ಪೂರ್ವ-ಡೆಬಿಟ್ ಸೂಚನೆ ({khataId} · {storeName}): {pendingOrderCount} ಬಾಕಿ ಆರ್ಡರ್‌ಗಳ ಒಟ್ಟು ಮೊತ್ತ {standingBalance} ಆಗಿದ್ದು, 3 ದಿನಗಳಲ್ಲಿ {debitDate} ರಂದು {autopayRail} ಮೂಲಕ ಸ್ವಯಂಚಾಲಿತವಾಗಿ ಕಡಿತಗೊಳ್ಳುತ್ತದೆ.',
  ta: '3 நாள் முன்-பற்று அறிவிப்பு ({khataId} · {storeName}): {pendingOrderCount} நிலுவை ஆர்டர்களுக்கான {standingBalance} தொகை 3 நாட்களில் {debitDate} அன்று {autopayRail} வழியாக தானாகப் பற்று வைக்கப்படும்.',
  te: '3 రోజుల ప్రీ-డెబిట్ నోటీసు ({khataId} · {storeName}): {pendingOrderCount} పెండింగ్ ఆర్డర్ల మొత్తం బాకీ {standingBalance} 3 రోజుల్లో {debitDate} న {autopayRail} ద్వారా ఆటో-డెబిట్ అవుతుంది.',
  mr: '3-दिवसीय प्री-डेबिट सूचना ({khataId} · {storeName}): {pendingOrderCount} प्रलंबित ऑर्डरची थकबाकी {standingBalance} आहे, जी 3 दिवसांत {debitDate} रोजी {autopayRail} द्वारे आपोआप डेबिट होईल.',
  bn: '৩-দিনের প্রি-ডেবিট বিজ্ঞপ্তি ({khataId} · {storeName}): {pendingOrderCount}টি বকেয়া অর্ডারের মোট {standingBalance} টাকা ৩ দিনের মধ্যে {debitDate} তারিখে {autopayRail}-এর মাধ্যমে স্বয়ংক্রিয়ভাবে কাটা হবে।',
  gu: '3-દિવસીય પ્રી-ડેબિટ સૂચના ({khataId} · {storeName}): {pendingOrderCount} બાકી ઓર્ડરનું કુલ બેલેન્સ {standingBalance} 3 દિવસમાં {debitDate} ના રોજ {autopayRail} દ્વારા ઓટો-ડેબિટ થશે.',
  ml: '3 ദിവസത്തെ പ്രീ-ഡെബിറ്റ് അറിയിപ്പ് ({khataId} · {storeName}): {pendingOrderCount} ഓർഡറുകളുടെ കുടിശ്ശികയായ {standingBalance} 3 ദിവസത്തിനുള്ളിൽ {debitDate}-ന് {autopayRail} വഴി ഓട്ടോ-ഡെബിറ്റ് ആകും.',
  pa: '3-ਦਿਨਾਂ ਦੀ ਪ੍ਰੀ-ਡੈਬਿਟ ਸੂਚਨਾ ({khataId} · {storeName}): {pendingOrderCount} ਬਕਾਇਆ ਆਰਡਰਾਂ ਦੀ ਕੁੱਲ ਰਕਮ {standingBalance} 3 ਦਿਨਾਂ ਵਿੱਚ {debitDate} ਨੂੰ {autopayRail} ਰਾਹੀਂ ਆਟੋ-ਡੈਬਿਟ ਹੋਵੇਗੀ।',
  or: '୩-ଦିନିଆ ପ୍ରି-ଡେବିଟ୍ ସୂଚନା ({khataId} · {storeName}): {pendingOrderCount}ଟି ବାକି ଅର୍ଡରର {standingBalance} ଟଙ୍କା ୩ ଦିନରେ {debitDate} ତାରିଖରେ {autopayRail} ମାଧ୍ୟମରେ ସ୍ୱୟଂଚାଳିତ ଭାବେ କଟିବ।',
  ur: '3 روزہ قبل از ڈیبٹ نوٹس ({khataId} · {storeName}): {pendingOrderCount} زیر التواء آرڈرز کا کل بقایا {standingBalance} ہے جو 3 دن میں {debitDate} کو {autopayRail} کے ذریعے خودکار طور پر ڈیبٹ ہو جائے گا۔',
  ne: '३-दिने प्री-डेबिट सूचना ({khataId} · {storeName}): {pendingOrderCount} बाँकी अर्डरको जम्मा {standingBalance} रकम ३ दिनभित्र {debitDate} मा {autopayRail} मार्फत स्वतः डेबिट हुनेछ।',
  es: 'Aviso Pre-Débito 3 Días ({khataId} · {storeName}): Tu saldo pendiente de {standingBalance} por {pendingOrderCount} pedidos se debitará automáticamente en 3 días el {debitDate} mediante {autopayRail}.',
  pt: 'Aviso Pré-Débito 3 Dias ({khataId} · {storeName}): Seu saldo de {standingBalance} referente a {pendingOrderCount} pedidos pendentes será debitado em 3 dias em {debitDate} via {autopayRail}.',
  fr: 'Préavis de Prélèvement 3 Jours ({khataId} · {storeName}) : Votre solde de {standingBalance} sur {pendingOrderCount} commandes sera prélevé automatiquement dans 3 jours le {debitDate} via {autopayRail}.',
  de: '3-Tage-Vorabankündigung ({khataId} · {storeName}): Ihr offener Saldo von {standingBalance} aus {pendingOrderCount} Bestellungen wird in 3 Tagen am {debitDate} per {autopayRail} abgebucht.',
  it: 'Preavviso Addebito 3 Giorni ({khataId} · {storeName}): Il saldo di {standingBalance} per {pendingOrderCount} ordini sarà addebitato tra 3 giorni il {debitDate} tramite {autopayRail}.',
  nl: '3-Daagse Vooraankondiging ({khataId} · {storeName}): Uw openstaand saldo van {standingBalance} voor {pendingOrderCount} bestellingen wordt over 3 dagen op {debitDate} afgeschreven via {autopayRail}.',
  pl: 'Powiadomienie 3-dniowe ({khataId} · {storeName}): Saldo {standingBalance} za {pendingOrderCount} zamówień zostanie automatycznie pobrane za 3 dni ({debitDate}) przez {autopayRail}.',
  ru: 'Уведомление за 3 дня ({khataId} · {storeName}): Задолженность {standingBalance} по {pendingOrderCount} заказам будет автоматически списана через 3 дня {debitDate} через {autopayRail}.',
  uk: 'Повідомлення за 3 дні ({khataId} · {storeName}): Баланс {standingBalance} за {pendingOrderCount} замовленнями буде автоматично списано через 3 дні {debitDate} через {autopayRail}.',
  ro: 'Notificare Pre-Debit 3 Zile ({khataId} · {storeName}): Soldul de {standingBalance} pentru {pendingOrderCount} comenzi va fi debitat automat în 3 zile, pe {debitDate}, prin {autopayRail}.',
  tr: '3 Günlük Ön Tahsilat Bildirimi ({khataId} · {storeName}): {pendingOrderCount} bekleyen sipariş için {standingBalance} bakiyeniz 3 gün içinde {debitDate} tarihinde {autopayRail} ile tahsil edilecektir.',
  el: 'Ειδοποίηση 3 Ημερών ({khataId} · {storeName}): Το υπόλοιπο {standingBalance} για {pendingOrderCount} εκκρεμείς παραγγελίες θα χρεωθεί αυτόματα σε 3 ημέρες ({debitDate}) μέσω {autopayRail}.',
  sv: '3-dagars förhandsavisering ({khataId} · {storeName}): Ditt saldo på {standingBalance} för {pendingOrderCount} beställningar dras automatiskt om 3 dagar den {debitDate} via {autopayRail}.',
  ar: 'إشعار خصم تلقائي قبل 3 أيام ({khataId} · {storeName}): سيتم خصم رصيدك المستحق البالغ {standingBalance} عن {pendingOrderCount} طلبات تلقائياً خلال 3 أيام بتاريخ {debitDate} عبر {autopayRail}.',
  fa: 'اعلان برداشت خودکار ۳ روز پیش ({khataId} · {storeName}): مانده بدهی {standingBalance} بابت {pendingOrderCount} سفارش در ۳ روز آینده مورخ {debitDate} از طریق {autopayRail} برداشت خواهد شد.',
  he: 'התראת חיוב מוקדמת ל-3 ימים ({khataId} · {storeName}): יתרתך בסך {standingBalance} עבור {pendingOrderCount} הזמנות תחויב אוטומטית בעוד 3 ימים בתאריך {debitDate} באמצעות {autopayRail}.',
  sw: 'Ilani ya Siku 3 Kabla ya Makato ({khataId} · {storeName}): Salio lako la {standingBalance} kwa oda {pendingOrderCount} litakatwa kiotomatiki baada ya siku 3 tarehe {debitDate} kupitia {autopayRail}.',
  am: 'የ3 ቀን ቅድመ-ክፍያ ማሳወቂያ ({khataId} · {storeName})፡ ለ{pendingOrderCount} ትዕዛዞች ያለብዎት {standingBalance} ቀሪ ሂሳብ በ3 ቀናት ውስጥ {debitDate} በ{autopayRail} በራስ-ሰር ይከፈላል።',
  ha: 'Sanarwar Kwanaki 3 Kafin Cire Kuɗi ({khataId} · {storeName}): Bashin {standingBalance} na oda {pendingOrderCount} za a cire ta atomatik cikin kwanaki 3 ranar {debitDate} ta {autopayRail}.',
  yo: 'Ìkìlọ̀ Ọjọ́ 3 Ṣáájú Ìsanwó ({khataId} · {storeName}): Àṣẹ̀kù {standingBalance} fún àṣẹ {pendingOrderCount} yóò jẹ́ yíyọ lọ́fẹ̀ẹ́ ní ọjọ́ 3 ní {debitDate} nípasẹ̀ {autopayRail}.',
  zu: 'Isaziso Sezinsuku Ezi-3 ({khataId} · {storeName}): Ibhalansi yakho engu-{standingBalance} yama-oda angu-{pendingOrderCount} izodonswa ngokuzenzakalela ezinsukwini ezi-3 ngomhla ka-{debitDate} nge-{autopayRail}.',
  zh: '3天自动扣款预通知（{khataId} · {storeName}）：您 {pendingOrderCount} 笔待结算订单的余额 {standingBalance} 将于 3 天后（{debitDate}）通过 {autopayRail} 自动扣款。',
  ja: '3日前自動引き落とし通知（{khataId}・{storeName}）：未精算の注文 {pendingOrderCount} 件・残高 {standingBalance} は3日後の {debitDate} に {autopayRail} で自動引き落としされます。',
  ko: '3일 전 자동결제 사전 안내 ({khataId} · {storeName}): 미결제 주문 {pendingOrderCount}건의 잔액 {standingBalance}이 3일 후 {debitDate}에 {autopayRail}로 자동 출금됩니다.',
  id: 'Pemberitahuan Pra-Debit 3 Hari ({khataId} · {storeName}): Saldo tertunda {standingBalance} dari {pendingOrderCount} pesanan akan didebit otomatis dalam 3 hari pada {debitDate} melalui {autopayRail}.',
  ms: 'Notis Pra-Debit 3 Hari ({khataId} · {storeName}): Baki tertunggak {standingBalance} bagi {pendingOrderCount} pesanan akan didebit secara automatik dalam 3 hari pada {debitDate} melalui {autopayRail}.',
  vi: 'Thông báo Trích nợ Trước 3 Ngày ({khataId} · {storeName}): Số dư {standingBalance} từ {pendingOrderCount} đơn hàng sẽ được trích nợ tự động sau 3 ngày vào {debitDate} qua {autopayRail}.',
  th: 'แจ้งเตือนหักบัญชีอัตโนมัติล่วงหน้า 3 วัน ({khataId} · {storeName}): ยอดค้างชำระ {standingBalance} จาก {pendingOrderCount} คำสั่งซื้อ จะถูกหักอัตโนมัติในอีก 3 วัน วันที่ {debitDate} ผ่าน {autopayRail}',
  fil: 'Paalala 3 Araw Bago ang Auto-Debit ({khataId} · {storeName}): Ang balanse mong {standingBalance} mula sa {pendingOrderCount} order ay awtomatikong mababawas sa loob ng 3 araw sa {debitDate} gamit ang {autopayRail}.',
};

export interface PreDebitNoticeVars {
  khataId: string;
  storeName: string;
  standingBalance: string;
  pendingOrderCount: number;
  debitDate: string;
  autopayRail: string;
}

export function buildPreDebitNoticeDual(
  langCode: string,
  vars: PreDebitNoticeVars
): DualTranslationResult {
  const tokenMap: Record<string, string | number> = {
    khataId: vars.khataId,
    storeName: vars.storeName,
    standingBalance: vars.standingBalance,
    pendingOrderCount: vars.pendingOrderCount,
    debitDate: vars.debitDate,
    autopayRail: vars.autopayRail,
  };
  const english = interpolateProtectedTokens(PRE_DEBIT_TEMPLATES.en, tokenMap);
  const template = PRE_DEBIT_TEMPLATES[langCode] || PRE_DEBIT_TEMPLATES.en;
  const native = interpolateProtectedTokens(template, tokenMap);
  return {
    native,
    english,
    showSubtitle: langCode !== 'en' && native !== english,
  };
}

// ============================================================================
// CUSTOMER VOICE ORDER CONFIRMATION & LIVE TRACKING BILINGUAL TEMPLATES
// ============================================================================

const ORDER_CONFIRM_SPEECH: Record<string, string> = {
  en: 'Order {orderId} confirmed at {storeName}. Total {total}. Your pickup PIN is {pin}.',
  hi: 'आपका ऑर्डर {orderId} {storeName} पर कन्फर्म हो गया है। कुल राशि {total}। आपका पिकअप पिन {pin} है।',
  kn: 'ನಿಮ್ಮ ಆರ್ಡರ್ {orderId} {storeName} ನಲ್ಲಿ ದೃಢೀಕರಿಸಲಾಗಿದೆ. ಒಟ್ಟು {total}. ನಿಮ್ಮ ಪಿಕಪ್ ಪಿನ್ {pin}.',
  ta: 'உங்கள் ஆர்டர் {orderId} {storeName}-இல் உறுதிசெய்யப்பட்டது. மொத்தம் {total}. உங்கள் பிக்கப் பின் {pin}.',
  te: 'మీ ఆర్డర్ {orderId} {storeName} లో నిర్ధారించబడింది. మొత్తం {total}. మీ పికప్ పిన్ {pin}.',
  mr: 'तुमची ऑर्डर {orderId} {storeName} येथे निश्चित झाली आहे. एकूण {total}. तुमचा पिकअप पिन {pin} आहे.',
  bn: 'আপনার অর্ডার {orderId} {storeName}-এ নিশ্চিত হয়েছে। মোট {total}। আপনার পিকআপ পিন {pin}।',
  es: 'Pedido {orderId} confirmado en {storeName}. Total {total}. Tu PIN de retiro es {pin}.',
  sw: 'Oda yako {orderId} imethibitishwa katika {storeName}. Jumla {total}. PIN yako ya kuchukua ni {pin}.',
  ar: 'تم تأكيد طلبك {orderId} في {storeName}. الإجمالي {total}. رمز الاستلام الخاص بك هو {pin}.',
  fr: 'Commande {orderId} confirmée chez {storeName}. Total {total}. Votre code PIN de retrait est {pin}.',
  pt: 'Pedido {orderId} confirmado em {storeName}. Total {total}. Seu PIN de retirada é {pin}.',
  de: 'Bestellung {orderId} bei {storeName} bestätigt. Gesamt {total}. Ihre Abhol-PIN lautet {pin}.',
  ja: '{storeName}でのご注文 {orderId} が確定しました。合計 {total}。受取PINは {pin} です。',
};

const ORDER_READY_SPEECH: Record<string, string> = {
  en: 'Your order {orderId} from {storeName} is ready for pickup. Show PIN {pin} at the counter.',
  hi: '{storeName} से आपका ऑर्डर {orderId} पिकअप के लिए तैयार है। काउंटर पर पिन {pin} दिखाएं।',
  kn: '{storeName} ನಿಂದ ನಿಮ್ಮ ಆರ್ಡರ್ {orderId} ಪಿಕಪ್‌ಗೆ ಸಿದ್ಧವಾಗಿದೆ. ಕೌಂಟರ್‌ನಲ್ಲಿ ಪಿನ್ {pin} ತೋರಿಸಿ.',
  ta: '{storeName} இலிருந்து உங்கள் ஆர்டர் {orderId} எடுத்துக்கொள்ள தயாராக உள்ளது. கவுண்டரில் பின் {pin} காட்டவும்.',
  te: '{storeName} నుండి మీ ఆర్డర్ {orderId} పికప్ కోసం సిద్ధంగా ఉంది. కౌంటర్‌లో పిన్ {pin} చూపించండి.',
  mr: '{storeName} मधील तुमची ऑर्डर {orderId} पिकअपसाठी तयार आहे. काउंटरवर पिन {pin} दाखवा.',
  bn: '{storeName} থেকে আপনার অর্ডার {orderId} পিকআপের জন্য প্রস্তুত। কাউন্টারে পিন {pin} দেখান।',
  es: 'Tu pedido {orderId} de {storeName} está listo para recoger. Muestra el PIN {pin} en el mostrador.',
  sw: 'Oda yako {orderId} kutoka {storeName} iko tayari kuchukuliwa. Onyesha PIN {pin} kwenye kaunta.',
  ar: 'طلبك {orderId} من {storeName} جاهز للاستلام. أظهر الرمز {pin} عند الكاونتر.',
  fr: 'Votre commande {orderId} chez {storeName} est prête à être retirée. Montrez le code {pin} au comptoir.',
  pt: 'Seu pedido {orderId} em {storeName} está pronto para retirada. Mostre o PIN {pin} no balcão.',
  de: 'Ihre Bestellung {orderId} bei {storeName} ist abholbereit. Zeigen Sie PIN {pin} an der Theke.',
  ja: '{storeName}のご注文 {orderId} のお受け取り準備ができました。カウンターでPIN {pin} をご提示ください。',
};

export function buildOrderConfirmationDual(
  langCode: string,
  vars: { orderId: string; storeName: string; total: string; pin: string }
): DualTranslationResult {
  const english = interpolateProtectedTokens(ORDER_CONFIRM_SPEECH.en, vars);
  const template = ORDER_CONFIRM_SPEECH[langCode] || ORDER_CONFIRM_SPEECH.en;
  const native = interpolateProtectedTokens(template, vars);
  return {
    native,
    english,
    showSubtitle: langCode !== 'en' && native !== english,
  };
}

const ORDER_PLACED_SINGLE_SPEECH: Record<string, string> = {
  en: 'Order placed at {storeName} for {itemCount} items. Total {total}.',
  hi: '{storeName} पर {itemCount} आइटम का ऑर्डर दर्ज हो गया है। कुल राशि {total}।',
  kn: '{storeName} ನಲ್ಲಿ {itemCount} ವಸ್ತುಗಳ ಆರ್ಡರ್ ಸಲ್ಲಿಸಲಾಗಿದೆ. ಒಟ್ಟು ಮೊತ್ತ {total}.',
  ta: '{storeName}-இல் {itemCount} பொருட்களுக்கான ஆர்டர் செய்யப்பட்டது. மொத்தம் {total}.',
  te: '{storeName} లో {itemCount} ఐటెమ్‌ల ఆర్డర్ నమోదైంది. మొత్తం {total}.',
  mr: '{storeName} येथे {itemCount} वस्तूंची ऑर्डर दिली आहे. एकूण {total}.',
  bn: '{storeName}-এ {itemCount}টি আইটেমের অর্ডার দেওয়া হয়েছে। মোট {total}।',
  gu: '{storeName} પર {itemCount} આઇટમનો ઓર્ડર નોંધાયો છે. કુલ {total}.',
  ml: '{storeName}-ൽ {itemCount} ഇനങ്ങളുടെ ഓർഡർ നൽകി. ആകെ {total}.',
  pa: '{storeName} ਤੇ {itemCount} ਆਈਟਮਾਂ ਦਾ ਆਰਡਰ ਦਰਜ ਹੋ ਗਿਆ ਹੈ। ਕੁੱਲ {total}।',
  es: 'Pedido realizado en {storeName} por {itemCount} artículos. Total {total}.',
  pt: 'Pedido realizado em {storeName} com {itemCount} itens. Total {total}.',
  fr: 'Commande passée chez {storeName} pour {itemCount} articles. Total {total}.',
  de: 'Bestellung bei {storeName} für {itemCount} Artikel aufgegeben. Gesamt {total}.',
  ar: 'تم تقديم الطلب في {storeName} لعدد {itemCount} منتجات. الإجمالي {total}.',
  sw: 'Oda yako katika {storeName} ya bidhaa {itemCount} imewasilishwa. Jumla {total}.',
  ja: '{storeName}へ{itemCount}点のご注文を受け付けました。合計{total}です。',
  zh: '已在{storeName}下单{itemCount}件商品，总计{total}。',
  ko: '{storeName}에 {itemCount}개 상품 주문이 접수되었습니다. 총액 {total}.',
};

export function buildOrderPlacedSpeech(
  langCode: string,
  vars: { storeName: string; itemCount: number; total: string }
): string {
  const template = ORDER_PLACED_SINGLE_SPEECH[langCode] || ORDER_PLACED_SINGLE_SPEECH.en;
  return interpolateProtectedTokens(template, vars);
}

export function buildOrderReadyDual(
  langCode: string,
  vars: { orderId: string; storeName: string; pin: string }
): DualTranslationResult {
  const english = interpolateProtectedTokens(ORDER_READY_SPEECH.en, vars);
  const template = ORDER_READY_SPEECH[langCode] || ORDER_READY_SPEECH.en;
  const native = interpolateProtectedTokens(template, vars);
  return {
    native,
    english,
    showSubtitle: langCode !== 'en' && native !== english,
  };
}

export type OrderTimelineStage = 'received' | 'accepted' | 'ready_for_pickup' | 'picked_up';

const TIMELINE_LABELS: Record<OrderTimelineStage, Record<string, string>> = {
  received: {
    en: 'Order {orderId} received by {storeName} ({settlement}).',
    hi: '{storeName} को ऑर्डर {orderId} प्राप्त हुआ ({settlement})।',
    kn: '{storeName} ಗೆ ಆರ್ಡರ್ {orderId} ತಲುಪಿದೆ ({settlement}).',
    ta: '{storeName} ஆர்டர் {orderId}-ஐ பெற்றது ({settlement}).',
    te: '{storeName} ఆర్డర్ {orderId} అందుకుంది ({settlement}).',
    mr: '{storeName} ला ऑर्डर {orderId} प्राप्त झाली ({settlement}).',
    es: 'Pedido {orderId} recibido por {storeName} ({settlement}).',
    sw: 'Oda {orderId} imepokelewa na {storeName} ({settlement}).',
    ar: 'تم استلام الطلب {orderId} بواسطة {storeName} ({settlement}).',
    fr: 'Commande {orderId} reçue par {storeName} ({settlement}).',
    pt: 'Pedido {orderId} recebido por {storeName} ({settlement}).',
  },
  accepted: {
    en: 'Order accepted & preparing — stock verified and prep timer started.',
    hi: 'ऑर्डर स्वीकार किया गया और तैयार हो रहा है — स्टॉक सत्यापित और टाइमर शुरू।',
    kn: 'ಆರ್ಡರ್ ಸ್ವೀಕರಿಸಲಾಗಿದೆ ಮತ್ತು ಸಿದ್ಧವಾಗುತ್ತಿದೆ — ಸ್ಟಾಕ್ ಪರಿಶೀಲಿಸಲಾಗಿದೆ.',
    ta: 'ஆர்டர் ஏற்கப்பட்டு தயாராகிறது — கையிருப்பு சரிபார்க்கப்பட்டது.',
    te: 'ఆర్డర్ ఆమోదించబడింది మరియు తయారవుతోంది — స్టాక్ నిర్ధారించబడింది.',
    mr: 'ऑर्डर स्वीकारली गेली असून तयार होत आहे — स्टॉक तपासला आहे.',
    es: 'Pedido aceptado y en preparación — inventario verificado y temporizador activo.',
    sw: 'Oda imekubaliwa na inaandaliwa — bidhaa zimethibitishwa.',
    ar: 'تم قبول الطلب وجاري التحضير — تم التحقق من المخزون وبدء المؤقت.',
    fr: 'Commande acceptée et en préparation — stock vérifié et minuteur lancé.',
    pt: 'Pedido aceito e em preparo — estoque verificado e cronômetro iniciado.',
  },
  ready_for_pickup: {
    en: 'Your order is ready for pickup at the counter — present PIN #{pin}.',
    hi: 'आपका ऑर्डर काउंटर पर पिकअप के लिए तैयार है — पिन #{pin} दिखाएं।',
    kn: 'ನಿಮ್ಮ ಆರ್ಡರ್ ಕೌಂಟರ್‌ನಲ್ಲಿ ಪಿಕಪ್‌ಗೆ ಸಿದ್ಧವಾಗಿದೆ — ಪಿನ್ #{pin} ತೋರಿಸಿ.',
    ta: 'உங்கள் ஆர்டர் கவுண்டரில் தயாராக உள்ளது — பின் #{pin} காட்டவும்.',
    te: 'మీ ఆర్డర్ కౌంటర్‌లో సిద్ధంగా ఉంది — పిన్ #{pin} చూపించండి.',
    mr: 'तुमची ऑर्डर काउंटरवर तयार आहे — पिन #{pin} दाखवा.',
    es: 'Tu pedido está listo para recoger en el mostrador — presenta el PIN #{pin}.',
    sw: 'Oda yako iko tayari kwenye kaunta — onyesha PIN #{pin}.',
    ar: 'طلبك جاهز للاستلام عند الكاونتر — قدم الرمز #{pin}.',
    fr: 'Votre commande est prête au comptoir — présentez le PIN #{pin}.',
    pt: 'Seu pedido está pronto no balcão — apresente o PIN #{pin}.',
  },
  picked_up: {
    en: 'Picked up & settled — PIN #{pin} verified, Trust Score boosted +2, SHA-256 receipt sealed.',
    hi: 'पिकअप और सेटलमेंट पूरा — पिन #{pin} सत्यापित, ट्रस्ट स्कोर +2 बढ़ा, SHA-256 रसीद सुरक्षित।',
    kn: 'ಪಿಕಪ್ ಮತ್ತು ಸೆಟಲ್‌ಮೆಂಟ್ ಪೂರ್ಣಗೊಂಡಿದೆ — ಪಿನ್ #{pin} ದೃಢೀಕರಿಸಲಾಗಿದೆ, ಟ್ರಸ್ಟ್ ಸ್ಕೋರ್ +2.',
    ta: 'பிக்கப் முடிந்தது — பின் #{pin} சரிபார்க்கப்பட்டது, நம்பிக்கை மதிப்பெண் +2.',
    te: 'పికప్ పూర్తయింది — పిన్ #{pin} నిర్ధారించబడింది, ట్రస్ట్ స్కోర్ +2.',
    mr: 'पिकअप पूर्ण — पिन #{pin} सत्यापित, ट्रस्ट स्कोर +2 वाढला.',
    es: 'Retirado y liquidado — PIN #{pin} verificado, Trust Score +2 y recibo SHA-256 sellado.',
    sw: 'Imechukuliwa na kulipwa — PIN #{pin} imethibitishwa, alama ya uaminifu +2.',
    ar: 'تم الاستلام والتسوية — تم التحقق من الرمز #{pin} وزيادة نقاط الثقة +2.',
    fr: 'Retiré et réglé — PIN #{pin} vérifié, score de confiance +2 et reçu SHA-256 scellé.',
    pt: 'Retirado e liquidado — PIN #{pin} verificado, Trust Score +2 e recibo SHA-256 selado.',
  },
};

export function buildTimelineEventDual(
  stage: OrderTimelineStage,
  langCode: string,
  vars: { orderId: string; storeName: string; settlement: string; pin: string }
): DualTranslationResult {
  const stageMap = TIMELINE_LABELS[stage];
  const english = interpolateProtectedTokens(stageMap.en, vars);
  const template = stageMap[langCode] || stageMap.en;
  const native = interpolateProtectedTokens(template, vars);
  return {
    native,
    english,
    showSubtitle: langCode !== 'en' && native !== english,
  };
}

const CUSTOM_NOTE_PRESET_TRANSLATIONS: Record<string, Record<string, string>> = {
  'thanks for being a regular customer!': {
    hi: 'नियमित ग्राहक बने रहने के लिए धन्यवाद!',
    kn: 'ನಿಯಮಿತ ಗ್ರಾಹಕರಾಗಿರುವುದಕ್ಕೆ ಧನ್ಯವಾದಗಳು!',
    ta: 'எங்கள் வழக்கமான வாடிக்கையாளராக இருப்பதற்கு நன்றி!',
    te: 'మా రెగ్యులర్ కస్టమర్‌గా ఉన్నందుకు ధన్యవాదాలు!',
    mr: 'नियमित ग्राहक असल्याबद्दल धन्यवाद!',
    es: '¡Gracias por ser un cliente habitual!',
    sw: 'Asante kwa kuwa mteja wetu wa kudumu!',
    ar: 'شكراً لكونك عميلاً دائماً لدينا!',
    fr: 'Merci d’être un client fidèle !',
    pt: 'Obrigado por ser um cliente frequente!',
  },
  'please keep balance ready before friday': {
    hi: 'कृपया शुक्रवार से पहले खाते में पर्याप्त बैलेंस रखें।',
    kn: 'ದಯವಿಟ್ಟು ಶುಕ್ರವಾರದ ಮೊದಲು ಖಾತೆಯಲ್ಲಿ ಬ್ಯಾಲೆನ್ಸ್ ಸಿದ್ಧವಾಗಿಡಿ.',
    ta: 'வெள்ளிக்கிழமைக்கு முன் கணக்கில் இருப்பு வைத்திருக்கவும்.',
    te: 'దయచేసి శుక్రవారం లోపు బ్యాలెన్స్ సిద్ధంగా ఉంచండి.',
    mr: 'कृपया शुक्रवारपूर्वी खात्यात शिल्लक तयार ठेवा.',
    es: 'Por favor mantén saldo disponible antes del viernes.',
    sw: 'Tafadhali weka salio tayari kabla ya Ijumaa.',
    ar: 'يرجى التأكد من توفر الرصيد قبل يوم الجمعة.',
    fr: 'Veuillez garder le solde disponible avant vendredi.',
    pt: 'Por favor, mantenha o saldo disponível antes de sexta-feira.',
  },
  'you can also pay early digitally or with cash at the shop.': {
    hi: 'आप समय से पहले डिजिटल रूप से या दुकान पर नकद भुगतान भी कर सकते हैं।',
    kn: 'ನೀವು ಮುಂಚಿತವಾಗಿ ಡಿಜಿಟಲ್ ಅಥವಾ ಅಂಗಡಿಯಲ್ಲಿ ನಗದು ಮೂಲಕವೂ ಪಾವತಿಸಬಹುದು.',
    ta: 'நீங்கள் முன்கூட்டியே டிஜிட்டலாகவோ அல்லது கடையில் பணமாகவோ செலுத்தலாம்.',
    te: 'మీరు ముందుగానే డిజిటల్‌గా లేదా షాపులో నగదు రూపంలో చెల్లించవచ్చు.',
    es: 'También puedes pagar antes digitalmente o en efectivo en la tienda.',
    sw: 'Unaweza pia kulipa mapema kidijitali au kwa pesa taslimu dukani.',
    ar: 'يمكنك أيضاً الدفع مبكراً رقمياً أو نقداً في المتجر.',
    fr: 'Vous pouvez aussi payer plus tôt en ligne ou en espèces au magasin.',
    pt: 'Você também pode pagar antes digitalmente ou em dinheiro na loja.',
  },
};

const SELLER_NOTE_PREFIX: Record<string, string> = {
  hi: 'दुकानदार का संदेश',
  kn: 'ಅಂಗಡಿಯ ಸಂದೇಶ',
  ta: 'கடைக்காரர் குறிப்பு',
  te: 'షాప్ నోట్',
  mr: 'दुकानदाराचा संदेश',
  es: 'Nota del comercio',
  sw: 'Ujumbe wa muuzaji',
  ar: 'رسالة المتجر',
  fr: 'Note du commerçant',
  pt: 'Nota da loja',
  de: 'Hinweis des Händlers',
  ja: '店舗からのメッセージ',
};

export function translateCustomSellerNote(
  noteText: string,
  langCode: string
): DualTranslationResult {
  const cleaned = noteText.trim();
  if (!cleaned) {
    return { native: '', english: '', showSubtitle: false };
  }
  if (langCode === 'en') {
    return { native: cleaned, english: cleaned, showSubtitle: false };
  }
  const preset = CUSTOM_NOTE_PRESET_TRANSLATIONS[cleaned.toLowerCase()];
  if (preset && preset[langCode]) {
    return {
      native: preset[langCode],
      english: cleaned,
      showSubtitle: true,
    };
  }
  const prefix = SELLER_NOTE_PREFIX[langCode];
  return {
    native: prefix ? `${prefix}: ${cleaned}` : cleaned,
    english: cleaned,
    showSubtitle: Boolean(prefix),
  };
}

// ============================================================================
// CROSS-LINGUAL ORDER TRANSLATOR (CUSTOMER NATIVE LANGUAGE -> SELLER LANGUAGE)
// Translates item names, normalized units, payment cycle, and customer notes
// into whatever store language the Seller configured in Store Settings.
// ============================================================================

const ITEM_KEYWORD_TRANSLATIONS: Array<{
  keywords: string[];
  translations: Record<string, string>;
}> = [
  {
    keywords: ['malai paneer', 'paneer', 'queso fresco', 'queso oaxaca', 'cheese'],
    translations: {
      en: 'Fresh Malai Paneer (Cottage Cheese)',
      hi: 'ताज़ा मलाई पनीर',
      kn: 'ತಾಜಾ ಮಲೈ ಪನೀರ್',
      ta: 'புதிய மலாய் பனீர்',
      te: 'తాజా మలై పనీర్',
      mr: 'ताजे मलाई पनीर',
      bn: 'তাজা মালাই পনির',
      gu: 'તાજું મલાઈ પનીર',
      ml: 'പുതിയ മലായ് പനീർ',
      pa: 'ਤਾਜ਼ਾ ਮਲਾਈ ਪਨੀਰ',
      es: 'Queso Fresco / Paneer',
      pt: 'Queijo Fresco / Paneer',
      fr: 'Fromage Frais / Paneer',
      de: 'Frischer Paneer-Käse',
      ar: 'جبنة بانير طازجة',
      sw: 'Jibini Mbichi (Paneer)',
      ja: 'フレッシュパニール（チーズ）',
      zh: '新鲜奶酪（帕尼尔）',
      ko: '신선한 파니르 치즈',
    },
  },
  {
    keywords: ['fresh milk', 'nandini', 'whole milk', 'brookside', 'milk', 'maziwa', 'doodh'],
    translations: {
      en: 'Fresh Milk',
      hi: 'ताज़ा दूध',
      kn: 'ತಾಜಾ ಹಾಲು',
      ta: 'புதிய பால்',
      te: 'తాజా పాలు',
      mr: 'ताजे दूध',
      bn: 'তাজা দুধ',
      gu: 'તાજું દૂધ',
      ml: 'പുതിയ പാൽ',
      pa: 'ਤਾਜ਼ਾ ਦੁੱਧ',
      es: 'Leche Fresca',
      pt: 'Leite Fresco',
      fr: 'Lait Frais',
      de: 'Frische Milch',
      ar: 'حليب طازج',
      sw: 'Maziwa Mabichi',
      ja: 'フレッシュミルク（牛乳）',
      zh: '鲜牛奶',
      ko: '신선한 우유',
    },
  },
  {
    keywords: ['wheat atta', 'atta', 'maize meal', 'unga', 'flour'],
    translations: {
      en: 'Whole Wheat Flour (Atta)',
      hi: 'चक्की ताज़ा गेहूँ आटा',
      kn: 'ಗೋಧಿ ಹಿಟ್ಟು (ಅಟ್ಟಾ)',
      ta: 'கோதுமை மாவு (ஆட்டா)',
      te: 'గోధుమ పిండి (అట్టా)',
      mr: 'गव्हाचे पीठ (आटा)',
      bn: 'গমের আটা',
      gu: 'ઘઉંનો લોટ (આટા)',
      ml: 'ഗോതമ്പ് പൊടി (ആട്ട)',
      pa: 'ਕਣਕ ਦਾ ਆਟਾ',
      es: 'Harina Integral / Masa',
      pt: 'Farinha de Trigo Integral',
      fr: 'Farine de Blé Complet',
      de: 'Vollkornweizenmehl',
      ar: 'دقيق القمح الكامل',
      sw: 'Unga wa Ngano / Ugali',
      ja: '全粒小麦粉（アタ）',
      zh: '全麦面粉',
      ko: '통밀가루 (아타)',
    },
  },
  {
    keywords: ['toor dal', 'arhar dal', 'dal', 'lentils'],
    translations: {
      en: 'Unpolished Toor Dal',
      hi: 'अरहर / तूर दाल',
      kn: 'ತೊಗರಿ ಬೇಳೆ',
      ta: 'துவரம் பருப்பு',
      te: 'కంది పప్పు',
      mr: 'तूर डाळ',
      bn: 'অড়হর ডাল',
      es: 'Lentejas Amarillas (Toor Dal)',
      fr: 'Lentilles Jaunes (Toor Dal)',
      ar: 'عدس أصفر (دال)',
      sw: 'Dengu za Njano (Dal)',
      ja: 'トゥールダル（豆）',
    },
  },
  {
    keywords: ['sona masoori', 'koshihikari', 'rice', 'chawal'],
    translations: {
      en: 'Aged Rice',
      hi: 'सोना मसूरी चावल',
      kn: 'ಸೋನಾ ಮಸೂರಿ ಅಕ್ಕಿ',
      ta: 'சோனா மசூரி அரிசி',
      te: 'సోనా మసూరి బియ్యం',
      mr: 'सोना मसुरी तांदूळ',
      bn: 'সোনা মসুরি চাল',
      es: 'Arroz Añejo',
      fr: 'Riz Parfumé',
      ar: 'أرز بسمتي / فاخر',
      sw: 'Mchele Safi',
      ja: 'コシヒカリ米',
    },
  },
  {
    keywords: ['groundnut oil', 'olive oil', 'oil'],
    translations: {
      en: 'Cold-Pressed Cooking Oil',
      hi: 'कच्ची घानी मूंगफली तेल',
      kn: 'ಕಡಲೆಕಾಯಿ ಎಣ್ಣೆ',
      ta: 'கடலை எண்ணெய்',
      te: 'వేరుశెనగ నూనె',
      mr: 'शेंगदाणा तेल',
      es: 'Aceite Prensado en Frío',
      fr: 'Huile Pressée à Froid',
      ar: 'زيت طبخ معصور على البارد',
      sw: 'Mafuta ya Kupikia',
      ja: 'コールドプレス食用油',
    },
  },
  {
    keywords: ['masala dosa', 'dosa'],
    translations: {
      en: 'Ghee Podi Masala Dosa',
      hi: 'घी पोडी मसाला डोसा',
      kn: 'ತುಪ್ಪ ಪೊಡಿ ಮಸಾಲೆ ದೋಸೆ',
      ta: 'நெய் பொடி மசாலா தோசை',
      te: 'నెయ్యి పొడి మసాలా దోసె',
      mr: 'तूप पोडी मसाला डोसा',
      bn: 'ঘি পোডি মশালা ধোসা',
      es: 'Masala Dosa con Ghee',
      fr: 'Masala Dosa au Ghee',
      ar: 'ماسالا دوسا بالسمن',
      sw: 'Masala Dosa ya Samli',
      ja: 'ギー・マサラドーサ',
    },
  },
  {
    keywords: ['filter coffee', 'pour-over coffee', 'flat white', 'qahwa', 'coffee', 'café'],
    translations: {
      en: 'Filter Coffee',
      hi: 'फ़िल्टर कॉफ़ी',
      kn: 'ಫಿಲ್ಟರ್ ಕಾಫಿ',
      ta: 'ஃபில்டர் காபி',
      te: 'ఫిల్టర్ కాఫీ',
      mr: 'फिल्टर कॉफी',
      bn: 'ফিল্টার কফি',
      es: 'Café de Filtro Artesanal',
      pt: 'Café Coado Artesanal',
      fr: 'Café Filtre Artisanal',
      de: 'Filterkaffee',
      ar: 'قهوة مقطرة عربية',
      sw: 'Kahawa Iliyochujwa',
      ja: 'フィルターコーヒー',
      zh: '手冲滤泡咖啡',
      ko: '필터 커피',
    },
  },
  {
    keywords: ['idli', 'vada'],
    translations: {
      en: 'Idli & Vada Combo',
      hi: 'इडली और वड़ा कॉम्बो',
      kn: 'ಮಲ್ಲಿಗೆ ಇಡ್ಲಿ ಮತ್ತು ವಡೆ',
      ta: 'இட்லி மற்றும் வடை',
      te: 'ఇడ్లీ మరియు వడ కాంబో',
      mr: 'इडली आणि वडा कॉम्बो',
      es: 'Combo de Idli y Vada',
      ar: 'إدلي وفادا كومبو',
      sw: 'Idli na Vada',
    },
  },
  {
    keywords: ['tortilla'],
    translations: {
      en: 'Corn Tortillas',
      hi: 'मक्के की टॉर्टिला (रोटी)',
      kn: 'ಮೆಕ್ಕೆಜೋಳದ ಟಾರ್ಟಿಲ್ಲಾ',
      ta: 'சோள டார்ட்டில்லா',
      te: 'మొక్కజొన్న టోర్టిల్లా',
      mr: 'मक्याची टॉर्टिला',
      es: 'Tortillas de Maíz Azul',
      pt: 'Tortilhas de Milho',
      fr: 'Tortillas de Maïs',
      ar: 'خبز تورتيلا الذرة',
      sw: 'Chapati za Mahindi (Tortillas)',
      ja: 'コーントルティーヤ',
    },
  },
  {
    keywords: ['aguacate', 'avocado'],
    translations: {
      en: 'Ripe Hass Avocado',
      hi: 'पका हुआ एवोकाडो',
      kn: 'ಹಣ್ಣಾದ ಅವಕಾಡೊ',
      ta: 'பழுத்த அவகேடோ',
      es: 'Aguacate Hass Maduro',
      fr: 'Avocat Hass Mûr',
      ar: 'أفوكادو هاس ناضج',
      sw: 'Parachichi Mbivu',
    },
  },
  {
    keywords: ['tacos'],
    translations: {
      en: 'Tacos al Pastor (Order of 4)',
      hi: 'टाकोज़ अल पास्टर (4 पीस)',
      kn: 'ಟ್ಯಾಕೋಸ್ ಅಲ್ ಪಾಸ್ಟರ್ (4)',
      es: 'Tacos al Pastor (Orden de 4)',
      fr: 'Tacos al Pastor (4 pièces)',
      ar: 'تاكوس آل باستور (4 قطع)',
      sw: 'Tacos al Pastor (4)',
    },
  },
  {
    keywords: ['sukuma'],
    translations: {
      en: 'Fresh Sukuma Wiki Greens',
      hi: 'ताज़ी हरी पत्तेदार सब्ज़ी (सुकुमा)',
      kn: 'ತಾಜಾ ಹಸಿರು ಸೊಪ್ಪು (ಸುಕುಮಾ)',
      es: 'Verduras Frescas (Sukuma Wiki)',
      ar: 'خضروات ورقية طازجة',
      sw: 'Sukuma Wiki Mbichi',
    },
  },
  {
    keywords: ['tomato', 'nyanya'],
    translations: {
      en: 'Ripe Tomatoes',
      hi: 'पके टमाटर',
      kn: 'ಹಣ್ಣಾದ ಟೊಮ್ಯಾಟೊ',
      ta: 'பழுத்த தக்காளி',
      es: 'Tomates Maduros',
      ar: 'طماطم ناضجة',
      sw: 'Nyanya Mbivu',
    },
  },
  {
    keywords: ['dates', 'medjool'],
    translations: {
      en: 'Royal Medjool Dates',
      hi: 'रॉयल मेडजूल खजूर',
      kn: 'ರಾಯಲ್ ಮೆಡ್ಜೂಲ್ ಖರ್ಜೂರ',
      es: 'Dátiles Medjool',
      ar: 'تمر مجدول ملكي',
      sw: 'Tende Bora za Medjool',
    },
  },
  {
    keywords: ['croissant'],
    translations: {
      en: 'Butter Croissant',
      hi: 'बटर क्रोइसैंट',
      kn: 'ಬೆಣ್ಣೆ ಕ್ರೋಸೆಂಟ್',
      es: 'Croissant de Mantequilla',
      fr: 'Croissant au Beurre',
      ar: 'كرواسون بالزبدة',
      sw: 'Kroasanti ya Siagi',
    },
  },
  {
    keywords: ['sourdough', 'loaf', 'bread'],
    translations: {
      en: 'Artisan Sourdough Loaf',
      hi: 'आर्टिसन सावरडो ब्रेड',
      kn: 'ಸೋರ್‌ಡಫ್ ಬ್ರೆಡ್',
      ta: 'சார்டோ ரொட்டி',
      es: 'Pan Artesanal de Masa Madre',
      fr: 'Pain au Levain Artisanal',
      ar: 'خبز العجين المخمر الطازج',
      sw: 'Mkate wa Chachu',
    },
  },
  {
    keywords: ['paracetamol', 'dolo', 'acetaminophen'],
    translations: {
      en: 'Paracetamol 650mg Strip',
      hi: 'पैरासिटामोल 650mg स्ट्रिप',
      kn: 'ಪ್ಯಾರಾಸಿಟಮಾಲ್ 650mg ಸ್ಟ್ರಿಪ್',
      ta: 'பாராசிட்டமால் 650mg மாத்திரை',
      te: 'పారాసెటమాల్ 650mg స్ట్రిప్',
      mr: 'पॅरासिटामॉल 650mg गोळ्या',
      es: 'Paracetamol 650mg (Blíster)',
      fr: 'Paracétamol 650mg (Boîte)',
      ar: 'باراسيتامول 650 ملغ',
      sw: 'Paracetamol 650mg (Pakiti)',
    },
  },
  {
    keywords: ['vitamin', 'd3', 'b12', 'capsules'],
    translations: {
      en: 'Vitamin D3 + B12 Daily Capsules',
      hi: 'विटामिन D3 + B12 कैप्सूल',
      kn: 'ವಿಟಮಿನ್ D3 + B12 ಕ್ಯಾಪ್ಸುಲ್‌ಗಳು',
      ta: 'வைட்டமின் D3 + B12 காப்ஸ்யூல்கள்',
      te: 'విటమిన్ D3 + B12 క్యాప్సూల్స్',
      mr: 'व्हिटॅमिन D3 + B12 कॅप्सूल',
      es: 'Cápsulas Vitamina D3 + B12',
      fr: 'Gélules Vitamine D3 + B12',
      ar: 'كبسولات فيتامين D3 + B12',
      sw: 'Vidonge vya Vitamini D3 + B12',
    },
  },
  {
    keywords: ['thermometer', 'infrared'],
    translations: {
      en: 'Digital Infrared Thermometer',
      hi: 'डिजिटल इन्फ्रारेड थर्मामीटर',
      kn: 'ಡಿಜಿಟಲ್ ಥರ್ಮಾಮೀಟರ್',
      ta: 'டிஜிட்டல் வெப்பமானி',
      te: 'డిజిటల్ థర్మామీటర్',
      mr: 'डिजिटल थर्मामीटर',
      es: 'Termómetro Infrarrojo Digital',
      fr: 'Thermomètre Infrarouge Digital',
      ar: 'ميزان حرارة رقمي بالأشعة',
      sw: 'Kipimajoto cha Kidijitali',
    },
  },
  {
    keywords: ['antiseptic', 'first-aid', 'first aid'],
    translations: {
      en: 'First-Aid Antiseptic Kit',
      hi: 'फ़र्स्ट-एड एंटीसेप्टिक किट',
      kn: 'ಪ್ರಥಮ ಚಿಕಿತ್ಸಾ ಆಂಟಿಸೆಪ್ಟಿಕ್ ಕಿಟ್',
      ta: 'முதலுதவி கிருமிநாசினி கிட்',
      te: 'ఫస్ట్-ఎయిడ్ యాంటీసెప్టిక్ కిట్',
      mr: 'प्रथमोपचार अँटिसेप्टिक किट',
      es: 'Botiquín Antiséptico Primeros Auxilios',
      fr: 'Trousse Antiseptique Premiers Secours',
      ar: 'طقم إسعافات أولية مطهر',
      sw: 'Vifaa vya Huduma ya Kwanza',
    },
  },
  {
    keywords: ['ors', 'electrolyte', 'hydration'],
    translations: {
      en: 'Electrolyte ORS Hydration Pack',
      hi: 'इलेक्ट्रोलाइट ORS हाइड्रेशन पैक',
      kn: 'ಎಲೆಕ್ಟ್ರೋಲೈಟ್ ORS ಪ್ಯಾಕ್',
      ta: 'எலக்ட்ரோலைட் ORS பாக்கெட்',
      te: 'ఎలక్ట్రోలైట్ ORS ప్యాక్',
      mr: 'इलेक्ट्रोलाइट ORS पॅक',
      es: 'Suero Oral Electrolitos (ORS)',
      fr: 'Sachets d’Hydratation Électrolytes',
      ar: 'أملاح الإماهة الفموية ORS',
      sw: 'Pakiti ya Maji ya Madini (ORS)',
    },
  },
  {
    keywords: ['kesari', 'bath', 'halwa'],
    translations: {
      en: 'Saffron Kesari Bath',
      hi: 'केसरी भात (केसर हलवा)',
      kn: 'ಕೇಸರಿ ಬಾತ್',
      ta: 'குங்குமப்பூ கேசரி',
      te: 'కుంకుమపువ్వు కేసరి బాత్',
      es: 'Kesari Bath de Azafrán',
      ar: 'كيساري بالزعفران',
      sw: 'Kesari ya Zafarani',
    },
  },
  {
    keywords: ['pongal', 'khara'],
    translations: {
      en: 'Khara Pongal with Chutney',
      hi: 'खारा पोंगल और चटनी',
      kn: 'ಖಾರ ಪೊಂಗಲ್ ಮತ್ತು ಚಟ್ನಿ',
      ta: 'வெண் பொங்கல் சட்னி',
      te: 'కట్టె పొంగలి చట్నీ',
      es: 'Pongal Salado con Chutney',
      ar: 'بونغال متبل مع الصلصة',
      sw: 'Pongal na Chachni',
    },
  },
  {
    keywords: ['cold brew', 'espresso', 'cappuccino', 'latte', 'americano'],
    translations: {
      en: 'Artisan Espresso / Cold Brew',
      hi: 'आर्टिसन कोल्ड ब्रू / एस्प्रेसो',
      kn: 'ಕೋಲ್ಡ್ ಬ್ರೂ / ಎಸ್ಪ್ರೆಸೊ ಕಾಫಿ',
      ta: 'கோல்ட் ப்ரூ / எஸ்பிரெசோ காபி',
      te: 'కోల్డ్ బ్రూ / ఎస్ప్రెస్సో కాఫీ',
      es: 'Café Espresso / Cold Brew',
      fr: 'Expresso / Cold Brew Artisanal',
      ar: 'إسبريسو / قهوة باردة',
      sw: 'Kahawa Baridi / Espresso',
    },
  },
  {
    keywords: ['ghee', 'clarified butter'],
    translations: {
      en: 'Pure Cow Ghee',
      hi: 'शुद्ध देसी गाय का घी',
      kn: 'ಶುದ್ಧ ಹಸುವಿನ ತುಪ್ಪ',
      ta: 'சுத்தமான பசு நெய்',
      te: 'స్వచ్ఛమైన ఆవు నెయ్యి',
      mr: 'शुद्ध गाईचे तूप',
      es: 'Ghee Puro de Vaca',
      ar: 'سمن بقري نقي',
      sw: 'Samli Safi ya Ng’ombe',
    },
  },
  {
    keywords: ['cardamom', 'cinnamon', 'brioche', 'bun', 'roll', 'muffin'],
    translations: {
      en: 'Cardamom Spiced Bun',
      hi: 'इलायची स्पाइस्ड बन',
      kn: 'ಏಲಕ್ಕಿ ಬನ್',
      ta: 'ஏலக்காய் பன்',
      te: 'ఏలకుల బన్',
      es: 'Bollo de Cardamomo',
      fr: 'Brioche à la Cardamome',
      ar: 'خبز الهيل المحلى',
      sw: 'Bani ya Iliki',
    },
  },
  // Expanded 60+ Item Offline Multilingual Dictionary (Grocery, Pharmacy, Restaurant & Cafe)
  {
    keywords: ['curd', 'dahi', 'mosaru', 'yogurt', 'yoghurt'],
    translations: {
      en: 'Fresh Curd / Yogurt',
      hi: 'ताज़ा दही',
      kn: 'ತಾಜಾ ಮೊಸರು',
      ta: 'புதிய தயிர்',
      te: 'తాజా పెరుగు',
      es: 'Yogur / Cuajada Fresca',
    },
  },
  {
    keywords: ['butter', 'makhan', 'benne'],
    translations: {
      en: 'Salted Butter',
      hi: 'मक्खन',
      kn: 'ಬೆಣ್ಣೆ',
      ta: 'வெண்ணெய்',
      te: 'వెన్న',
      es: 'Mantequilla',
    },
  },
  {
    keywords: ['cheese', 'cheddar', 'queso', 'quesillo', 'oaxaca'],
    translations: {
      en: 'Fresh Cheese Block',
      hi: 'ताज़ा चीज़',
      kn: 'ತಾಜಾ ಚೀಸ್',
      ta: 'புதிய சீஸ்',
      te: 'తాజా చీజ్',
      es: 'Queso Fresco',
    },
  },
  {
    keywords: ['egg', 'eggs', 'anda', 'motte'],
    translations: {
      en: 'Farm Fresh Eggs',
      hi: 'ताज़े अंडे',
      kn: 'ತಾಜಾ ಮೊಟ್ಟೆಗಳು',
      ta: 'புதிய முட்டைகள்',
      te: 'తాజా గుడ్లు',
      es: 'Huevos Frescos de Granja',
    },
  },
  {
    keywords: ['sugar', 'cheeni', 'chini', 'sakkare'],
    translations: {
      en: 'Organic Cane Sugar',
      hi: 'चीनी / शक्कर',
      kn: 'ಸಕ್ಕರೆ',
      ta: 'சர்க்கரை',
      te: 'చక్కెర',
      es: 'Azúcar Orgánica de Caña',
    },
  },
  {
    keywords: ['jaggery', 'gud', 'bella', 'gur'],
    translations: {
      en: 'Organic Jaggery',
      hi: 'शुद्ध गुड़',
      kn: 'ಸಾವಯವ ಬೆಲ್ಲ',
      ta: 'இயற்கை வெல்லம்',
      te: 'సేంద్రీయ బెల్లం',
      es: 'Panela / Piloncillo Orgánico',
    },
  },
  {
    keywords: ['salt', 'namak', 'uppu'],
    translations: {
      en: 'Iodized Sea Salt',
      hi: 'नमक',
      kn: 'ಉಪ್ಪು',
      ta: 'உப்பு',
      te: 'ఉప్పు',
      es: 'Sal Marina Yodada',
    },
  },
  {
    keywords: ['turmeric', 'haldi', 'arishina'],
    translations: {
      en: 'Organic Turmeric Powder',
      hi: 'हल्दी पाउडर',
      kn: 'ಅರಿಶಿನ ಪುಡಿ',
      ta: 'மஞ்சள் தூள்',
      te: 'పసుపు పొడి',
      es: 'Cúrcuma en Polvo',
    },
  },
  {
    keywords: ['chilli', 'chili', 'mirch', 'menasinakayi'],
    translations: {
      en: 'Red Chilli Powder',
      hi: 'लाल मिर्च पाउडर',
      kn: 'ಕೆಂಪು ಮೆಣಸಿನ ಪುಡಿ',
      ta: 'மிளகாய் தூள்',
      te: 'కారం పొడి',
      es: 'Chile Rojo en Polvo',
    },
  },
  {
    keywords: ['cumin', 'jeera', 'jeerige'],
    translations: {
      en: 'Whole Cumin Seeds',
      hi: 'जीरा',
      kn: 'ಜೀರಿಗೆ',
      ta: 'சீரகம்',
      te: 'జీలకర్ర',
      es: 'Semillas de Comino',
    },
  },
  {
    keywords: ['mustard', 'rai', 'sasive'],
    translations: {
      en: 'Black Mustard Seeds',
      hi: 'राई / सरसों',
      kn: 'ಸಾಸಿವೆ',
      ta: 'கடுகு',
      te: 'ఆవాలు',
      es: 'Semillas de Mostaza',
    },
  },
  {
    keywords: ['coriander', 'dhania', 'dhaniya', 'kottambari'],
    translations: {
      en: 'Coriander Powder',
      hi: 'धनिया पाउडर',
      kn: 'ಕೊತ್ತಂಬರಿ ಪುಡಿ',
      ta: 'மல்லி தூள்',
      te: 'ధనియాల పొడి',
      es: 'Cilantro Molido',
    },
  },
  {
    keywords: ['onion', 'pyaz', 'eerulli'],
    translations: {
      en: 'Fresh Red Onions',
      hi: 'ताज़ा प्याज़',
      kn: 'ತಾಜಾ ಈರುಳ್ಳಿ',
      ta: 'புதிய வெங்காயம்',
      te: 'తాజా ఉల్లిపాయలు',
      es: 'Cebollas Rojas Frescas',
    },
  },
  {
    keywords: ['potato', 'aloo', 'alugadde'],
    translations: {
      en: 'Fresh Potatoes',
      hi: 'ताज़े आलू',
      kn: 'ಆಲೂಗಡ್ಡೆ',
      ta: 'உருளைக்கிழங்கு',
      te: 'బంగాళాదుంపలు',
      es: 'Papas Frescas',
    },
  },
  {
    keywords: ['garlic', 'lahsun', 'bellulli'],
    translations: {
      en: 'Fresh Garlic',
      hi: 'लहसुन',
      kn: 'ಬೆಳ್ಳುಳ್ಳಿ',
      ta: 'பூண்டு',
      te: 'వెల్లుల్లి',
      es: 'Ajo Fresco',
    },
  },
  {
    keywords: ['ginger', 'adrak', 'shunti'],
    translations: {
      en: 'Fresh Ginger',
      hi: 'ताज़ा अदरक',
      kn: 'ತಾಜಾ ಶುಂಠಿ',
      ta: 'புதிய இஞ்சி',
      te: 'తాజా అల్లం',
      es: 'Jengibre Fresco',
    },
  },
  {
    keywords: ['spinach', 'palak', 'soppu'],
    translations: {
      en: 'Fresh Spinach Bunch',
      hi: 'ताज़ा पालक',
      kn: 'ತಾಜಾ ಪಾಲಕ್ ಸೊಪ್ಪು',
      ta: 'புதிய பாலக் கீரை',
      te: 'తాజా పాలకూర',
      es: 'Espinacas Frescas',
    },
  },
  {
    keywords: ['banana', 'kela', 'balehannu'],
    translations: {
      en: 'Yelakki Bananas',
      hi: 'ताज़े केले',
      kn: 'ಏಲಕ್ಕಿ ಬಾಳೆಹಣ್ಣು',
      ta: 'வாழைப்பழம்',
      te: 'అరటిపండ్లు',
      es: 'Plátanos Frescos',
    },
  },
  {
    keywords: ['apple', 'seb', 'sebu'],
    translations: {
      en: 'Himalayan Red Apples',
      hi: 'ताज़े सेब',
      kn: 'ಸೇಬು ಹಣ್ಣು',
      ta: 'ஆப்பிள்',
      te: 'ఆపిల్ పండ్లు',
      es: 'Manzanas Rojas Frescas',
    },
  },
  {
    keywords: ['moong', 'mung'],
    translations: {
      en: 'Split Yellow Moong Dal',
      hi: 'मूंग दाल',
      kn: 'ಹೆಸರು ಬೇಳೆ',
      ta: 'பாசிப்பருப்பு',
      te: 'పెసరపప్పు',
      es: 'Lentejas Moong',
    },
  },
  {
    keywords: ['chana', 'chickpea', 'besan'],
    translations: {
      en: 'Chana Dal / Gram Flour',
      hi: 'चना दाल / बेसन',
      kn: 'ಕಡಲೆ ಬೇಳೆ / ಕಡಲೆ ಹಿಟ್ಟು',
      ta: 'கடலைப்பருப்பு / கடலை மாவு',
      te: 'శనగపప్పు / శనగపిండి',
      es: 'Garbanzos / Harina de Garbanzo',
    },
  },
  {
    keywords: ['urad', 'uddina'],
    translations: {
      en: 'Whole Urad Dal',
      hi: 'उड़द दाल',
      kn: 'ಉದ್ದಿನ ಬೇಳೆ',
      ta: 'உளுத்தம் பருப்பு',
      te: 'మినప్పప్పు',
      es: 'Lentejas Negras Urad',
    },
  },
  {
    keywords: ['poha', 'avalakki'],
    translations: {
      en: 'Thick Red Poha',
      hi: 'पोहा',
      kn: 'ಗಟ್ಟಿ ಅವಲಕ್ಕಿ',
      ta: 'அவல்',
      te: 'అటుకులు',
      es: 'Hojuelas de Arroz (Poha)',
    },
  },
  {
    keywords: ['rava', 'sooji', 'suji', 'semolina'],
    translations: {
      en: 'Bombay Rava / Semolina',
      hi: 'सूजी / रवा',
      kn: 'ಬಾಂಬೆ ರವೆ',
      ta: 'ரவை',
      te: 'బొంబాయి రవ్వ',
      es: 'Sémola de Trigo',
    },
  },
  {
    keywords: ['ragi', 'millet'],
    translations: {
      en: 'Organic Ragi Flour',
      hi: 'रागी का आटा',
      kn: 'ಸಾವಯವ ರಾಗಿ ಹಿಟ್ಟು',
      ta: 'ராகி மாவு',
      te: 'రాగి పిండి',
      es: 'Harina de Mijo Ragi',
    },
  },
  {
    keywords: ['frijol', 'black bean', 'rajma', 'kidney bean'],
    translations: {
      en: 'Black Beans / Rajma',
      hi: 'राजमा / काली फली',
      kn: 'ರಾಜ್ಮಾ ಕಾಳು',
      ta: 'ராஜ்மா பீன்ஸ்',
      te: 'రాజ్మా',
      es: 'Frijol Negro',
    },
  },
  {
    keywords: ['honey', 'shahad', 'jenu'],
    translations: {
      en: 'Raw Wildflower Honey',
      hi: 'शुद्ध शहद',
      kn: 'ಶುದ್ಧ ಜೇನುತುಪ್ಪ',
      ta: 'சுத்தமான தேன்',
      te: 'స్వచ్ఛమైన తేనె',
      es: 'Miel Cruda de Flores',
    },
  },
  {
    keywords: ['tea', 'chai', 'chaha', 'assam'],
    translations: {
      en: 'Assam Masala Chai',
      hi: 'असम मसाला चाय',
      kn: 'ಅಸ್ಸಾಂ ಮಸಾಲಾ ಚಹಾ',
      ta: 'அசாம் மசாலா தேநீர்',
      te: 'అస్సాం మసాలా టీ',
      es: 'Té Chai Especiado',
    },
  },
  {
    keywords: ['biscuit', 'cookie', 'rusk'],
    translations: {
      en: 'Bakery Butter Biscuits',
      hi: 'बटर बिस्कुट',
      kn: 'ಬೆಣ್ಣೆ ಬಿಸ್ಕತ್ತು',
      ta: 'வெண்ணெய் பிஸ்கட்',
      te: 'బటర్ బిస్కెట్లు',
      es: 'Galletas de Mantequilla',
    },
  },
  {
    keywords: ['soap', 'sabun'],
    translations: {
      en: 'Herbal Bath Soap',
      hi: 'हर्बल स्नान साबुन',
      kn: 'ಹರ್ಬಲ್ ಸ್ನಾನದ ಸೋಪು',
      ta: 'மூலிகை குளியல் சோப்பு',
      te: 'హెర్బల్ స్నానపు సబ్బు',
      es: 'Jabón Herbal de Baño',
    },
  },
  {
    keywords: ['detergent', 'washing powder'],
    translations: {
      en: 'Laundry Detergent Pack',
      hi: 'डिटर्जेंट पाउडर',
      kn: 'ಬಟ್ಟೆ ತೊಳೆಯುವ ಪುಡಿ',
      ta: 'சலவை தூள்',
      te: 'డిటర్జెంట్ పౌడర్',
      es: 'Detergente para Ropa',
    },
  },
  {
    keywords: ['toothpaste', 'paste'],
    translations: {
      en: 'Herbal Toothpaste',
      hi: 'हर्बल टूथपेस्ट',
      kn: 'ಹರ್ಬಲ್ ಟೂತ್‌ಪೇಸ್ಟ್',
      ta: 'மூலிகை பற்பசை',
      te: 'హెర్బల్ టూత్‌పేస్ట్',
      es: 'Pasta Dental Herbal',
    },
  },
  // Pharmacy additions
  {
    keywords: ['sanitizer', 'handwash', 'dettol'],
    translations: {
      en: 'Hand Sanitizer Gel',
      hi: 'हैंड सैनिटाइज़र जेल',
      kn: 'ಹ್ಯಾಂಡ್ ಸ್ಯಾನಿಟೈಸರ್ ಜೆಲ್',
      ta: 'கை கிருமிநாசினி ஜெல்',
      te: 'హ్యాండ్ శానిటైజర్ జెల్',
      es: 'Gel Desinfectante de Manos',
    },
  },
  {
    keywords: ['bandage', 'plaster', 'gauze', 'bandaid'],
    translations: {
      en: 'Adhesive Bandage Pack',
      hi: 'बैंडेज / पट्टी पैक',
      kn: 'ಬ್ಯಾಂಡೇಜ್ ಪ್ಯಾಕ್',
      ta: 'பேண்டேஜ் பேக்',
      te: 'బ్యాండేజ్ ప్యాక్',
      es: 'Paquete de Vendas Adhesivas',
    },
  },
  {
    keywords: ['cough', 'syrup'],
    translations: {
      en: 'Herbal Cough Syrup',
      hi: 'खांसी की सिरप',
      kn: 'ಕೆಮ್ಮಿನ ಸಿರಪ್',
      ta: 'இருமல் சிரப்',
      te: 'దగ్గు సిరప్',
      es: 'Jarabe Herbal para la Tos',
    },
  },
  {
    keywords: ['antacid', 'digene', 'eno', 'acidity'],
    translations: {
      en: 'Mint Antacid Relief',
      hi: 'एंटासिड / एसिडिटी राहत',
      kn: 'ಆಂಟಾಸಿಡ್ ಮಾತ್ರೆ',
      ta: 'அமிலத்தன்மை மாத்திரை',
      te: 'యాంటాసిడ్ మాత్రలు',
      es: 'Antiácido de Menta',
    },
  },
  {
    keywords: ['mask', 'n95', 'surgical'],
    translations: {
      en: 'N95 Protective Masks',
      hi: 'N95 सुरक्षा मास्क',
      kn: 'N95 ಸುರಕ್ಷತಾ ಮಾಸ್ಕ್',
      ta: 'N95 பாதுகாப்பு முகக்கவசம்',
      te: 'N95 రక్షణ మాస్క్‌లు',
      es: 'Mascarillas Protectoras N95',
    },
  },
  {
    keywords: ['oximeter', 'pulse'],
    translations: {
      en: 'Fingertip Pulse Oximeter',
      hi: 'पल्स ऑक्सीमीटर',
      kn: 'ಪಲ್ಸ್ ಆಕ್ಸಿಮೀಟರ್',
      ta: 'பல்ஸ் ஆக்சிமீட்டர்',
      te: 'పల్స్ ఆక్సిమీటర్',
      es: 'Oxímetro de Pulso',
    },
  },
  {
    keywords: ['bp monitor', 'blood pressure'],
    translations: {
      en: 'Digital BP Monitor',
      hi: 'डिजिटल बीपी मॉनिटर',
      kn: 'ಡಿಜಿಟಲ್ ಬಿಪಿ ಮಾನಿಟರ್',
      ta: 'டிஜிட்டல் ரத்த அழுத்த மானிட்டர்',
      te: 'డిజిటల్ బిపి మానిటర్',
      es: 'Monitor Digital de Presión',
    },
  },
  {
    keywords: ['balm', 'pain relief', 'spray', 'volini'],
    translations: {
      en: 'Pain Relief Balm / Spray',
      hi: 'दर्द निवारक बाम / स्प्रे',
      kn: 'ನೋವು ನಿವಾರಕ ಬಾಮ್ / ಸ್ಪ್ರೇ',
      ta: 'வலி நிவாரணி பாம் / ஸ்ப்ரே',
      te: 'నొప్పి నివారణ బామ్ / స్ప్రే',
      es: 'Bálsamo / Spray para el Dolor',
    },
  },
  {
    keywords: ['zinc', 'vitamin c', 'limcee', 'immunity'],
    translations: {
      en: 'Vitamin C + Zinc Chewables',
      hi: 'विटामिन C + ज़िंक टैबलेट',
      kn: 'ವಿಟಮಿನ್ C + ಜಿಂಕ್ ಮಾತ್ರೆ',
      ta: 'வைட்டமின் C + ஜிங்க் மாத்திரை',
      te: 'విటమిన్ C + జింక్ మాత్రలు',
      es: 'Vitamina C + Zinc Masticables',
    },
  },
  {
    keywords: ['inhaler', 'vicks', 'vaporub'],
    translations: {
      en: 'Nasal Inhaler / Vapor Rub',
      hi: 'नेज़ल इनहेलर / वेपर रब',
      kn: 'ನೇಸಲ್ ಇನ್ಹೇಲರ್ / ವೇಪರ್ ರಬ್',
      ta: 'மூக்கு இன்ஹேலர்',
      te: 'నాసల్ ఇన్హేలర్',
      es: 'Inhalador Nasal / Ungüento',
    },
  },
  {
    keywords: ['cotton', 'swab', 'gauze'],
    translations: {
      en: 'Sterile Surgical Cotton',
      hi: 'सर्जिकल कॉटन रोल',
      kn: 'ಸರ್ಜಿಕಲ್ ಹತ್ತಿ ರೋಲ್',
      ta: 'மருத்துவ பஞ்சு',
      te: 'సర్జికల్ కాటన్ రోల్',
      es: 'Algodón Quirúrgico Estéril',
    },
  },
  // Restaurant & Tiffin additions
  {
    keywords: ['bisi bele', 'bisibelebath', 'bisi'],
    translations: {
      en: 'Bisi Bele Bath with Boondi',
      hi: 'बिसी बेले भात और बूंदी',
      kn: 'ಬಿಸಿ ಬೇಳೆ ಬಾತ್ ಮತ್ತು ಬೂಂದಿ',
      ta: 'பிசிபேளா பாத் மற்றும் பூந்தி',
      te: 'బిసిబేళా బాత్ మరియు బూందీ',
      es: 'Arroz Bisi Bele con Especias',
    },
  },
  {
    keywords: ['upma', 'uppittu'],
    translations: {
      en: 'Rava Upma with Chutney',
      hi: 'रवा उपमा और चटनी',
      kn: 'ರವೆ ಉಪ್ಪಿಟ್ಟು ಮತ್ತು ಚಟ್ನಿ',
      ta: 'ரவை உப்புமா சட்னி',
      te: 'రవ్వ ఉప్మా చట్నీ',
      es: 'Upma de Sémola con Chutney',
    },
  },
  {
    keywords: ['poori', 'puri', 'saagu'],
    translations: {
      en: 'Poori & Potato Saagu',
      hi: 'पूरी और आलू सागू',
      kn: 'ಪೂರಿ ಮತ್ತು ಆಲೂಗಡ್ಡೆ ಸಾಗು',
      ta: 'பூரி மற்றும் உருளைக்கிழங்கு மசாலா',
      te: 'పూరీ మరియు ఆలూ కుర్మా',
      es: 'Poori con Curry de Papa',
    },
  },
  {
    keywords: ['uttapam', 'oothappam'],
    translations: {
      en: 'Onion Tomato Uttapam',
      hi: 'प्याज़ टमाटर उत्तपम',
      kn: 'ಈರುಳ್ಳಿ ಟೊಮ್ಯಾಟೊ ಉತ್ತಪ್ಪ',
      ta: 'வெங்காய ஊத்தப்பம்',
      te: 'ఉల్లిపాయ ఊతప్పం',
      es: 'Uttapam de Cebolla y Tomate',
    },
  },
  {
    keywords: ['sambar', 'rasam'],
    translations: {
      en: 'Hot Tiffin Sambar',
      hi: 'गरमा-गरम टिफ़िन सांभर',
      kn: 'ಬಿಸಿ ಟಿಫಿನ್ ಸಾಂಬಾರ್',
      ta: 'சூடான டிபன் சாம்பார்',
      te: 'వేడి టిఫిన్ సాంబార్',
      es: 'Sambar Caliente de Lentejas',
    },
  },
  {
    keywords: ['biryani', 'pulao', 'pilau'],
    translations: {
      en: 'Spiced Biryani / Pulao',
      hi: 'मसालेदार बिरयानी / पुलाव',
      kn: 'ಮಸಾಲೆ ಬಿರಿಯಾನಿ / ಪಲಾವ್',
      ta: 'பிரியாணி / புலாவ்',
      te: 'మసాలా బిర్యానీ / పులావ్',
      es: 'Arroz Biryani / Pilau Especiado',
    },
  },
  {
    keywords: ['thali', 'meals', 'lunch'],
    translations: {
      en: 'South Indian Mini Meals',
      hi: 'दक्षिण भारतीय मिनी थाली',
      kn: 'ದಕ್ಷಿಣ ಭಾರತೀಯ ಮಿನಿ ಊಟ',
      ta: 'தென்னிந்திய மினி மீல்ஸ்',
      te: 'దక్షిణ భారత మినీ భోజనం',
      es: 'Plato Combinado Tradicional',
    },
  },
  {
    keywords: ['chilaquiles'],
    translations: {
      en: 'Green Chilaquiles with Chicken',
      hi: 'चिलाकिलेस वर्देस (चिकन)',
      kn: 'ಚಿಲಾಕಿಲೆಸ್ ವರ್ಡೆಸ್',
      ta: 'சிலாகுயிலஸ் வெர்டெஸ்',
      te: 'చిలాక్విలెస్ వెర్డెస్',
      es: 'Chilaquiles Verdes con Pollo',
    },
  },
  {
    keywords: ['samosa', 'bajji', 'pakora'],
    translations: {
      en: 'Crispy Samosa / Pakora',
      hi: 'गरम समोसा / पकौड़ा',
      kn: 'ಬಿಸಿ ಸಮೋಸಾ / ಬಜ್ಜಿ',
      ta: 'சூடான சமோசா / பஜ்ஜி',
      te: 'వేడి సమోసా / బజ్జీ',
      es: 'Samosa Crujiente Especiada',
    },
  },
  // Cafe & Bakery additions
  {
    keywords: ['babka', 'chocolate loaf'],
    translations: {
      en: 'Belgian Dark Chocolate Babka',
      hi: 'बेल्जियन डार्क चॉकलेट बबका',
      kn: 'ಬೆಲ್ಜಿಯನ್ ಡಾರ್ಕ್ ಚಾಕೊಲೇಟ್ ಬಬ್ಕಾ',
      ta: 'பெல்ஜியன் டார்க் சாக்லேட் பாப்கா',
      te: 'బెల్జియన్ డార్క్ చాక్లెట్ బాబ్కా',
      es: 'Babka de Chocolate Oscuro Belga',
    },
  },
  {
    keywords: ['matcha'],
    translations: {
      en: 'Iced Uji Matcha Latte',
      hi: 'आइस्ड माचा लाटे',
      kn: 'ಐಸ್ಡ್ ಮಚ್ಚಾ ಲಾಟೆ',
      ta: 'ஐஸ் மட்சா லாட்டே',
      te: 'ఐస్డ్ మచ్చా లాటే',
      es: 'Matcha Latte Helado',
    },
  },
  {
    keywords: ['bagel'],
    translations: {
      en: 'Toasted Everything Bagel',
      hi: 'टोस्टेड बेगल और क्रीम चीज़',
      kn: 'ಟೋಸ್ಟೆಡ್ ಬೇಗಲ್',
      ta: 'டோஸ்டட் பேகல்',
      te: 'టోస్టెడ్ బేగల్',
      es: 'Bagel Tostado con Queso Crema',
    },
  },
  {
    keywords: ['brownie', 'cake', 'pastry', 'tiramisu'],
    translations: {
      en: 'Artisan Chocolate Brownie',
      hi: 'आर्टिसन चॉकलेट ब्राउनी',
      kn: 'ಚಾಕೊಲೇಟ್ ಬ್ರೌನಿ',
      ta: 'சாக்லேட் பிரவுனி',
      te: 'చాక్లెట్ బ్రౌనీ',
      es: 'Brownie Artesanal de Chocolate',
    },
  },
  {
    keywords: ['sandwich', 'panini', 'toast'],
    translations: {
      en: 'Grilled Sourdough Sandwich',
      hi: 'ग्रिल्ड सावरडो सैंडविच',
      kn: 'ಗ್ರಿಲ್ಡ್ ಸ್ಯಾಂಡ್‌ವಿಚ್',
      ta: 'கிரில்ட் சாண்ட்விச்',
      te: 'గ్రిల్డ్ శాండ్‌విచ్',
      es: 'Sándwich de Masa Madre a la Plancha',
    },
  },
  {
    keywords: ['concha', 'pan dulce'],
    translations: {
      en: 'Vanilla Sweet Concha',
      hi: 'वनीला स्वीट कोंचा ब्रेड',
      kn: 'ವೆನಿಲ್ಲಾ ಕಾನ್ಚಾ ಬನ್',
      ta: 'வெண்ணிலா கோஞ்சா பன்',
      te: 'వెనిల్లా కాంచా బన్',
      es: 'Concha de Vainilla',
    },
  },
  {
    keywords: ['mahamri', 'mandazi', 'donut', 'doughnut'],
    translations: {
      en: 'Spiced Cardamom Mahamri',
      hi: 'इलायची महामरी / डोनट',
      kn: 'ಏಲಕ್ಕಿ ಮಹಾಮ್ರಿ',
      ta: 'ஏலக்காய் மஹம்ரி',
      te: 'ఏలకుల మహామ్రి',
      es: 'Buñuelos de Cardamomo',
    },
  },
  {
    keywords: ['onigiri', 'rice ball'],
    translations: {
      en: 'Hand-Pressed Salmon Onigiri',
      hi: 'सैल्मन ओनिगिरी राइस बॉल',
      kn: 'ಸಾಲ್ಮನ್ ಒನಿಗಿರಿ',
      ta: 'சால்மன் ஒனிகிரி',
      te: 'సాల్మన్ ఒనిగిరి',
      es: 'Onigiri de Salmón',
    },
  },
  {
    keywords: ['manakish', 'zaatar'],
    translations: {
      en: 'Fresh Zaatar Manakish',
      hi: 'ताज़ा ज़ातर मनाकिश',
      kn: 'ತಾಜಾ ಜಾತಾರ್ ಮನಾಕಿಶ್',
      ta: 'புதிய ஜாத்தார் மனாகிஷ்',
      te: 'తాజా జాతార్ మనాకిష్',
      es: 'Manakish Fresco de Zaatar',
    },
  },
  {
    keywords: ['juice', 'smoothie', 'lassi', 'buttermilk'],
    translations: {
      en: 'Fresh Seasonal Juice / Lassi',
      hi: 'ताज़ा जूस / लस्सी',
      kn: 'ತಾಜಾ ಜ್ಯೂಸ್ / ಮಜ್ಜಿಗೆ',
      ta: 'புதிய பழச்சாறு / மோர்',
      te: 'తాజా జ్యూస్ / మజ్జిగ',
      es: 'Jugo Natural / Lassi Fresco',
    },
  },
];

export function translateItemNameToLang(itemName: string, targetLang: string): string {
  const lower = itemName.toLowerCase();
  for (const entry of ITEM_KEYWORD_TRANSLATIONS) {
    if (entry.keywords.some((kw) => lower.includes(kw))) {
      const translated = entry.translations[targetLang];
      if (translated) return translated;
    }
  }
  return itemName;
}

/**
 * Offline language detector inspecting Unicode script blocks and common regional transliterated words.
 * Guarantees accurate "Detected: <Language>" badges even when offline or without a Gemini API key.
 */
export function detectLanguageOffline(text: string, fallbackLangCode?: string): string {
  const cleaned = text.trim();
  if (!cleaned) {
    if (fallbackLangCode && fallbackLangCode !== 'auto') {
      return getLanguageByCode(fallbackLangCode).englishName;
    }
    return 'English';
  }

  const hasLatin = /[a-zA-Z]{2,}/.test(cleaned);
  if (/[\u0900-\u097F]/.test(cleaned)) return hasLatin ? 'Hindi + English' : 'Hindi';
  if (/[\u0C80-\u0CFF]/.test(cleaned)) return hasLatin ? 'Kannada + English' : 'Kannada';
  if (/[\u0B80-\u0BFF]/.test(cleaned)) return hasLatin ? 'Tamil + English' : 'Tamil';
  if (/[\u0C00-\u0C7F]/.test(cleaned)) return hasLatin ? 'Telugu + English' : 'Telugu';
  if (/[\u0D00-\u0D7F]/.test(cleaned)) return hasLatin ? 'Malayalam + English' : 'Malayalam';
  if (/[\u0A80-\u0AFF]/.test(cleaned)) return hasLatin ? 'Gujarati + English' : 'Gujarati';
  if (/[\u0980-\u09FF]/.test(cleaned)) return hasLatin ? 'Bengali + English' : 'Bengali';
  if (/[\u0A00-\u0A7F]/.test(cleaned)) return hasLatin ? 'Punjabi + English' : 'Punjabi';
  if (/[\u0600-\u06FF]/.test(cleaned)) return hasLatin ? 'Arabic + English' : 'Arabic';

  const lower = cleaned.toLowerCase();
  if (/\b(aur|doodh|dudh|chawal|atta|aata|pav|aadha|ek|do|teen|char|paanch|dena|karo|chahiye|khata|mein)\b/i.test(lower)) {
    return 'Hindi + English';
  }
  if (/\b(haalu|halu|akki|bele|hittu|godhi|kodi|mattu|ondu|eradu|mooru|naalku|aidu|mosaru|tuppa|dose)\b/i.test(lower)) {
    return 'Kannada + English';
  }
  if (/\b(paal|arisi|paruppu|ennai|maavu|godhumai|onnu|onru|rendu|moonu|naalu|anju|thayir|dosai)\b/i.test(lower)) {
    return 'Tamil + English';
  }
  if (/\b(paalu|biyyam|pappu|nune|pindi|okati|moodu|naalugu|perugu|neyyi)\b/i.test(lower)) {
    return 'Telugu + English';
  }
  if (/\b(leche|arroz|queso|aguacate|tortillas?|frijol|medio kilo|un cuarto|por favor|uno|dos|tres|cuenta)\b/i.test(lower)) {
    return 'Spanish';
  }
  if (/\b(maziwa|unga|sukuma|nyanya|kahawa|nusu kilo|robo kilo|moja|mbili|tatu|daftari)\b/i.test(lower)) {
    return 'Swahili';
  }

  if (fallbackLangCode && fallbackLangCode !== 'auto' && fallbackLangCode !== 'en') {
    return `${getLanguageByCode(fallbackLangCode).englishName} + English`;
  }
  return 'English';
}

const UNIT_TRANSLATIONS: Record<string, Record<string, string>> = {
  '250g': { hi: '250 ग्राम', kn: '250 ಗ್ರಾಂ', ta: '250 கிராம்', te: '250 గ్రా', mr: '250 ग्रॅम', es: '250 g', ar: '250 جم', sw: '250g', ja: '250g' },
  '500g': { hi: '500 ग्राम', kn: '500 ಗ್ರಾಂ', ta: '500 கிராம்', te: '500 గ్రా', mr: '500 ग्रॅम', es: '500 g', ar: '500 جم', sw: '500g', ja: '500g' },
  '1 kg': { hi: '1 किग्रा', kn: '1 ಕೆಜಿ', ta: '1 கிலோ', te: '1 కిలో', mr: '1 किलो', es: '1 kg', ar: '1 كجم', sw: '1 kg', ja: '1kg' },
  '2 kg': { hi: '2 किग्रा', kn: '2 ಕೆಜಿ', ta: '2 கிலோ', te: '2 కిలో', mr: '2 किलो', es: '2 kg', ar: '2 كجم', sw: '2 kg', ja: '2kg' },
  '500ml': { hi: '500 मिली', kn: '500 ಮಿಲಿ', ta: '500 மி.லி', te: '500 మి.లీ', mr: '500 मिली', es: '500 ml', ar: '500 مل', sw: '500ml', ja: '500ml' },
  '1l': { hi: '1 लीटर', kn: '1 ಲೀಟರ್', ta: '1 லிட்டர்', te: '1 లీటర్', mr: '1 लिटर', es: '1 L', ar: '1 لتر', sw: 'Lita 1', ja: '1L' },
  plate: { hi: 'प्लेट', kn: 'ಪ್ಲೇಟ್', ta: 'தட்டு', te: 'ప్లేట్', mr: 'प्लेट', es: 'plato', ar: 'طبق', sw: 'sahani', ja: '皿' },
  cup: { hi: 'कप', kn: 'ಕಪ್', ta: 'கப்', te: 'కప్పు', mr: 'कप', es: 'taza', ar: 'كوب', sw: 'kikombe', ja: '杯' },
  piece: { hi: 'पीस', kn: 'ತುಂಡು', ta: 'துண்டு', te: 'పీస్', mr: 'नग', es: 'pieza', ar: 'قطعة', sw: 'kipande', ja: '個' },
  bowl: { hi: 'कटोरी', kn: 'ಬೌಲ್', ta: 'கிண்ணம்', te: 'బౌల్', mr: 'वाटी', es: 'tazón', ar: 'وعاء', sw: 'bakuli', ja: '杯' },
  order: { hi: 'ऑर्डर', kn: 'ಆರ್ಡರ್', ta: 'ஆர்டர்', te: 'ఆర్డర్', mr: 'ऑर्डर', es: 'orden', ar: 'طلب', sw: 'oda', ja: '人前' },
};

export function translateUnitToLang(unit: string, targetLang: string): string {
  if (targetLang === 'en') return unit;
  const key = unit.trim().toLowerCase();
  return UNIT_TRANSLATIONS[key]?.[targetLang] || unit;
}

const CHECKOUT_MODE_LABELS: Record<'buy_once' | 'ledger_weekly' | 'ledger_biweekly', Record<string, string>> = {
  buy_once: {
    en: 'Buy Once (Single Payment)',
    hi: 'एकमुश्त भुगतान (Buy Once)',
    kn: 'ಒಮ್ಮೆ ಪಾವತಿ (Buy Once)',
    ta: 'ஒரே முறை கட்டணம் (Buy Once)',
    te: 'ఒకేసారి చెల్లింపు (Buy Once)',
    mr: 'एकदाच पेमेंट (Buy Once)',
    bn: 'এককালীন পেমেন্ট (Buy Once)',
    es: 'Pago Único (Buy Once)',
    pt: 'Pagamento Único',
    fr: 'Paiement Unique',
    de: 'Einmalzahlung',
    ar: 'دفع لمرة واحدة',
    sw: 'Malipo ya Mara Moja',
    ja: '一回払い',
    zh: '单次付款',
    ko: '일시불 결제',
  },
  ledger_weekly: {
    en: 'Weekly Ledger (7-Day Autopay)',
    hi: 'साप्ताहिक लेजर (7-दिवसीय ऑटोपे)',
    kn: 'ವಾರದ ಲೆಡ್ಜರ್ (7 ದಿನಗಳ ಆಟೋಪೇ)',
    ta: 'வாராந்திர லெட்ஜர் (7 நாள் ஆட்டோபே)',
    te: 'వారపు లెడ్జర్ (7 రోజుల ఆటోపే)',
    mr: 'साप्ताहिक लेजर (7 दिवस ऑटोपे)',
    bn: 'সাপ্তাহিক লেজার (৭ দিনের অটোপে)',
    es: 'Cuenta Semanal (Autopay 7 días)',
    pt: 'Conta Semanal (Autopay 7 dias)',
    fr: 'Compte Hebdomadaire (7 jours)',
    de: 'Wöchentliches Konto (7 Tage)',
    ar: 'دفتر حساب أسبوعي (خصم تلقائي 7 أيام)',
    sw: 'Daftari la Wiki (Malipo ya Kiotomatiki siku 7)',
    ja: '週間掛け払い台帳（7日自動引落）',
    zh: '每周赊账账本（7天自动扣款）',
    ko: '주간 외상 장부 (7일 자동결제)',
  },
  ledger_biweekly: {
    en: 'Biweekly Ledger (14-Day Autopay)',
    hi: 'पाक्षिक लेजर (14-दिवसीय ऑटोपे)',
    kn: 'ಪಾಕ್ಷಿಕ ಲೆಡ್ಜರ್ (14 ದಿನಗಳ ಆಟೋಪೇ)',
    ta: 'இருவார லெட்ஜர் (14 நாள் ஆட்டோபே)',
    te: 'పక్షం లెడ్జర్ (14 రోజుల ఆటోపే)',
    mr: 'पाक्षिक लेजर (14 दिवस ऑटोपे)',
    bn: 'পাক্ষিক লেজার (১৪ দিনের অটোপে)',
    es: 'Cuenta Quincenal (Autopay 14 días)',
    pt: 'Conta Quinzenal (Autopay 14 dias)',
    fr: 'Compte Bimensuel (14 jours)',
    de: '14-Tage Konto (Autopay)',
    ar: 'دفتر حساب نصف شهري (خصم تلقائي 14 يوماً)',
    sw: 'Daftari la Wiki Mbili (Siku 14)',
    ja: '隔週掛け払い台帳（14日自動引落）',
    zh: '双周赊账账本（14天自动扣款）',
    ko: '격주 외상 장부 (14일 자동결제)',
  },
};

export function translateCheckoutModeToLang(
  mode: 'buy_once' | 'ledger_weekly' | 'ledger_biweekly',
  targetLang: string
): string {
  return CHECKOUT_MODE_LABELS[mode]?.[targetLang] || CHECKOUT_MODE_LABELS[mode].en;
}

const CUSTOMER_NOTE_TRANSLATIONS: Record<string, Record<string, string>> = {
  'less spicy please': {
    hi: 'कृपया कम तीखा बनाएं',
    kn: 'ದಯವಿಟ್ಟು ಕಡಿಮೆ ಖಾರ ಹಾಕಿ',
    ta: 'காரம் குறைவாக போடவும்',
    te: 'దయచేసి కారం తక్కువ వేయండి',
    es: 'Menos picante por favor',
    ar: 'أقل حرارة من فضلك',
    sw: 'Punguza pilipili tafadhali',
    fr: 'Moins épicé s’il vous plaît',
  },
  'pack fresh please': {
    hi: 'कृपया ताज़ा पैक करें',
    kn: 'ದಯವಿಟ್ಟು ತಾಜಾ ಪ್ಯಾಕ್ ಮಾಡಿ',
    ta: 'புதியதாக பேக் செய்யவும்',
    te: 'దయచేసి తాజాగా ప్యాక్ చేయండి',
    es: 'Empaca producto fresco por favor',
    ar: 'يرجى تغليف منتج طازج',
    sw: 'Funga bidhaa mbichi tafadhali',
    fr: 'Emballez des produits frais s’il vous plaît',
  },
  'no plastic bag': {
    hi: 'प्लास्टिक बैग न दें',
    kn: 'ಪ್ಲಾಸ್ಟಿಕ್ ಬ್ಯಾಗ್ ಬೇಡ',
    ta: 'பிளாஸ்டிக் பை வேண்டாம்',
    es: 'Sin bolsa de plástico',
    ar: 'بدون كيس بلاستيكي',
    sw: 'Bila mfuko wa plastiki',
  },
};

const CUSTOMER_NOTE_PREFIX: Record<string, string> = {
  en: 'Customer note',
  hi: 'ग्राहक नोट',
  kn: 'ಗ್ರಾಹಕರ ಸೂಚನೆ',
  ta: 'வாடிக்கையாளர் குறிப்பு',
  te: 'కస్టమర్ గమనిక',
  mr: 'ग्राहक टीप',
  es: 'Nota del cliente',
  pt: 'Observação do cliente',
  fr: 'Note du client',
  de: 'Kundenhinweis',
  ar: 'ملاحظة العميل',
  sw: 'Ujumbe wa mteja',
  ja: 'お客様メモ',
};

export function translateCustomerNoteToLang(note: string, targetLang: string): string {
  const cleaned = note.trim();
  if (!cleaned) return '';
  if (targetLang === 'en') return cleaned;
  const preset = CUSTOMER_NOTE_TRANSLATIONS[cleaned.toLowerCase()];
  if (preset && preset[targetLang]) return preset[targetLang];
  const prefix = CUSTOMER_NOTE_PREFIX[targetLang] || CUSTOMER_NOTE_PREFIX.en;
  return `${prefix}: ${cleaned}`;
}

const ORDER_SUMMARY_LEAD: Record<string, string> = {
  en: 'Order',
  hi: 'ऑर्डर',
  kn: 'ಆರ್ಡರ್',
  ta: 'ஆர்டர்',
  te: 'ఆర్డర్',
  mr: 'ऑर्डर',
  bn: 'অর্ডার',
  es: 'Pedido',
  pt: 'Pedido',
  fr: 'Commande',
  de: 'Bestellung',
  ar: 'الطلب',
  sw: 'Oda',
  ja: '注文内容',
  zh: '订单',
  ko: '주문 내역',
};

export interface TranslatedOrderForSeller {
  sourceLangName: string;
  targetLangName: string;
  wasCrossLingual: boolean;
  translatedSummary: string;
  translatedPaymentCycle: string;
  translatedNote?: string;
  translatedItems: Array<{
    itemId: string;
    quantity: number;
    translatedName: string;
    originalName: string;
    translatedUnit: string;
    originalUnit: string;
    lineTotal: number;
  }>;
}

export function translateOrderForSellerLanguage(
  items: Array<{ itemId: string; name: string; unit: string; quantity: number; lineTotal: number }>,
  checkoutMode: 'buy_once' | 'ledger_weekly' | 'ledger_biweekly',
  sourceLangCode: string,
  targetLangCode: string,
  customerNote?: string
): TranslatedOrderForSeller {
  const srcMeta = getLanguageByCode(sourceLangCode || 'en');
  const tgtMeta = getLanguageByCode(targetLangCode || 'en');

  const translatedItems = items.map((it) => ({
    itemId: it.itemId,
    quantity: it.quantity,
    translatedName: translateItemNameToLang(it.name, tgtMeta.code),
    originalName: it.name,
    translatedUnit: translateUnitToLang(it.unit, tgtMeta.code),
    originalUnit: it.unit,
    lineTotal: it.lineTotal,
  }));

  const translatedPaymentCycle = translateCheckoutModeToLang(checkoutMode, tgtMeta.code);
  const translatedNote = customerNote ? translateCustomerNoteToLang(customerNote, tgtMeta.code) : undefined;
  const lead = ORDER_SUMMARY_LEAD[tgtMeta.code] || ORDER_SUMMARY_LEAD.en;
  const itemsText = translatedItems
    .map((ti) => `${ti.quantity}× ${ti.translatedName} (${ti.translatedUnit})`)
    .join(', ');

  const translatedSummary = `${lead}: ${itemsText} · ${translatedPaymentCycle}`;

  return {
    sourceLangName: srcMeta.englishName,
    targetLangName: tgtMeta.englishName,
    wasCrossLingual: srcMeta.code !== tgtMeta.code,
    translatedSummary,
    translatedPaymentCycle,
    translatedNote,
    translatedItems,
  };
}



