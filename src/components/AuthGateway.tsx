import React, { useEffect, useRef, useState } from 'react';
import {
  Camera,
  ChevronDown,
  ImagePlus,
  Mail,
  Plus,
  Smartphone,
  Sparkles,
  Store,
  Trash2,
  User,
} from 'lucide-react';
import { useTvarita } from '../context/TvaritaContext';
import {
  AUTOPAY_RAIL_META,
  CITY_PRESETS,
  COUNTRY_PROFILES,
  CURRENCIES,
  getCountryProfile,
  getLanguageByCode,
  getRegionalStarterCatalog,
  LANGUAGES,
} from '../lib/localization';
import { compressImageFile } from '../lib/imageUtils';
import {
  DEMO_CUSTOMER_IDS,
  DEMO_SELLER_IDS,
  GENERATED_STORE_IMAGES,
} from '../data/seedData';
import { StorefrontImage } from './StorefrontImage';
import type {
  AutopayRailId,
  FulfillmentMode,
  MenuItem,
  StoreCategory,
  UserRole,
} from '../types/tvarita';

const STORE_CATEGORIES: { id: StoreCategory; label: string }[] = [
  { id: 'kirana_grocery', label: 'Grocery & Kirana' },
  { id: 'pharmacy', label: 'Pharmacy' },
  { id: 'restaurant_tiffin', label: 'Restaurant & Tiffin' },
  { id: 'cafe_bakery', label: 'Cafe & Bakery' },
];

const CATEGORY_SHORT: Record<StoreCategory, string> = {
  kirana_grocery: 'Kirana',
  pharmacy: 'Pharmacy',
  restaurant_tiffin: 'Restaurant',
  cafe_bakery: 'Cafe',
};

export function AuthGateway() {
  const {
    loginAsDemoSeller,
    loginAsDemoCustomer,
    loginExisting,
    registerSellerStore,
    registerCustomer,
    merchants,
    customers,
    language,
  } = useTvarita();

  const demoSellers = DEMO_SELLER_IDS.map((id) => merchants.find((m) => m.id === id)).filter(
    (m): m is NonNullable<typeof m> => Boolean(m)
  );
  const demoCustomers = DEMO_CUSTOMER_IDS.map((id) => customers.find((c) => c.id === id)).filter(
    (c): c is NonNullable<typeof c> => Boolean(c)
  );

  const [role, setRole] = useState<UserRole>('customer');
  const [authTab, setAuthTab] = useState<'login' | 'register'>('login');
  const [demoMenuOpen, setDemoMenuOpen] = useState(false);
  const demoRef = useRef<HTMLDivElement>(null);

  // Sign-In state
  const [dialCode, setDialCode] = useState('+91');
  const [phoneInput, setPhoneInput] = useState('98861 55209');
  const [otpSent, setOtpSent] = useState(false);
  const [otpCode, setOtpCode] = useState('');
  const [otpError, setOtpError] = useState('');
  const [gmailInput, setGmailInput] = useState('');
  const [showGmail, setShowGmail] = useState(false);

  // Seller Registration State
  const [storeName, setStoreName] = useState('');
  const [ownerName, setOwnerName] = useState('');
  const [sellerContact, setSellerContact] = useState('');
  const [category, setCategory] = useState<StoreCategory>('kirana_grocery');
  const [storefrontPhotoUrl, setStorefrontPhotoUrl] = useState('');
  const [sellerCountryCode, setSellerCountryCode] = useState('IN');
  const [sellerCityId, setSellerCityId] = useState('bengaluru');
  const [sellerCity, setSellerCity] = useState('Bengaluru');
  const [sellerNeighborhood, setSellerNeighborhood] = useState('Indiranagar 100ft Rd');
  const [sellerCurrencyCode, setSellerCurrencyCode] = useState('INR');
  const [sellerDefaultLang, setSellerDefaultLang] = useState('en');
  const [fulfillmentMode, setFulfillmentMode] = useState<FulfillmentMode>('inventory_autopilot');
  const [menuItems, setMenuItems] = useState<MenuItem[]>(() =>
    getRegionalStarterCatalog('IN', 'kirana_grocery')
  );
  const [sellerFormError, setSellerFormError] = useState('');

  // Customer Registration State
  const [custName, setCustName] = useState('');
  const [custContact, setCustContact] = useState('');
  const [custCountryCode, setCustCountryCode] = useState('IN');
  const [custCityId, setCustCityId] = useState('bengaluru');
  const [custCity, setCustCity] = useState('Bengaluru');
  const [custNeighborhood, setCustNeighborhood] = useState('Indiranagar 100ft Rd');
  const [custCurrencyCode, setCustCurrencyCode] = useState('INR');
  const [custLang, setCustLang] = useState(language || 'hi');
  const [custDefaultRail, setCustDefaultRail] = useState<AutopayRailId>('upi_autopay');
  const [custFormError, setCustFormError] = useState('');

  useEffect(() => {
    const onOutside = (e: MouseEvent) => {
      if (demoRef.current && !demoRef.current.contains(e.target as Node)) {
        setDemoMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', onOutside);
    return () => document.removeEventListener('mousedown', onOutside);
  }, []);

  const sellerCountry = getCountryProfile(sellerCountryCode);
  const customerCountry = getCountryProfile(custCountryCode);

  const handleSwitchRole = (nextRole: UserRole) => {
    setRole(nextRole);
    setDemoMenuOpen(false);
    setOtpSent(false);
    setOtpCode('');
    setOtpError('');
    setShowGmail(false);
    setGmailInput('');
    setSellerFormError('');
    setCustFormError('');
    setPhoneInput(nextRole === 'seller' ? '98450 22190' : '98861 55209');
  };

  const handleVerifyOtp = (e: React.FormEvent) => {
    e.preventDefault();
    if (otpCode.trim().length !== 6) {
      setOtpError('Enter the 6-digit OTP (or tap Demo OTP: 123456).');
      return;
    }
    setOtpError('');
    loginExisting(role, `${dialCode} ${phoneInput}`, 'otp');
  };

  const applySellerCountry = (code: string) => {
    const cp = getCountryProfile(code);
    setSellerCountryCode(code);
    setSellerCurrencyCode(cp.currencyCode);
    setSellerDefaultLang(cp.defaultLanguage);
    const preset = CITY_PRESETS.find((c) => c.countryCode === code);
    if (preset) {
      setSellerCityId(preset.id);
      setSellerCity(preset.city);
      setSellerNeighborhood(preset.neighborhood);
    }
    setMenuItems(getRegionalStarterCatalog(code, category));
  };

  const handleSellerCategoryChange = (nextCat: StoreCategory) => {
    setCategory(nextCat);
    setFulfillmentMode(
      nextCat === 'restaurant_tiffin' || nextCat === 'cafe_bakery'
        ? 'made_to_order'
        : 'inventory_autopilot'
    );
    setMenuItems(getRegionalStarterCatalog(sellerCountryCode, nextCat));
  };

  const handleStorefrontPhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await compressImageFile(file, 720, 440, 0.78);
      setStorefrontPhotoUrl(dataUrl);
    } catch {
      setSellerFormError('Please choose a valid JPG or PNG photo.');
    }
  };

  const handleCompleteSellerRegistration = (e: React.FormEvent) => {
    e.preventDefault();
    if (!storeName.trim() || !ownerName.trim()) {
      setSellerFormError('Please enter your Store Name and Owner Name.');
      return;
    }
    if (!sellerCity.trim() || !sellerNeighborhood.trim()) {
      setSellerFormError('Please enter your neighborhood and city.');
      return;
    }
    const cleanedMenu = menuItems.filter((i) => i.name.trim().length > 0);
    if (cleanedMenu.length === 0) {
      setSellerFormError('Please keep at least one item in your menu.');
      return;
    }
    setSellerFormError('');
    registerSellerStore({
      storeName: storeName.trim(),
      ownerName: ownerName.trim(),
      contact: sellerContact.trim() || `${sellerCountry.dialCode} 90000 12345`,
      category,
      neighborhood: sellerNeighborhood.trim(),
      city: sellerCity.trim(),
      cityId: sellerCityId,
      countryCode: sellerCountryCode,
      currencyCode: sellerCurrencyCode,
      defaultLanguage: sellerDefaultLang,
      fulfillmentMode,
      defaultPrepMinutes: fulfillmentMode === 'inventory_autopilot' ? 5 : 10,
      storefrontPhotoUrl:
        storefrontPhotoUrl ||
        (category === 'pharmacy'
          ? GENERATED_STORE_IMAGES.pharmacy
          : category === 'restaurant_tiffin'
            ? GENERATED_STORE_IMAGES.tiffin
            : category === 'cafe_bakery'
              ? GENERATED_STORE_IMAGES.cafe
              : GENERATED_STORE_IMAGES.kirana),
      enabledRails: sellerCountry.autopayRails,
      menu: cleanedMenu,
    });
  };

  const applyCustomerCountry = (code: string) => {
    const cp = getCountryProfile(code);
    setCustCountryCode(code);
    setCustCurrencyCode(cp.currencyCode);
    setCustDefaultRail(cp.autopayRails[0]);
    const preset = CITY_PRESETS.find((c) => c.countryCode === code);
    if (preset) {
      setCustCityId(preset.id);
      setCustCity(preset.city);
      setCustNeighborhood(preset.neighborhood);
    }
  };

  const handleCustomerRegisterSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!custName.trim()) {
      setCustFormError('Please enter your full name.');
      return;
    }
    if (!custCity.trim() || !custNeighborhood.trim()) {
      setCustFormError('Please enter your neighborhood and city.');
      return;
    }
    setCustFormError('');
    registerCustomer({
      fullName: custName.trim(),
      contact: custContact.trim() || `${customerCountry.dialCode} 98800 54321`,
      neighborhood: custNeighborhood.trim(),
      city: custCity.trim(),
      cityId: custCityId,
      countryCode: custCountryCode,
      preferredCurrency: custCurrencyCode,
      preferredLanguage: custLang,
      defaultAutopayRail: custDefaultRail,
    });
  };

  return (
    <main className="min-h-screen bg-[#F8FAFC] px-4 py-10 sm:py-14 flex flex-col items-center justify-center">
      {/* Brand Lockup */}
      <div className="mb-6 flex flex-col items-center text-center">
        <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-slate-900 font-mono text-sm font-bold text-white shadow-sm">
          KV
        </div>
        <h1 className="mt-3 text-2xl font-bold tracking-tight text-slate-900">KAVO</h1>
        <p className="mt-1 text-sm text-slate-500">
          Neighborhood shopping, voice ordering, and simple Ledger billing
        </p>
      </div>

      {/* Single Clean Centered White Card (max-w-md) */}
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white shadow-sm">
        {/* Crisp Role Toggle: I am a Customer | I am a Seller */}
        <div className="grid grid-cols-2 border-b border-slate-200 p-1.5 bg-slate-50 rounded-t-2xl gap-1.5">
          <button
            type="button"
            onClick={() => handleSwitchRole('customer')}
            className={`flex items-center justify-center gap-2 rounded-xl py-2.5 text-sm font-semibold transition-colors ${
              role === 'customer'
                ? 'bg-white text-slate-900 shadow-xs border border-slate-200'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            <User className="h-4 w-4 text-blue-600" />
            <span>I am a Customer</span>
          </button>
          <button
            type="button"
            onClick={() => handleSwitchRole('seller')}
            className={`flex items-center justify-center gap-2 rounded-xl py-2.5 text-sm font-semibold transition-colors ${
              role === 'seller'
                ? 'bg-white text-slate-900 shadow-xs border border-slate-200'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            <Store className="h-4 w-4 text-blue-600" />
            <span>I am a Seller</span>
          </button>
        </div>

        <div className="p-6 space-y-5">
          {/* Role-Filtered 1-Click "Try with Demo Account" Dropdown */}
          <div className="relative" ref={demoRef}>
            <button
              type="button"
              onClick={() => setDemoMenuOpen((v) => !v)}
              className="flex w-full items-center justify-between rounded-xl border border-blue-200 bg-blue-50/70 px-4 py-3 text-sm font-semibold text-blue-700 hover:bg-blue-50 transition-colors"
            >
              <span className="inline-flex items-center gap-2">
                <Sparkles className="h-4 w-4" />
                <span>
                  {role === 'customer'
                    ? 'Try with Demo Customer'
                    : 'Try with Demo Seller'}
                </span>
              </span>
              <ChevronDown
                className={`h-4 w-4 transition-transform ${demoMenuOpen ? 'rotate-180' : ''}`}
              />
            </button>

            {demoMenuOpen && (
              <div className="absolute inset-x-0 top-full z-50 mt-2 max-h-96 overflow-y-auto rounded-2xl border border-slate-200 bg-white p-2 shadow-xl">
                {role === 'customer' ? (
                  <div>
                    <div className="px-2.5 py-1 text-xs font-semibold text-slate-400">
                      Demo Customers ({demoCustomers.length})
                    </div>
                    <div className="space-y-1">
                      {demoCustomers.map((cust) => {
                        const langMeta = getLanguageByCode(cust.preferredLanguage);
                        return (
                          <button
                            key={cust.id}
                            type="button"
                            onClick={() => {
                              setDemoMenuOpen(false);
                              loginAsDemoCustomer(cust.id);
                            }}
                            className="flex w-full items-center gap-3 rounded-xl px-2.5 py-2 text-left hover:bg-slate-50 transition-colors"
                          >
                            {cust.profilePhotoUrl ? (
                              <img
                                src={cust.profilePhotoUrl}
                                alt={cust.fullName}
                                className="h-9 w-9 shrink-0 rounded-full border border-slate-200 object-cover"
                              />
                            ) : (
                              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-slate-900 text-xs font-bold text-white">
                                {cust.fullName.slice(0, 2).toUpperCase()}
                              </div>
                            )}
                            <div className="min-w-0 flex-1">
                              <div className="truncate text-sm font-semibold text-slate-900">
                                {cust.fullName}
                              </div>
                              <div className="truncate text-xs text-slate-500">
                                {langMeta.englishName} · {cust.city} · Trust {cust.trustScore}/100
                              </div>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ) : (
                  <div>
                    <div className="px-2.5 py-1 text-xs font-semibold text-slate-400">
                      Demo Sellers ({demoSellers.length})
                    </div>
                    <div className="space-y-1">
                      {demoSellers.map((store) => {
                        const cur = CURRENCIES[store.currencyCode] || CURRENCIES.INR;
                        return (
                          <button
                            key={store.id}
                            type="button"
                            onClick={() => {
                              setDemoMenuOpen(false);
                              loginAsDemoSeller(store.id);
                            }}
                            className="flex w-full items-center gap-3 rounded-xl px-2.5 py-2 text-left hover:bg-slate-50 transition-colors"
                          >
                            <div className="h-9 w-9 shrink-0 overflow-hidden rounded-lg border border-slate-200 bg-slate-100">
                              <StorefrontImage
                                src={store.storefrontPhotoUrl}
                                alt={store.storeName}
                                category={store.category}
                                storeName={store.storeName}
                                className="h-full w-full"
                              />
                            </div>
                            <div className="min-w-0 flex-1">
                              <div className="truncate text-sm font-semibold text-slate-900">
                                {store.storeName}
                              </div>
                              <div className="truncate text-xs text-slate-500">
                                {CATEGORY_SHORT[store.category]} · {store.city} · {cur.code} {cur.symbol}
                              </div>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Clean Sign In / Register Switch */}
          <div className="grid grid-cols-2 rounded-xl bg-slate-100 p-1">
            <button
              type="button"
              onClick={() => setAuthTab('login')}
              className={`rounded-lg py-2 text-xs font-semibold transition-colors ${
                authTab === 'login'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => setAuthTab('register')}
              className={`rounded-lg py-2 text-xs font-semibold transition-colors ${
                authTab === 'register'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Register
            </button>
          </div>

          {/* SIGN IN FORM */}
          {authTab === 'login' && (
            <div className="space-y-4">
              <form onSubmit={handleVerifyOtp} className="space-y-3">
                <label className="block text-xs font-semibold text-slate-700">
                  Mobile Number
                </label>
                <div className="flex gap-2">
                  <select
                    value={dialCode}
                    onChange={(e) => setDialCode(e.target.value)}
                    aria-label="Country dial code"
                    className="w-20 rounded-xl border border-slate-200 bg-white px-2 py-2.5 text-xs num-tabular text-slate-900"
                  >
                    <option value="+91">+91</option>
                    <option value="+52">+52</option>
                    <option value="+254">+254</option>
                    <option value="+971">+971</option>
                    <option value="+44">+44</option>
                    <option value="+1">+1</option>
                    <option value="+81">+81</option>
                  </select>
                  <div className="relative flex-1">
                    <Smartphone className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                      type="tel"
                      value={phoneInput}
                      onChange={(e) => setPhoneInput(e.target.value)}
                      placeholder="98861 55209"
                      className="w-full rounded-xl border border-slate-200 bg-white py-2.5 ps-9 pe-3 text-sm num-tabular text-slate-900 placeholder:text-slate-400"
                    />
                  </div>
                </div>

                {!otpSent ? (
                  <button
                    type="button"
                    onClick={() => {
                      setOtpSent(true);
                      setOtpError('');
                    }}
                    className="w-full rounded-xl bg-slate-900 py-3 text-sm font-semibold text-white hover:bg-slate-800 transition-colors"
                  >
                    Send OTP
                  </button>
                ) : (
                  <div className="space-y-3 pt-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-slate-600">Enter 6-digit OTP</span>
                      <button
                        type="button"
                        onClick={() => {
                          setOtpCode('123456');
                          setOtpError('');
                        }}
                        className="font-semibold text-blue-600 hover:underline num-tabular"
                      >
                        Fill Demo OTP (123456)
                      </button>
                    </div>
                    <input
                      type="text"
                      maxLength={6}
                      value={otpCode}
                      onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, ''))}
                      placeholder="123456"
                      className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-center text-base num-tabular font-bold tracking-[0.3em] text-slate-900"
                    />
                    {otpError && <p className="text-xs text-rose-600">{otpError}</p>}
                    <button
                      type="submit"
                      className="w-full rounded-xl bg-blue-600 py-3 text-sm font-semibold text-white hover:bg-blue-700 transition-colors"
                    >
                      Verify &amp; Sign In
                    </button>
                  </div>
                )}
              </form>

              <div className="relative flex items-center justify-center">
                <div className="w-full border-t border-slate-200" />
                <span className="bg-white px-3 text-xs text-slate-400">or</span>
                <div className="w-full border-t border-slate-200" />
              </div>

              {!showGmail ? (
                <button
                  type="button"
                  onClick={() => setShowGmail(true)}
                  className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition-colors"
                >
                  <Mail className="h-4 w-4 text-blue-600" />
                  <span>Sign in with Gmail</span>
                </button>
              ) : (
                <div className="flex gap-2">
                  <input
                    type="email"
                    value={gmailInput}
                    onChange={(e) => setGmailInput(e.target.value)}
                    placeholder="you@gmail.com"
                    className="flex-1 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (gmailInput.trim()) loginExisting(role, gmailInput.trim(), 'google');
                    }}
                    className="rounded-xl bg-slate-900 px-4 py-2.5 text-xs font-semibold text-white hover:bg-slate-800"
                  >
                    Continue
                  </button>
                </div>
              )}
            </div>
          )}

          {/* CUSTOMER REGISTER FORM */}
          {authTab === 'register' && role === 'customer' && (
            <form onSubmit={handleCustomerRegisterSubmit} className="space-y-3.5">
              {custFormError && (
                <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700">
                  {custFormError}
                </div>
              )}

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">Full Name *</label>
                <input
                  type="text"
                  required
                  value={custName}
                  onChange={(e) => setCustName(e.target.value)}
                  placeholder="e.g. Priya Deshpande"
                  className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Mobile or Email
                </label>
                <input
                  type="text"
                  value={custContact}
                  onChange={(e) => setCustContact(e.target.value)}
                  placeholder="+91 98800 54321"
                  className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Neighborhood *
                  </label>
                  <input
                    type="text"
                    required
                    value={custNeighborhood}
                    onChange={(e) => setCustNeighborhood(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">City *</label>
                  <input
                    type="text"
                    required
                    value={custCity}
                    onChange={(e) => setCustCity(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">Country *</label>
                  <select
                    value={custCountryCode}
                    onChange={(e) => applyCustomerCountry(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900"
                  >
                    {Object.values(COUNTRY_PROFILES).map((cp) => (
                      <option key={cp.countryCode} value={cp.countryCode}>
                        {cp.countryName}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">Currency</label>
                  <select
                    value={custCurrencyCode}
                    onChange={(e) => setCustCurrencyCode(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm num-tabular text-slate-900"
                  >
                    {Object.values(CURRENCIES).map((cur) => (
                      <option key={cur.code} value={cur.code}>
                        {cur.code} ({cur.symbol})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Preferred Speaking Language (Voice Orders)
                </label>
                <select
                  value={custLang}
                  onChange={(e) => setCustLang(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900"
                >
                  {LANGUAGES.map((l) => (
                    <option key={l.code} value={l.code}>
                      {l.englishName} ({l.nativeName})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Default Autopay Method
                </label>
                <select
                  value={custDefaultRail}
                  onChange={(e) => setCustDefaultRail(e.target.value as AutopayRailId)}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900"
                >
                  {customerCountry.autopayRails.map((r) => (
                    <option key={r} value={r}>
                      {AUTOPAY_RAIL_META[r].shortLabel}
                    </option>
                  ))}
                </select>
              </div>

              <button
                type="submit"
                className="w-full rounded-xl bg-blue-600 py-3 text-sm font-semibold text-white hover:bg-blue-700 transition-colors"
              >
                Create Customer Account
              </button>
            </form>
          )}

          {/* SELLER REGISTER FORM */}
          {authTab === 'register' && role === 'seller' && (
            <form onSubmit={handleCompleteSellerRegistration} className="space-y-3.5 max-h-[60vh] overflow-y-auto pe-1">
              {sellerFormError && (
                <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700">
                  {sellerFormError}
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Store Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={storeName}
                    onChange={(e) => setStoreName(e.target.value)}
                    placeholder="Kaveri Kirana"
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Owner Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={ownerName}
                    onChange={(e) => setOwnerName(e.target.value)}
                    placeholder="Suresh Gowda"
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">Category</label>
                  <select
                    value={category}
                    onChange={(e) => handleSellerCategoryChange(e.target.value as StoreCategory)}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900"
                  >
                    {STORE_CATEGORIES.map((cat) => (
                      <option key={cat.id} value={cat.id}>
                        {cat.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Store Language
                  </label>
                  <select
                    value={sellerDefaultLang}
                    onChange={(e) => setSellerDefaultLang(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900"
                  >
                    {LANGUAGES.map((l) => (
                      <option key={l.code} value={l.code}>
                        {l.englishName}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">Country *</label>
                  <select
                    value={sellerCountryCode}
                    onChange={(e) => applySellerCountry(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900"
                  >
                    {Object.values(COUNTRY_PROFILES).map((cp) => (
                      <option key={cp.countryCode} value={cp.countryCode}>
                        {cp.countryName}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">Currency</label>
                  <select
                    value={sellerCurrencyCode}
                    onChange={(e) => setSellerCurrencyCode(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm num-tabular text-slate-900"
                  >
                    {Object.values(CURRENCIES).map((cur) => (
                      <option key={cur.code} value={cur.code}>
                        {cur.code} ({cur.symbol})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Neighborhood *
                  </label>
                  <input
                    type="text"
                    required
                    value={sellerNeighborhood}
                    onChange={(e) => setSellerNeighborhood(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">City *</label>
                  <input
                    type="text"
                    required
                    value={sellerCity}
                    onChange={(e) => setSellerCity(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900"
                  />
                </div>
              </div>

              {/* Compact Storefront Photo Picker */}
              <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-slate-200 bg-white">
                  {storefrontPhotoUrl ? (
                    <img
                      src={storefrontPhotoUrl}
                      alt="Storefront"
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <Camera className="h-5 w-5 text-slate-400" />
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <label className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-semibold text-blue-600 hover:underline">
                    <ImagePlus className="h-3.5 w-3.5" />
                    <span>{storefrontPhotoUrl ? 'Change Store Photo' : 'Upload Store Photo'}</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleStorefrontPhotoUpload}
                      className="hidden"
                    />
                  </label>
                  <div className="mt-1 flex flex-wrap gap-1.5 text-[11px] text-slate-500">
                    {(
                      [
                        ['Kirana', GENERATED_STORE_IMAGES.kirana],
                        ['Pharmacy', GENERATED_STORE_IMAGES.pharmacy],
                        ['Tiffin', GENERATED_STORE_IMAGES.tiffin],
                        ['Cafe', GENERATED_STORE_IMAGES.cafe],
                      ] as const
                    ).map(([label, url]) => (
                      <button
                        key={label}
                        type="button"
                        onClick={() => setStorefrontPhotoUrl(url)}
                        className="hover:text-slate-900 underline"
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Compact Starter Menu Preview */}
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-700">
                    Starter Menu ({menuItems.length} items)
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setMenuItems((prev) => [
                        ...prev,
                        {
                          id: `item-${Date.now().toString(36)}`,
                          name: '',
                          hsnCode: '21069099',
                          localAliases: [],
                          unit: '500g',
                          price: sellerCountryCode === 'IN' ? 60 : 5,
                          prepMinutes: 5,
                          stockQty: 20,
                          perishable: false,
                        },
                      ])
                    }
                    className="inline-flex items-center gap-1 font-semibold text-blue-600 hover:underline"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Add Item
                  </button>
                </div>
                <div className="space-y-1.5 max-h-36 overflow-y-auto">
                  {menuItems.map((item) => (
                    <div key={item.id} className="flex items-center gap-1.5">
                      <input
                        type="text"
                        value={item.name}
                        onChange={(e) =>
                          setMenuItems((prev) =>
                            prev.map((m) => (m.id === item.id ? { ...m, name: e.target.value } : m))
                          )
                        }
                        placeholder="Item name"
                        className="flex-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs text-slate-900"
                      />
                      <input
                        type="number"
                        min={0}
                        step="any"
                        value={item.price}
                        onChange={(e) =>
                          setMenuItems((prev) =>
                            prev.map((m) =>
                              m.id === item.id ? { ...m, price: Number(e.target.value) || 0 } : m
                            )
                          )
                        }
                        className="w-16 rounded-lg border border-slate-200 px-2 py-1.5 text-xs num-tabular text-slate-900"
                      />
                      <button
                        type="button"
                        onClick={() => setMenuItems((prev) => prev.filter((m) => m.id !== item.id))}
                        aria-label="Remove item"
                        className="p-1 text-slate-400 hover:text-rose-600"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              <button
                type="submit"
                className="w-full rounded-xl bg-slate-900 py-3 text-sm font-semibold text-white hover:bg-slate-800 transition-colors"
              >
                Save Store &amp; Open POS
              </button>
            </form>
          )}
        </div>
      </div>
    </main>
  );
}
