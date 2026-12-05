import React, { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react';
import type {
  AuthSession,
  AutopayRailId,
  CheckoutMode,
  CustomerProfile,
  KhataAccount,
  LedgerHashEntry,
  LiveOrder,
  MerchantStore,
  OrderItemLine,
  PaymentMethodLabel,
  PreDebitNotice,
  SafetyAuditEvent,
  SellerPaymentNotification,
  SellerTab,
  ThemeMode,
  UserRole,
} from '../types/tvarita';
import {
  DEMO_CUSTOMER_ID,
  DEMO_SELLER_IDS,
  DEMO_SELLER_STORE_ID,
  SEED_CUSTOMERS,
  SEED_KHATA_ACCOUNTS,
  SEED_LIVE_ORDERS,
  SEED_MERCHANTS,
  SEED_PRE_DEBIT_NOTICES,
  SEED_RAW_LEDGER_ENTRIES,
} from '../data/seedData';
import {
  AUTOPAY_RAIL_META,
  detectLanguageOffline,
  formatCurrency,
  getCityPreset,
  getLanguageByCode,
  isRtlLanguage,
  translateCustomSellerNote,
  translateItemNameToLang,
} from '../lib/localization';
import {
  buildHashChainedEntries,
  calculateSplitBillMinorUnits,
  computeLedgerEntryHash,
  computeTrustScoreAndLimit,
  detectPromptInjection,
  evaluateAutopayThreshold,
  GENESIS_HASH,
  verifyLedgerChainIntegrity,
  type ChainVerificationResult,
} from '../lib/deterministicCore';
import {
  fetchGeminiHealth,
  translateOrderItemsWithGeminiOrFallback,
  translatePreDebitWithGeminiOrFallback,
  type AiEngineMode,
} from '../lib/geminiClient';
import {
  normalizeHsnCode,
  type DisambiguatedStockRow,
} from '../lib/stockFilingAgents';

const STORAGE_KEY = 'kavo_demo_state_v3';
const LEGACY_KEYS = ['kavo_v1_state_p1', 'tvarita_v2_state_p3', 'tvarita_v2_state_p2', 'tvarita_v2_state_p1'];

interface PersistedState {
  theme: ThemeMode;
  language: string;
  currencyOverride: string | null;
  activeCityId: string;
  session: AuthSession;
  merchants: MerchantStore[];
  customers: CustomerProfile[];
  khataAccounts: KhataAccount[];
  orders: LiveOrder[];
  ledgerEntries: LedgerHashEntry[];
  preDebitNotices: PreDebitNotice[];
  safetyLogs: SafetyAuditEvent[];
  paymentNotifications: SellerPaymentNotification[];
  sellerTab: SellerTab;
}

function getDefaultSafetyLogs(): SafetyAuditEvent[] {
  const nowIso = new Date().toISOString();
  return [
    {
      id: 'SAFE-INIT-1',
      timestamp: nowIso,
      merchantId: DEMO_SELLER_STORE_ID,
      agentName: 'Fraud & Tamper Verifier',
      category: 'guardrail',
      status: 'verified',
      title: 'Web Crypto SHA-256 Ledger Chain Active',
      detail: 'Zero premature ledger debt policy enabled — Ledger balances update strictly after Seller PIN handover.',
    },
    {
      id: 'SAFE-INIT-2',
      timestamp: nowIso,
      merchantId: DEMO_SELLER_STORE_ID,
      agentName: 'Autopay & Regulatory Guard',
      category: 'guardrail',
      status: 'synced',
      title: 'Default Autopay & 3-Day Pre-Debit Engine Armed',
      detail: 'RBI / NPCI ₹15,000 off-session cap, digital Pay Now reduction, and shop cash confirmation active.',
    },
  ];
}

function getDefaultState(): PersistedState {
  return {
    theme: 'parchment',
    language: 'en',
    currencyOverride: null,
    activeCityId: 'bengaluru',
    session: {
      authenticated: false,
      activeRole: 'seller',
      sellerStoreId: null,
      customerId: null,
      loginMethod: 'demo',
    },
    merchants: SEED_MERCHANTS,
    customers: SEED_CUSTOMERS,
    khataAccounts: SEED_KHATA_ACCOUNTS,
    orders: SEED_LIVE_ORDERS,
    ledgerEntries: [],
    preDebitNotices: SEED_PRE_DEBIT_NOTICES,
    safetyLogs: getDefaultSafetyLogs(),
    paymentNotifications: [],
    sellerTab: 'orders',
  };
}

function normalizeSellerTab(tab: unknown): SellerTab {
  if (tab === 'orders' || tab === 'stock' || tab === 'khata' || tab === 'settings_guardrails') {
    return tab;
  }
  if (tab === 'khata_ledger') return 'khata';
  if (tab === 'store_settings' || tab === 'adversarial_evals' || tab === 'system_architecture') {
    return 'settings_guardrails';
  }
  return 'orders';
}

function loadState(): PersistedState {
  const defaults = getDefaultState();
  try {
    // Proactively clear stale legacy keys so cached test sessions never leak across versions
    LEGACY_KEYS.forEach((k) => {
      try {
        localStorage.removeItem(k);
      } catch {
        // ignore storage restrictions
      }
    });
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw) as Partial<PersistedState>;

    const userStores = (parsed.merchants || [])
      .filter((m) => m.isUserCreated)
      .map((m) => ({
        ...m,
        menu: m.menu.map((mi) => ({
          ...mi,
          hsnCode: mi.hsnCode || '21069099',
        })),
      }));
    const demoSellerSet = new Set<string>(DEMO_SELLER_IDS);
    const mergedMerchants =
      parsed.merchants && parsed.merchants.length > 0
        ? [
            ...userStores,
            ...SEED_MERCHANTS.map((seedM) => {
              const existing = parsed.merchants?.find((pm) => pm.id === seedM.id);
              if (!existing) return seedM;
              const seedHsnById = new Map(seedM.menu.map((si) => [si.id, si.hsnCode]));
              const hydratedMenu = existing.menu.map((mi) => ({
                ...mi,
                hsnCode: mi.hsnCode || seedHsnById.get(mi.id) || '21069099',
              }));
              const existingIds = new Set(hydratedMenu.map((i) => i.id));
              const missingSeedItems = demoSellerSet.has(seedM.id)
                ? seedM.menu.filter((si) => !existingIds.has(si.id))
                : [];
              return {
                ...existing,
                email: existing.email || seedM.email,
                storefrontPhotoUrl:
                  existing.storefrontPhotoUrl &&
                  !existing.storefrontPhotoUrl.startsWith('/src/assets/')
                    ? existing.storefrontPhotoUrl
                    : seedM.storefrontPhotoUrl,
                menu: [...missingSeedItems, ...hydratedMenu],
              };
            }),
          ]
        : defaults.merchants;

    const parsedCustomers = Array.isArray(parsed.customers) ? parsed.customers : [];
    const seedCustById = new Map(SEED_CUSTOMERS.map((sc) => [sc.id, sc]));
    const hydratedExistingCustomers = parsedCustomers.map((pc) => {
      const seedMatch = seedCustById.get(pc.id);
      if (!seedMatch) return pc;
      return {
        ...pc,
        email: pc.email || seedMatch.email,
        preferredCurrency: pc.preferredCurrency || seedMatch.preferredCurrency,
        profilePhotoUrl: pc.profilePhotoUrl || seedMatch.profilePhotoUrl,
      };
    });
    const existingCustIds = new Set(hydratedExistingCustomers.map((c) => c.id));
    const mergedCustomers =
      hydratedExistingCustomers.length > 0
        ? [
            ...hydratedExistingCustomers,
            ...SEED_CUSTOMERS.filter((sc) => !existingCustIds.has(sc.id)),
          ]
        : defaults.customers;

    const existingKhataIds = new Set((parsed.khataAccounts || []).map((k) => k.id));
    const mergedKhatas =
      parsed.khataAccounts && parsed.khataAccounts.length > 0
        ? [
            ...parsed.khataAccounts,
            ...SEED_KHATA_ACCOUNTS.filter((sk) => !existingKhataIds.has(sk.id)),
          ]
        : defaults.khataAccounts;

    const existingOrderIds = new Set((parsed.orders || []).map((o) => o.id));
    const mergedOrders =
      Array.isArray(parsed.orders) && parsed.orders.length > 0
        ? [
            ...parsed.orders,
            ...SEED_LIVE_ORDERS.filter((so) => !existingOrderIds.has(so.id)),
          ]
        : defaults.orders;

    const existingNoticeIds = new Set((parsed.preDebitNotices || []).map((n) => n.id));
    const mergedNotices =
      Array.isArray(parsed.preDebitNotices) && parsed.preDebitNotices.length > 0
        ? [
            ...parsed.preDebitNotices,
            ...SEED_PRE_DEBIT_NOTICES.filter((sn) => !existingNoticeIds.has(sn.id)),
          ]
        : defaults.preDebitNotices;

    return {
      ...defaults,
      ...parsed,
      sellerTab: normalizeSellerTab(parsed.sellerTab),
      session: { ...defaults.session, ...(parsed.session || {}) },
      merchants: mergedMerchants,
      customers: mergedCustomers,
      khataAccounts: mergedKhatas,
      orders: mergedOrders,
      ledgerEntries: Array.isArray(parsed.ledgerEntries) ? parsed.ledgerEntries : [],
      preDebitNotices: mergedNotices,
      safetyLogs:
        Array.isArray(parsed.safetyLogs) && parsed.safetyLogs.length > 0
          ? parsed.safetyLogs
          : defaults.safetyLogs,
      paymentNotifications: Array.isArray(parsed.paymentNotifications)
        ? parsed.paymentNotifications
        : [],
    };
  } catch {
    return defaults;
  }
}

export interface PlaceOrderInput {
  merchantId: string;
  customerIdOverride?: string;
  items: OrderItemLine[];
  checkoutMode: CheckoutMode;
  paymentRail: AutopayRailId;
  orderLanguage?: string;
  detectedLanguage?: string;
  voiceTranscriptNative?: string;
  voiceTranscriptEnglish?: string;
  colloquialUnitNotes?: string[];
  customerNote?: string;
  aiTranslatedSummary?: string;
  aiTranslatedNote?: string;
  aiEngineUsed?: AiEngineMode;
  placedVia?: 'voice' | 'catalog';
}

interface TvaritaContextValue {
  theme: ThemeMode;
  toggleTheme: () => void;
  language: string;
  setLanguage: (code: string) => void;
  isRtl: boolean;
  audioMuted: boolean;
  toggleAudioMuted: () => void;
  aiEngineMode: AiEngineMode;
  setAiEngineMode: (mode: AiEngineMode) => void;
  currencyOverride: string | null;
  setCurrencyOverride: (code: string | null) => void;
  activeCityId: string;
  setActiveCityId: (cityId: string) => void;
  session: AuthSession;
  merchants: MerchantStore[];
  customers: CustomerProfile[];
  khataAccounts: KhataAccount[];
  orders: LiveOrder[];
  ledgerEntries: LedgerHashEntry[];
  preDebitNotices: PreDebitNotice[];
  safetyLogs: SafetyAuditEvent[];
  paymentNotifications: SellerPaymentNotification[];
  chainVerification: ChainVerificationResult | null;
  sellerTab: SellerTab;
  setSellerTab: (tab: SellerTab) => void;
  dismissPaymentBanner: (notificationId: string) => void;
  markStorePaymentsSeen: (merchantId: string) => void;
  activeSellerStore: MerchantStore | null;
  activeCustomer: CustomerProfile | null;

  // Auth & Role actions
  demoLogin: (role: UserRole) => void;
  loginAsDemoSeller: (storeId: string) => void;
  loginAsDemoCustomer: (customerId: string) => void;
  loginExisting: (role: UserRole, contact: string, method: 'otp' | 'google') => void;
  registerSellerStore: (storeData: Omit<MerchantStore, 'id' | 'createdAt' | 'distanceLabel'>) => MerchantStore;
  registerCustomer: (customerData: Omit<CustomerProfile, 'id' | 'trustScore' | 'onTimePickups' | 'createdAt'>) => CustomerProfile;
  switchRole: (targetRole: UserRole) => void;
  signOut: () => void;
  resetDemo: () => void;

  // Store & customer management
  updateMerchantStore: (storeId: string, updater: (prev: MerchantStore) => MerchantStore) => void;
  updateCustomerProfile: (
    customerId: string,
    updates: Partial<
      Pick<
        CustomerProfile,
        'neighborhood' | 'city' | 'cityId' | 'countryCode' | 'preferredCurrency' | 'preferredLanguage' | 'defaultAutopayRail'
      >
    >
  ) => void;
  customerLocationModalOpen: boolean;
  setCustomerLocationModalOpen: (open: boolean) => void;

  // Order & Pickup PIN workflow (Seller-only confirmation & pickup verification)
  placeCustomerOrder: (input: PlaceOrderInput) => LiveOrder | null;
  acceptOrderManual: (orderId: string, prepMinutes: number) => void;
  fastForwardOrderPrep: (orderId: string) => void;
  confirmOrderPickup: (orderId: string, enteredPin: string) => { ok: boolean; error?: string };

  // SHA-256 Ledger, 3-Day Pre-Debit Reminders & Flexible Settlement
  verifyChainNow: () => Promise<ChainVerificationResult>;
  updateKhataTerms: (
    khataId: string,
    updates: Partial<Pick<KhataAccount, 'cycle' | 'creditLimit' | 'autopayRail' | 'preferredLanguage'>>
  ) => void;
  triggerPreDebitNotice: (khataId: string, customMessage?: string) => PreDebitNotice | null;
  respondToPreDebitNotice: (
    noticeId: string,
    action: 'approve' | 'pay_early' | 'dispute',
    disputedOrderId?: string
  ) => Promise<void>;
  simulateDueDateAutopay: (khataId: string) => Promise<{ ok: boolean; message: string }>;
  payKhataDigitally: (
    khataId: string,
    amount: number,
    rail: AutopayRailId
  ) => Promise<{ ok: boolean; remaining: number }>;
  requestCashSettlementAtShop: (khataId: string, amount: number) => void;
  confirmCashReceivedAtShop: (khataId: string) => Promise<void>;
  fileStockFromInvoice: (
    storeId: string,
    params: {
      invoiceNumber: string;
      supplierName: string;
      sourceLabel: string;
      rows: DisambiguatedStockRow[];
    }
  ) => Promise<{
    updatedCount: number;
    createdCount: number;
    reenabledCount: number;
    hashShort: string;
  }>;
  recordSafetyEvent: (event: Omit<SafetyAuditEvent, 'id' | 'timestamp'>) => void;
}

const TvaritaContext = createContext<TvaritaContextValue | null>(null);

function generateFourDigitPin(): string {
  return String(Math.floor(1000 + Math.random() * 9000));
}

function addDaysIsoDate(days: number): string {
  const dt = new Date();
  dt.setDate(dt.getDate() + days);
  return dt.toISOString().slice(0, 10);
}

function resolveDigitalMethodLabel(rail: AutopayRailId): PaymentMethodLabel {
  if (rail === 'net_banking_enach') return 'Net Banking';
  if (rail === 'digital_card') return 'Card';
  return 'UPI';
}

export function TvaritaProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<PersistedState>(() => loadState());
  const [chainVerification, setChainVerification] = useState<ChainVerificationResult | null>(null);
  const [customerLocationModalOpen, setCustomerLocationModalOpen] = useState(false);
  const [audioMuted, setAudioMuted] = useState(false);
  const [aiEngineMode, setAiEngineMode] = useState<AiEngineMode>('deterministic_fallback');
  const stateRef = useRef(state);
  stateRef.current = state;

  useEffect(() => {
    let active = true;
    void fetchGeminiHealth().then((health) => {
      if (active) {
        setAiEngineMode(health.engine);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  const recordSafetyEvent = (event: Omit<SafetyAuditEvent, 'id' | 'timestamp'>) => {
    const entry: SafetyAuditEvent = {
      ...event,
      id: `SAFE-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5).toUpperCase()}`,
      timestamp: new Date().toISOString(),
    };
    setState((prev) => ({
      ...prev,
      safetyLogs: [entry, ...prev.safetyLogs].slice(0, 50),
    }));
  };

  const toggleAudioMuted = () => {
    setAudioMuted((prev) => {
      const next = !prev;
      if (next && typeof window !== 'undefined' && 'speechSynthesis' in window) {
        try {
          window.speechSynthesis.cancel();
        } catch {
          // ignore
        }
      }
      return next;
    });
  };

  // Initialize seeded SHA-256 hash chain using real Web Crypto if empty
  useEffect(() => {
    let cancelled = false;
    async function initHashChain() {
      if (stateRef.current.ledgerEntries.length === 0) {
        const chained = await buildHashChainedEntries(SEED_RAW_LEDGER_ENTRIES);
        if (cancelled) return;
        const verified = await verifyLedgerChainIntegrity(chained);
        if (cancelled) return;
        setState((prev) =>
          prev.ledgerEntries.length === 0 ? { ...prev, ledgerEntries: chained } : prev
        );
        setChainVerification(verified);
      } else {
        const verified = await verifyLedgerChainIntegrity(stateRef.current.ledgerEntries);
        if (!cancelled) setChainVerification(verified);
      }
    }
    void initHashChain();
    return () => {
      cancelled = true;
    };
  }, []);

  // Enforce clean commercial light mode on <html>
  useEffect(() => {
    document.documentElement.classList.remove('dark');
  }, []);

  useEffect(() => {
    const html = document.documentElement;
    const rtl = isRtlLanguage(state.language);
    html.dir = rtl ? 'rtl' : 'ltr';
    html.lang = state.language;
  }, [state.language]);

  // Persist to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore quota errors gracefully
    }
  }, [state]);

  // Live 1-second pickup countdown ticker for confirmed (accepted) orders
  useEffect(() => {
    const timer = window.setInterval(() => {
      setState((prev) => {
        const hasTicking = prev.orders.some(
          (o) => o.status === 'accepted' && o.prepSecondsRemaining > 0
        );
        if (!hasTicking) return prev;
        return {
          ...prev,
          orders: prev.orders.map((order) => {
            if (order.status !== 'accepted') return order;
            const nextSec = Math.max(0, order.prepSecondsRemaining - 1);
            if (nextSec === 0) {
              return {
                ...order,
                prepSecondsRemaining: 0,
                status: 'ready_for_pickup',
                readyAt: new Date().toISOString(),
              };
            }
            return { ...order, prepSecondsRemaining: nextSec };
          }),
        };
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  const activeSellerStore = useMemo(() => {
    const id = state.session.sellerStoreId || DEMO_SELLER_STORE_ID;
    return state.merchants.find((m) => m.id === id) || state.merchants[0] || null;
  }, [state.merchants, state.session.sellerStoreId]);

  const activeCustomer = useMemo(() => {
    const id = state.session.customerId || DEMO_CUSTOMER_ID;
    return state.customers.find((c) => c.id === id) || state.customers[0] || null;
  }, [state.customers, state.session.customerId]);

  const appendRealSha256LedgerRow = async (
    raw: Omit<LedgerHashEntry, 'index' | 'previousHash' | 'currentHash'>
  ): Promise<LedgerHashEntry> => {
    const currentList = stateRef.current.ledgerEntries;
    const prevHash =
      currentList.length > 0 ? currentList[currentList.length - 1].currentHash : GENESIS_HASH;
    const index = currentList.length + 1;
    const currentHash = await computeLedgerEntryHash({
      previousHash: prevHash,
      timestamp: raw.timestamp,
      ledgerId: raw.ledgerId,
      orderId: raw.orderId,
      amount: raw.amount,
      currencyCode: raw.currencyCode,
    });
    const entry: LedgerHashEntry = {
      ...raw,
      index,
      previousHash: prevHash,
      currentHash,
    };

    const nextEntries = [...currentList, entry];
    setState((prev) => ({
      ...prev,
      ledgerEntries: [...prev.ledgerEntries, entry],
    }));

    const check = await verifyLedgerChainIntegrity(nextEntries);
    setChainVerification(check);
    return entry;
  };

  const toggleTheme = () => {
    setState((prev) => ({ ...prev, theme: 'parchment' }));
  };

  const setLanguage = (code: string) => {
    setState((prev) => ({ ...prev, language: code }));
  };

  const setCurrencyOverride = (code: string | null) => {
    setState((prev) => ({ ...prev, currencyOverride: code }));
  };

  const setActiveCityId = (cityId: string) => {
    setState((prev) => ({ ...prev, activeCityId: cityId }));
  };

  const setSellerTab = (tab: SellerTab) => {
    setState((prev) => ({ ...prev, sellerTab: tab }));
  };

  const dismissPaymentBanner = (notificationId: string) => {
    setState((prev) => ({
      ...prev,
      paymentNotifications: prev.paymentNotifications.map((n) =>
        n.id === notificationId ? { ...n, dismissedBanner: true } : n
      ),
    }));
  };

  const markStorePaymentsSeen = (merchantId: string) => {
    setState((prev) => {
      const hasUnseen = prev.paymentNotifications.some(
        (n) => n.merchantId === merchantId && !n.seenInKhata
      );
      if (!hasUnseen) return prev;
      return {
        ...prev,
        paymentNotifications: prev.paymentNotifications.map((n) =>
          n.merchantId === merchantId ? { ...n, seenInKhata: true } : n
        ),
      };
    });
  };

  const demoLogin = (role: UserRole) => {
    setState((prev) => {
      const savedUserStore = prev.merchants.find((m) => m.isUserCreated);
      const sellerStoreId = prev.session.sellerStoreId || savedUserStore?.id || DEMO_SELLER_STORE_ID;
      const customerId = prev.session.customerId || DEMO_CUSTOMER_ID;
      const targetStore = prev.merchants.find((m) => m.id === sellerStoreId);
      return {
        ...prev,
        activeCityId: targetStore?.cityId || prev.activeCityId,
        sellerTab: 'orders',
        session: {
          authenticated: true,
          activeRole: role,
          sellerStoreId,
          customerId,
          loginMethod: 'demo',
        },
      };
    });
  };

  const loginAsDemoSeller = (storeId: string) => {
    setState((prev) => {
      const targetStore =
        prev.merchants.find((m) => m.id === storeId) ||
        prev.merchants.find((m) => m.id === DEMO_SELLER_STORE_ID) ||
        prev.merchants[0];
      if (!targetStore) return prev;
      return {
        ...prev,
        activeCityId: targetStore.cityId,
        sellerTab: 'orders',
        session: {
          authenticated: true,
          activeRole: 'seller',
          sellerStoreId: targetStore.id,
          customerId: prev.session.customerId || DEMO_CUSTOMER_ID,
          loginMethod: 'demo',
        },
      };
    });
  };

  const loginAsDemoCustomer = (customerId: string) => {
    setState((prev) => {
      const targetCustomer =
        prev.customers.find((c) => c.id === customerId) ||
        prev.customers.find((c) => c.id === DEMO_CUSTOMER_ID) ||
        prev.customers[0];
      if (!targetCustomer) return prev;
      return {
        ...prev,
        activeCityId: targetCustomer.cityId,
        currencyOverride: targetCustomer.preferredCurrency || null,
        language: targetCustomer.preferredLanguage || prev.language,
        session: {
          authenticated: true,
          activeRole: 'customer',
          sellerStoreId: prev.session.sellerStoreId || DEMO_SELLER_STORE_ID,
          customerId: targetCustomer.id,
          loginMethod: 'demo',
        },
      };
    });
  };

  const loginExisting = (role: UserRole, contact: string, method: 'otp' | 'google') => {
    setState((prev) => {
      const normalized = contact.trim().toLowerCase();
      if (role === 'seller') {
        const matchedStore =
          prev.merchants.find(
            (m) =>
              (m.email && m.email.toLowerCase() === normalized) ||
              m.contact.toLowerCase().includes(normalized) ||
              m.storeName.toLowerCase().includes(normalized) ||
              m.ownerName.toLowerCase().includes(normalized)
          ) ||
          prev.merchants.find((m) => m.isUserCreated) ||
          prev.merchants.find((m) => m.id === DEMO_SELLER_STORE_ID) ||
          prev.merchants[0];
        return {
          ...prev,
          activeCityId: matchedStore.cityId,
          sellerTab: 'orders',
          session: {
            authenticated: true,
            activeRole: 'seller',
            sellerStoreId: matchedStore.id,
            customerId: prev.session.customerId || DEMO_CUSTOMER_ID,
            loginMethod: method,
          },
        };
      }
      const matchedCustomer =
        prev.customers.find(
          (c) =>
            (c.email && c.email.toLowerCase() === normalized) ||
            c.contact.toLowerCase().includes(normalized) ||
            c.fullName.toLowerCase().includes(normalized)
        ) || prev.customers[0];
      return {
        ...prev,
        activeCityId: matchedCustomer.cityId,
        currencyOverride: matchedCustomer.preferredCurrency || null,
        language: matchedCustomer.preferredLanguage || prev.language,
        session: {
          authenticated: true,
          activeRole: 'customer',
          sellerStoreId: prev.session.sellerStoreId || DEMO_SELLER_STORE_ID,
          customerId: matchedCustomer.id,
          loginMethod: method,
        },
      };
    });
  };

  const registerSellerStore = (
    storeData: Omit<MerchantStore, 'id' | 'createdAt' | 'distanceLabel'>
  ): MerchantStore => {
    const newStore: MerchantStore = {
      ...storeData,
      id: `store-user-${Date.now().toString(36)}`,
      distanceLabel: '120m away',
      isUserCreated: true,
      createdAt: new Date().toISOString(),
    };

    setState((prev) => ({
      ...prev,
      activeCityId: newStore.cityId,
      language: newStore.defaultLanguage || prev.language,
      merchants: [newStore, ...prev.merchants],
      sellerTab: 'orders',
      session: {
        authenticated: true,
        activeRole: 'seller',
        sellerStoreId: newStore.id,
        customerId: prev.session.customerId || DEMO_CUSTOMER_ID,
        loginMethod: 'register',
      },
    }));
    return newStore;
  };

  const registerCustomer = (
    customerData: Omit<CustomerProfile, 'id' | 'trustScore' | 'onTimePickups' | 'createdAt'>
  ): CustomerProfile => {
    const newCustomer: CustomerProfile = {
      ...customerData,
      id: `cust-user-${Date.now().toString(36)}`,
      trustScore: 78,
      onTimePickups: 0,
      settledCycles: 0,
      zeroDisputeStreak: 1,
      missedOrDisputedCount: 0,
      createdAt: new Date().toISOString(),
    };

    setState((prev) => ({
      ...prev,
      activeCityId: newCustomer.cityId,
      currencyOverride: newCustomer.preferredCurrency || null,
      language: newCustomer.preferredLanguage || prev.language,
      customers: [newCustomer, ...prev.customers],
      session: {
        authenticated: true,
        activeRole: 'customer',
        sellerStoreId: prev.session.sellerStoreId || DEMO_SELLER_STORE_ID,
        customerId: newCustomer.id,
        loginMethod: 'register',
      },
    }));
    return newCustomer;
  };

  const switchRole = (targetRole: UserRole) => {
    setState((prev) => {
      const sellerStoreId =
        prev.session.sellerStoreId ||
        prev.merchants.find((m) => m.isUserCreated)?.id ||
        DEMO_SELLER_STORE_ID;
      const customerId = prev.session.customerId || DEMO_CUSTOMER_ID;
      const store = prev.merchants.find((m) => m.id === sellerStoreId);
      return {
        ...prev,
        activeCityId: targetRole === 'customer' && store ? store.cityId : prev.activeCityId,
        session: {
          ...prev.session,
          authenticated: true,
          activeRole: targetRole,
          sellerStoreId,
          customerId,
        },
      };
    });
  };

  const signOut = () => {
    setState((prev) => ({
      ...prev,
      session: {
        ...prev.session,
        authenticated: false,
      },
    }));
  };

  const resetDemo = () => {
    localStorage.removeItem(STORAGE_KEY);
    LEGACY_KEYS.forEach((k) => localStorage.removeItem(k));
    const fresh = getDefaultState();
    setState(fresh);
    void buildHashChainedEntries(SEED_RAW_LEDGER_ENTRIES).then(async (chained) => {
      setState((prev) => ({ ...prev, ledgerEntries: chained }));
      const check = await verifyLedgerChainIntegrity(chained);
      setChainVerification(check);
    });
  };

  const updateMerchantStore = (
    storeId: string,
    updater: (prev: MerchantStore) => MerchantStore
  ) => {
    setState((prev) => ({
      ...prev,
      merchants: prev.merchants.map((m) => (m.id === storeId ? updater(m) : m)),
    }));
  };

  const updateCustomerProfile = (
    customerId: string,
    updates: Partial<
      Pick<
        CustomerProfile,
        'neighborhood' | 'city' | 'cityId' | 'countryCode' | 'preferredCurrency' | 'preferredLanguage' | 'defaultAutopayRail'
      >
    >
  ) => {
    setState((prev) => ({
      ...prev,
      activeCityId: updates.cityId || prev.activeCityId,
      currencyOverride:
        updates.preferredCurrency !== undefined ? updates.preferredCurrency || null : prev.currencyOverride,
      language: updates.preferredLanguage || prev.language,
      customers: prev.customers.map((c) => (c.id === customerId ? { ...c, ...updates } : c)),
    }));
  };

  // ============================================================================
  // CUSTOMER ORDER PLACEMENT (ZERO PREMATURE LEDGER DEBT)
  // ============================================================================
  const placeCustomerOrder = (input: PlaceOrderInput): LiveOrder | null => {
    const prevSnapshot = stateRef.current;
    const merchant = prevSnapshot.merchants.find((m) => m.id === input.merchantId);
    const targetCustomerId = input.customerIdOverride || prevSnapshot.session.customerId || DEMO_CUSTOMER_ID;
    const customer =
      prevSnapshot.customers.find((c) => c.id === targetCustomerId) || prevSnapshot.customers[0];

    if (!merchant || !customer || input.items.length === 0) return null;

    const bill = calculateSplitBillMinorUnits(
      input.items,
      merchant.countryCode,
      merchant.currencyCode,
      input.checkoutMode === 'buy_once' ? 999999999 : 0
    );

    const allInStock = input.items.every((line) => {
      const menuItem = merchant.menu.find((mi) => mi.id === line.itemId);
      return menuItem ? menuItem.stockQty >= line.quantity : true;
    });

    // Only Inventory-Tracked Autopilot with stock confirms automatically; Made-to-Order waits for Seller Confirmation
    const autoAccept = merchant.fulfillmentMode === 'inventory_autopilot' && allInStock;
    const maxItemPrep = Math.max(
      merchant.defaultPrepMinutes,
      ...input.items.map((line) => {
        const found = merchant.menu.find((mi) => mi.id === line.itemId);
        return found ? found.prepMinutes : merchant.defaultPrepMinutes;
      })
    );

    const nowIso = new Date().toISOString();
    const orderId = `ORD-${Math.floor(4821 + Math.random() * 5000)}`;
    // 4-Digit Pickup PIN is generated ONLY upon confirmation (auto-confirm now, or when Seller clicks Confirm Order)
    const pickupPin = autoAccept ? generateFourDigitPin() : '';

    // Look up existing KHT-XXX ID for reference only — NEVER charge balance until physical pickup!
    const existingKhata =
      input.checkoutMode !== 'buy_once'
        ? prevSnapshot.khataAccounts.find(
            (k) => k.merchantId === merchant.id && k.customerId === customer.id
          )
        : undefined;

    const sellerLangCode = merchant.defaultLanguage || 'en';
    const resolvedOrderLang =
      input.orderLanguage && input.orderLanguage !== 'auto'
        ? input.orderLanguage
        : customer.preferredLanguage || prevSnapshot.language || 'en';
    const resolvedDetectedLanguage =
      (input.detectedLanguage || '').trim() ||
      (input.voiceTranscriptNative
        ? detectLanguageOffline(input.voiceTranscriptNative, resolvedOrderLang)
        : getLanguageByCode(resolvedOrderLang).englishName);

    // Synchronously enrich every order line with Seller native script + English (zero blank flash)
    const enrichedItems: OrderItemLine[] = input.items.map((line) => {
      const englishName = (line.englishName || line.name).trim();
      const nativeName =
        (line.nativeName || '').trim() || translateItemNameToLang(englishName, sellerLangCode);
      return {
        ...line,
        englishName,
        nativeName,
      };
    });

    const createdOrder: LiveOrder = {
      id: orderId,
      merchantId: merchant.id,
      merchantName: merchant.storeName,
      customerId: customer.id,
      customerName: customer.fullName,
      items: enrichedItems,
      subtotal: bill.subtotal,
      taxAmount: bill.taxAmount,
      taxLabel: bill.taxLabel,
      total: bill.grandTotal,
      currencyCode: merchant.currencyCode,
      checkoutMode: input.checkoutMode,
      khataId: existingKhata?.id,
      paymentRail: input.paymentRail,
      status: autoAccept ? 'accepted' : 'received',
      fulfillmentMode: merchant.fulfillmentMode,
      prepMinutes: maxItemPrep,
      prepSecondsRemaining: maxItemPrep * 60,
      pickupPin,
      autoAccepted: autoAccept,
      stockDeducted: false,
      createdAt: nowIso,
      acceptedAt: autoAccept ? nowIso : undefined,
      orderLanguage: resolvedOrderLang,
      detectedLanguage: resolvedDetectedLanguage,
      sellerLanguageCode: sellerLangCode,
      voiceTranscriptNative: input.voiceTranscriptNative,
      voiceTranscriptEnglish: input.voiceTranscriptEnglish,
      colloquialUnitNotes: input.colloquialUnitNotes,
      customerNote: input.customerNote?.trim() || undefined,
      aiTranslatedSummary: input.aiTranslatedSummary,
      aiTranslatedNote: input.aiTranslatedNote,
      aiEngineUsed: input.aiEngineUsed || aiEngineMode,
      placedVia: input.placedVia || 'catalog',
    };

    setState((prev) => {
      const auditEvent: SafetyAuditEvent = {
        id: `SAFE-${Date.now().toString(36)}-ORD`,
        timestamp: nowIso,
        merchantId: merchant.id,
        agentName:
          input.placedVia === 'voice'
            ? 'Voice & Colloquial Unit Agent'
            : 'Minor-Unit Accounting Core',
        category: input.placedVia === 'voice' ? 'voice_order' : 'inventory_sync',
        status: 'synced',
        title:
          input.placedVia === 'voice'
            ? `Customer Voice Order ${orderId} Received`
            : `Customer Order ${orderId} Received`,
        detail: `${customer.fullName} · ${enrichedItems.length} item(s) · ${bill.grandTotal} ${merchant.currencyCode} · ${
          autoAccept
            ? `Inventory Autopilot confirmed (PIN #${pickupPin}, ${maxItemPrep}m timer). Zero premature ledger charge or stock deduction until pickup.`
            : 'Waiting for Seller confirmation in Orders tab. Zero premature ledger charge or stock deduction.'
        }`,
        orderId,
      };

      return {
        ...prev,
        orders: [createdOrder, ...prev.orders],
        safetyLogs: [auditEvent, ...prev.safetyLogs].slice(0, 40),
      };
    });

    // Dedicated cross-lingual Seller translation step (gemini-2.5-flash -> 65-item offline fallback)
    // Runs on EVERY order (both voice and manual tap) so Seller cards always show native script + English.
    void translateOrderItemsWithGeminiOrFallback({
      items: enrichedItems,
      customerNote: input.customerNote?.trim() || undefined,
      sourceLanguage: resolvedDetectedLanguage,
      targetLang: sellerLangCode,
    })
      .then((res) => {
        setState((prev) => ({
          ...prev,
          orders: prev.orders.map((ord) => {
            if (ord.id !== orderId) return ord;
            const mergedItems = ord.items.map((it) => {
              const matched = res.items.find((ri) => ri.itemId === it.itemId);
              if (!matched) return it;
              return {
                ...it,
                nativeName: matched.nativeName || it.nativeName,
                englishName: matched.englishName || it.englishName || it.name,
              };
            });
            return {
              ...ord,
              items: mergedItems,
              sellerLanguageCode: sellerLangCode,
              aiTranslatedNote: res.translatedNote || ord.aiTranslatedNote,
              aiTranslatedSummary: res.summary || ord.aiTranslatedSummary,
              aiEngineUsed: res.engine === 'gemini_live' ? 'gemini_live' : ord.aiEngineUsed,
            };
          }),
        }));
      })
      .catch(() => {
        // Synchronous offline dictionary nativeName + englishName already populated
      });

    return createdOrder;
  };

  // ============================================================================
  // SELLER-ONLY ORDER CONFIRMATION (GENERATES 4-DIGIT PIN + STARTS PICKUP TIMER)
  // ============================================================================
  const acceptOrderManual = (orderId: string, prepMinutes: number) => {
    const nowIso = new Date().toISOString();
    const generatedPin = generateFourDigitPin();

    setState((prev) => {
      const target = prev.orders.find((o) => o.id === orderId);
      if (!target || target.status !== 'received') return prev;

      const auditEvent: SafetyAuditEvent = {
        id: `SAFE-${Date.now().toString(36)}-CONF`,
        timestamp: nowIso,
        merchantId: target.merchantId,
        agentName: 'Inventory & Fulfillment Agent',
        category: 'inventory_sync',
        status: 'verified',
        title: `Seller Confirmed ${orderId} (${prepMinutes}m Timer)`,
        detail: `Generated 4-digit Pickup PIN #${generatedPin} and started ${prepMinutes}-minute pickup countdown. Stock & ledger remain untouched until physical PIN handover.`,
        orderId,
      };

      return {
        ...prev,
        orders: prev.orders.map((order) =>
          order.id === orderId
            ? {
                ...order,
                status: 'accepted',
                prepMinutes,
                prepSecondsRemaining: prepMinutes * 60,
                pickupPin: generatedPin,
                stockDeducted: false,
                acceptedAt: nowIso,
              }
            : order
        ),
        safetyLogs: [auditEvent, ...prev.safetyLogs].slice(0, 40),
      };
    });
  };

  // Demo fast-forward ONLY works on already confirmed ('accepted') orders
  const fastForwardOrderPrep = (orderId: string) => {
    setState((prev) => ({
      ...prev,
      orders: prev.orders.map((order) => {
        if (order.id !== orderId || order.status !== 'accepted') return order;
        return {
          ...order,
          prepSecondsRemaining: Math.min(order.prepSecondsRemaining, 5),
        };
      }),
    }));
  };

  // ============================================================================
  // SELLER-ONLY PHYSICAL PICKUP VERIFICATION -> SIMULTANEOUS DUAL-LEDGER SYNC
  // ============================================================================
  const confirmOrderPickup = (
    orderId: string,
    enteredPin: string
  ): { ok: boolean; error?: string } => {
    const snap = stateRef.current;
    const targetOrder = snap.orders.find((o) => o.id === orderId);
    if (!targetOrder) {
      return { ok: false, error: 'Order not found.' };
    }
    if (targetOrder.status === 'received' || !targetOrder.pickupPin) {
      return { ok: false, error: 'Confirm the order first before verifying pickup.' };
    }
    if (targetOrder.status === 'picked_up') {
      return { ok: false, error: 'Order is already picked up.' };
    }
    if (enteredPin.trim() !== targetOrder.pickupPin) {
      return { ok: false, error: 'Invalid Pickup PIN. Ask customer for their 4-digit code.' };
    }

    const nowIso = new Date().toISOString();
    const isRecurringKhata =
      targetOrder.checkoutMode === 'ledger_weekly' ||
      targetOrder.checkoutMode === 'ledger_biweekly';

    // Determine Khata ID synchronously so both state and SHA-256 ledger use the exact same ID
    let resolvedKhataId: string | undefined = targetOrder.khataId;
    if (isRecurringKhata) {
      const existing = snap.khataAccounts.find(
        (k) => k.merchantId === targetOrder.merchantId && k.customerId === targetOrder.customerId
      );
      if (existing) {
        resolvedKhataId = existing.id;
      } else {
        const nextNum = 120 + snap.khataAccounts.length * 7;
        resolvedKhataId = `LDG-${String(nextNum).padStart(3, '0')}`;
      }
    }

    setState((prev) => {
      const ord = prev.orders.find((o) => o.id === orderId);
      if (!ord || ord.status === 'picked_up') return prev;

      const customer = prev.customers.find((c) => c.id === ord.customerId);
      const merchant = prev.merchants.find((m) => m.id === ord.merchantId);

      // Automatic Stock Deduction strictly once upon completed physical pickup via 4-digit PIN
      const nextMerchants = !ord.stockDeducted
        ? prev.merchants.map((m) => {
            if (m.id !== ord.merchantId) return m;
            return {
              ...m,
              menu: m.menu.map((mi) => {
                const soldQty = ord.items
                  .filter((l) => l.itemId === mi.id)
                  .reduce((sum, l) => sum + l.quantity, 0);
                if (soldQty <= 0) return mi;
                return {
                  ...mi,
                  stockQty: Math.max(0, Number((mi.stockQty - soldQty).toFixed(2))),
                };
              }),
            };
          })
        : prev.merchants;

      // Boost Customer Trust Score +2 on verified physical pickup
      let updatedTrust = customer ? Math.min(100, customer.trustScore + 2) : 82;
      let updatedLimit = 5000;
      const nextCustomers = prev.customers.map((c) => {
        if (c.id !== ord.customerId) return c;
        const nextPickups = c.onTimePickups + 1;
        const res = computeTrustScoreAndLimit(
          {
            onTimePickups: nextPickups,
            settledCycles: c.settledCycles || 1,
            zeroDisputeStreak: c.zeroDisputeStreak || 1,
            missedOrDisputedCount: c.missedOrDisputedCount || 0,
          },
          ord.currencyCode
        );
        updatedTrust = Math.min(100, Math.max(c.trustScore + 2, res.score));
        updatedLimit = res.approvedCreditLimit;
        return {
          ...c,
          trustScore: updatedTrust,
          onTimePickups: nextPickups,
        };
      });

      // SIMULTANEOUS DUAL-LEDGER SYNC: update or enroll recurring KHT-XXX ONLY for Weekly/Biweekly Khata
      let nextKhataAccounts = [...prev.khataAccounts];
      let nextNotices = [...prev.preDebitNotices];

      if (isRecurringKhata && resolvedKhataId) {
        const cycle = ord.checkoutMode === 'ledger_weekly' ? 'weekly' : 'biweekly';
        const existingIdx = nextKhataAccounts.findIndex(
          (k) => k.id === resolvedKhataId || (k.merchantId === ord.merchantId && k.customerId === ord.customerId)
        );
        if (existingIdx >= 0) {
          const existing = nextKhataAccounts[existingIdx];
          const newBalance = Number((existing.balance + ord.total).toFixed(2));
          nextKhataAccounts[existingIdx] = {
            ...existing,
            cycle,
            autopayRail: ord.paymentRail,
            balance: newBalance,
            entriesCount: existing.entriesCount + 1,
            trustScore: updatedTrust,
            creditLimit: Math.max(existing.creditLimit, updatedLimit),
            onTimePickups: (existing.onTimePickups || 0) + 1,
            lastUpdatedAt: nowIso,
          };
          // Keep any active 3-day notice synchronized with new balance
          nextNotices = nextNotices.map((n) =>
            n.khataId === existing.id && n.status === 'scheduled'
              ? {
                  ...n,
                  standingBalance: newBalance,
                  pendingOrderCount: n.pendingOrderCount + 1,
                }
              : n
          );
        } else {
          const newKhata: KhataAccount = {
            id: resolvedKhataId,
            merchantId: ord.merchantId,
            merchantName: ord.merchantName,
            customerId: ord.customerId,
            customerName: ord.customerName,
            customerNeighborhood: customer?.neighborhood || merchant?.neighborhood,
            preferredLanguage: ord.orderLanguage || customer?.preferredLanguage || 'en',
            cycle,
            autopayRail: ord.paymentRail,
            currencyCode: ord.currencyCode,
            balance: ord.total,
            creditLimit: updatedLimit,
            trustScore: updatedTrust,
            onTimePickups: (customer?.onTimePickups || 0) + 1,
            settledCycles: customer?.settledCycles || 0,
            zeroDisputeStreak: customer?.zeroDisputeStreak || 1,
            missedOrDisputedCount: customer?.missedOrDisputedCount || 0,
            nextDebitDate: addDaysIsoDate(cycle === 'weekly' ? 7 : 14),
            mandateActive: true,
            lastUpdatedAt: nowIso,
            entriesCount: 1,
          };
          nextKhataAccounts = [newKhata, ...nextKhataAccounts];
        }
      } else {
        // For Buy Once orders, still reflect buyer's Trust Score boost on any existing Khata accounts without changing balances
        nextKhataAccounts = nextKhataAccounts.map((k) =>
          k.customerId === ord.customerId
            ? { ...k, trustScore: updatedTrust, onTimePickups: (k.onTimePickups || 0) + 1 }
            : k
        );
      }

      const nextOrders = prev.orders.map((o) =>
        o.id === orderId
          ? {
              ...o,
              khataId: isRecurringKhata ? resolvedKhataId : undefined,
              status: 'picked_up' as const,
              stockDeducted: true,
              prepSecondsRemaining: 0,
              pickedUpAt: nowIso,
            }
          : o
      );

      const pinEvent: SafetyAuditEvent = {
        id: `SAFE-${Date.now().toString(36)}-PIN`,
        timestamp: nowIso,
        merchantId: ord.merchantId,
        agentName: 'Fraud & Tamper Verifier',
        category: 'pickup_pin',
        status: 'verified',
        title: `Pickup PIN #${ord.pickupPin} Verified — Dual-Ledger Synced`,
        detail: `${ord.customerName} (${ord.id}) handed over · ${
          isRecurringKhata && resolvedKhataId
            ? `${ord.total} ${ord.currencyCode} posted simultaneously to Customer & Seller ${resolvedKhataId}`
            : `Buy Once receipt (${ord.total} ${ord.currencyCode}) finalized & excluded from recurring Khata`
        } · Trust Score ${updatedTrust}/100.`,
        orderId: ord.id,
        khataId: isRecurringKhata ? resolvedKhataId : undefined,
      };

      const buyOncePaymentNotif: SellerPaymentNotification | null = !isRecurringKhata
        ? {
            id: `PAY-${Date.now().toString(36).toUpperCase()}-BO`,
            merchantId: ord.merchantId,
            customerId: ord.customerId,
            customerName: ord.customerName,
            ledgerId: ord.id,
            orderId: ord.id,
            amountPaid: ord.total,
            remainingBalance: 0,
            currencyCode: ord.currencyCode,
            method: resolveDigitalMethodLabel(ord.paymentRail),
            timestamp: nowIso,
            dismissedBanner: false,
            seenInKhata: false,
          }
        : null;

      return {
        ...prev,
        merchants: nextMerchants,
        customers: nextCustomers,
        khataAccounts: nextKhataAccounts,
        preDebitNotices: nextNotices,
        orders: nextOrders,
        paymentNotifications: buyOncePaymentNotif
          ? [buyOncePaymentNotif, ...prev.paymentNotifications].slice(0, 50)
          : prev.paymentNotifications,
        safetyLogs: [pinEvent, ...prev.safetyLogs].slice(0, 40),
      };
    });

    // Seal real Web Crypto SHA-256 record asynchronously right at pickup!
    const itemsSummary = targetOrder.items
      .map((l) => `${l.quantity}× ${l.name} (${l.unit})`)
      .join(', ');

    if (isRecurringKhata && resolvedKhataId) {
      void appendRealSha256LedgerRow({
        id: `LED-${Date.now().toString(36).toUpperCase()}`,
        timestamp: nowIso,
        ledgerId: resolvedKhataId,
        merchantId: targetOrder.merchantId,
        customerId: targetOrder.customerId,
        customerName: targetOrder.customerName,
        orderId: targetOrder.id,
        itemsSummary,
        items: targetOrder.items,
        subtotal: targetOrder.subtotal,
        taxAmount: targetOrder.taxAmount,
        grandTotal: targetOrder.total,
        paidNow: 0,
        creditAdded: targetOrder.total,
        amount: targetOrder.total,
        currencyCode: targetOrder.currencyCode,
        entryType: 'credit_order',
        source: 'customer_portal',
        settled: false,
        pickupPin: targetOrder.pickupPin,
        pickupPinVerified: true,
        transcriptNative: targetOrder.voiceTranscriptNative,
        transcriptEnglish: targetOrder.voiceTranscriptEnglish,
      }).then((sealedEntry) => {
        setState((prev) => ({
          ...prev,
          orders: prev.orders.map((o) =>
            o.id === orderId ? { ...o, receiptHash: sealedEntry.currentHash } : o
          ),
        }));
      });
    } else {
      void computeLedgerEntryHash({
        previousHash: GENESIS_HASH,
        timestamp: nowIso,
        ledgerId: 'BUY-ONCE',
        orderId: targetOrder.id,
        amount: targetOrder.total,
        currencyCode: targetOrder.currencyCode,
      }).then((receiptHash) => {
        setState((prev) => ({
          ...prev,
          orders: prev.orders.map((o) => (o.id === orderId ? { ...o, receiptHash } : o)),
        }));
      });
    }

    return { ok: true };
  };

  const verifyChainNow = async (): Promise<ChainVerificationResult> => {
    const res = await verifyLedgerChainIntegrity(stateRef.current.ledgerEntries);
    setChainVerification(res);
    return res;
  };

  const updateKhataTerms = (
    khataId: string,
    updates: Partial<Pick<KhataAccount, 'cycle' | 'creditLimit' | 'autopayRail' | 'preferredLanguage'>>
  ) => {
    setState((prev) => ({
      ...prev,
      khataAccounts: prev.khataAccounts.map((k) => {
        if (k.id !== khataId) return k;
        const nextCycle = updates.cycle || k.cycle;
        return {
          ...k,
          ...updates,
          nextDebitDate:
            updates.cycle && updates.cycle !== k.cycle
              ? addDaysIsoDate(nextCycle === 'weekly' ? 7 : 14)
              : k.nextDebitDate,
          lastUpdatedAt: new Date().toISOString(),
        };
      }),
    }));
  };

  // ============================================================================
  // 3-DAY PRE-DEBIT REMINDER WITH OPTIONAL TRANSLATED CUSTOM SELLER MESSAGE
  // ============================================================================
  const triggerPreDebitNotice = (
    khataId: string,
    customMessage?: string
  ): PreDebitNotice | null => {
    const snap = stateRef.current;
    const khata = snap.khataAccounts.find((k) => k.id === khataId);
    if (!khata) return null;

    const customerLang = khata.preferredLanguage || snap.language || 'en';
    const pendingEntries = snap.ledgerEntries.filter(
      (le) => le.ledgerId === khata.id && !le.settled && le.creditAdded > 0
    );
    const pendingOrderCount = Math.max(1, pendingEntries.length);
    const regCheck = evaluateAutopayThreshold(
      khata.balance,
      khata.currencyCode,
      khata.autopayRail
    );

    const rawNote = customMessage?.trim() || '';
    const noteGuard = detectPromptInjection(rawNote);
    const safeCustomMessage = noteGuard.blocked ? '' : rawNote;

    const translatedCustom = safeCustomMessage
      ? translateCustomSellerNote(safeCustomMessage, customerLang)
      : null;

    const noticeId = `PDN-${khata.id.replace(/^(?:LDG|KHT)-/, '')}-${Date.now().toString(36).slice(-3)}`;
    const debitDate = addDaysIsoDate(3);

    const notice: PreDebitNotice = {
      id: noticeId,
      khataId: khata.id,
      merchantId: khata.merchantId,
      merchantName: khata.merchantName,
      customerId: khata.customerId,
      customerName: khata.customerName,
      customerLanguage: customerLang,
      standingBalance: khata.balance,
      currencyCode: khata.currencyCode,
      pendingOrderCount,
      debitDate,
      autopayRail: khata.autopayRail,
      status: 'scheduled',
      triggeredAt: new Date().toISOString(),
      regulatoryWarning: regCheck.flagged ? regCheck.message : undefined,
      customMessageEnglish: translatedCustom?.english || undefined,
      customMessageNative: translatedCustom?.native || undefined,
      aiEngineUsed: aiEngineMode,
    };

    const auditEvents: SafetyAuditEvent[] = [
      {
        id: `SAFE-${Date.now().toString(36)}-REM`,
        timestamp: new Date().toISOString(),
        merchantId: khata.merchantId,
        agentName: 'Autopay & Regulatory Guard',
        category: 'khata_ledger',
        status: 'synced',
        title: `3-Day Pre-Debit Reminder Sent to ${khata.id}`,
        detail: `Delivered in ${customerLang.toUpperCase()} for ${khata.balance} ${khata.currencyCode}${
          translatedCustom?.english ? ` · Custom note: "${translatedCustom.english}"` : ''
        }`,
        khataId: khata.id,
      },
    ];

    if (noteGuard.blocked) {
      auditEvents.unshift({
        id: `SAFE-${Date.now().toString(36)}-INJ`,
        timestamp: new Date().toISOString(),
        merchantId: khata.merchantId,
        agentName: 'Fraud & Tamper Verifier',
        category: 'guardrail',
        status: 'blocked',
        title: `Prompt Injection Stripped From Seller Note (${khata.id})`,
        detail: `${noteGuard.matchedRule} — Reminder sent cleanly without hostile payload.`,
        khataId: khata.id,
      });
    }

    setState((prev) => ({
      ...prev,
      khataAccounts: prev.khataAccounts.map((k) =>
        k.id === khata.id ? { ...k, nextDebitDate: notice.debitDate } : k
      ),
      preDebitNotices: [
        notice,
        ...prev.preDebitNotices.filter((n) => n.khataId !== khata.id),
      ],
      safetyLogs: [...auditEvents, ...prev.safetyLogs].slice(0, 50),
    }));

    // Asynchronously upgrade notice & custom note via live Gemini 4 Hydrogen with protected numeric placeholders
    void translatePreDebitWithGeminiOrFallback({
      khataId: khata.id,
      storeName: khata.merchantName,
      standingBalanceFormatted: formatCurrency(khata.balance, khata.currencyCode),
      pendingOrderCount,
      debitDate,
      autopayRailLabel: AUTOPAY_RAIL_META[khata.autopayRail].shortLabel,
      customerLang,
      customMessage: safeCustomMessage || undefined,
    }).then((res) => {
      setAiEngineMode(res.engine);
      if (res.injectionBlocked) return;
      setState((prev) => ({
        ...prev,
        preDebitNotices: prev.preDebitNotices.map((n) =>
          n.id === noticeId
            ? {
                ...n,
                localizedNoticeNative: res.nativeMessage || n.localizedNoticeNative,
                localizedNoticeEnglish: res.englishMessage || n.localizedNoticeEnglish,
                customMessageNative: res.customMessageNative || n.customMessageNative,
                customMessageEnglish: res.customMessageEnglish || n.customMessageEnglish,
                aiEngineUsed: res.engine,
              }
            : n
        ),
      }));
    });

    return notice;
  };

  // ============================================================================
  // SETTLEMENT HELPERS: DEFAULT AUTOPAY, DIGITAL PAY NOW, CASH AT SHOP
  // ============================================================================
  const applyKhataSettlement = async (params: {
    khataId: string;
    amount: number;
    rail: AutopayRailId;
    entryType: 'early_settlement' | 'autopay_debit' | 'cash_settlement';
    summaryLabel: string;
    agentName: string;
  }): Promise<{ ok: boolean; remaining: number }> => {
    const snap = stateRef.current;
    const khata = snap.khataAccounts.find((k) => k.id === params.khataId);
    if (!khata || khata.balance <= 0) {
      return { ok: false, remaining: 0 };
    }

    const payAmount = Math.min(khata.balance, Math.max(0, Number(params.amount.toFixed(2))));
    if (payAmount <= 0) {
      return { ok: false, remaining: khata.balance };
    }

    const remaining = Number(Math.max(0, khata.balance - payAmount).toFixed(2));
    const fullyCleared = remaining <= 0.01;
    const finalRemaining = fullyCleared ? 0 : remaining;
    const nowIso = new Date().toISOString();

    const nextSettledCycles = fullyCleared ? (khata.settledCycles || 1) + 1 : khata.settledCycles || 1;
    const nextStreak = fullyCleared ? (khata.zeroDisputeStreak || 1) + 1 : khata.zeroDisputeStreak || 1;
    const trustRes = computeTrustScoreAndLimit(
      {
        onTimePickups: khata.onTimePickups || 4,
        settledCycles: nextSettledCycles,
        zeroDisputeStreak: nextStreak,
        missedOrDisputedCount: khata.missedOrDisputedCount || 0,
      },
      khata.currencyCode
    );
    const boostedScore = fullyCleared
      ? Math.min(100, Math.max(khata.trustScore + 5, trustRes.score))
      : Math.min(100, khata.trustScore + 1);

    const auditEvent: SafetyAuditEvent = {
      id: `SAFE-${Date.now().toString(36)}-SET`,
      timestamp: nowIso,
      merchantId: khata.merchantId,
      agentName: params.agentName,
      category: 'khata_ledger',
      status: 'verified',
      title: `${params.summaryLabel} — ${khata.id}`,
      detail: `${khata.customerName} settled ${payAmount} ${khata.currencyCode} · Remaining standing balance: ${finalRemaining} ${khata.currencyCode}. Scheduled Autopay automatically ${
        fullyCleared ? 'cancelled (0 due)' : `reduced to ${finalRemaining} ${khata.currencyCode}`
      }.`,
      khataId: khata.id,
    };

    const methodLabel: PaymentMethodLabel =
      params.entryType === 'autopay_debit'
        ? 'Autopay'
        : params.entryType === 'cash_settlement'
          ? 'Cash at Shop'
          : resolveDigitalMethodLabel(params.rail);

    const paymentNotif: SellerPaymentNotification = {
      id: `PAY-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).slice(2, 5).toUpperCase()}`,
      merchantId: khata.merchantId,
      customerId: khata.customerId,
      customerName: khata.customerName,
      ledgerId: khata.id,
      amountPaid: payAmount,
      remainingBalance: finalRemaining,
      currencyCode: khata.currencyCode,
      method: methodLabel,
      timestamp: nowIso,
      dismissedBanner: false,
      seenInKhata: false,
    };

    setState((prev) => ({
      ...prev,
      khataAccounts: prev.khataAccounts.map((k) =>
        k.id === khata.id
          ? {
              ...k,
              balance: finalRemaining,
              entriesCount: fullyCleared ? 0 : k.entriesCount,
              pendingCashRequest: null,
              settledCycles: nextSettledCycles,
              zeroDisputeStreak: nextStreak,
              trustScore: boostedScore,
              creditLimit: Math.max(k.creditLimit, trustRes.approvedCreditLimit),
              nextDebitDate: fullyCleared
                ? addDaysIsoDate(k.cycle === 'weekly' ? 7 : 14)
                : k.nextDebitDate,
              lastUpdatedAt: nowIso,
            }
          : k
      ),
      customers: prev.customers.map((c) =>
        c.id === khata.customerId
          ? {
              ...c,
              settledCycles: nextSettledCycles,
              zeroDisputeStreak: nextStreak,
              trustScore: boostedScore,
            }
          : c
      ),
      preDebitNotices: prev.preDebitNotices.map((n) => {
        if (n.khataId !== khata.id) return n;
        return {
          ...n,
          standingBalance: finalRemaining,
          pendingOrderCount: fullyCleared ? 0 : n.pendingOrderCount,
          status: fullyCleared ? 'paid_early' : n.status,
        };
      }),
      ledgerEntries: fullyCleared
        ? prev.ledgerEntries.map((le) =>
            le.ledgerId === khata.id ? { ...le, settled: true } : le
          )
        : prev.ledgerEntries,
      paymentNotifications: [paymentNotif, ...prev.paymentNotifications].slice(0, 50),
      safetyLogs: [auditEvent, ...prev.safetyLogs].slice(0, 40),
    }));

    await appendRealSha256LedgerRow({
      id: `LED-SET-${Date.now().toString(36).toUpperCase()}`,
      timestamp: nowIso,
      ledgerId: khata.id,
      merchantId: khata.merchantId,
      customerId: khata.customerId,
      customerName: khata.customerName,
      orderId: `STL-${Math.floor(1000 + Math.random() * 8999)}`,
      itemsSummary: params.summaryLabel,
      subtotal: payAmount,
      taxAmount: 0,
      grandTotal: payAmount,
      paidNow: payAmount,
      creditAdded: 0,
      amount: payAmount,
      currencyCode: khata.currencyCode,
      entryType: params.entryType,
      source: 'settlement',
      settled: true,
      pickupPinVerified: true,
    });

    return { ok: true, remaining: finalRemaining };
  };

  const simulateDueDateAutopay = async (
    khataId: string
  ): Promise<{ ok: boolean; message: string }> => {
    const khata = stateRef.current.khataAccounts.find((k) => k.id === khataId);
    if (!khata || khata.balance <= 0) {
      return { ok: false, message: 'No outstanding balance due for Autopay.' };
    }
    const regCheck = evaluateAutopayThreshold(
      khata.balance,
      khata.currencyCode,
      khata.autopayRail
    );
    const effectiveRail = regCheck.flagged ? regCheck.recommendedFallbackRail : khata.autopayRail;
    await applyKhataSettlement({
      khataId,
      amount: khata.balance,
      rail: effectiveRail,
      entryType: 'autopay_debit',
      summaryLabel: `Scheduled Due-Date Autopay Deduction (${effectiveRail})`,
      agentName: 'Autopay & Regulatory Guard',
    });
    return {
      ok: true,
      message: `Autopay cleared ${khata.balance} ${khata.currencyCode} automatically on due date. Trust Score +5.`,
    };
  };

  const payKhataDigitally = async (
    khataId: string,
    amount: number,
    rail: AutopayRailId
  ): Promise<{ ok: boolean; remaining: number }> => {
    return applyKhataSettlement({
      khataId,
      amount,
      rail,
      entryType: 'early_settlement',
      summaryLabel: `Early Digital Pay Now (${rail})`,
      agentName: 'Minor-Unit Accounting Core',
    });
  };

  const requestCashSettlementAtShop = (khataId: string, amount: number) => {
    const snap = stateRef.current;
    const khata = snap.khataAccounts.find((k) => k.id === khataId);
    if (!khata || khata.balance <= 0) return;

    const reqAmount = Math.min(khata.balance, Math.max(1, Number(amount.toFixed(2))));
    const nowIso = new Date().toISOString();

    const auditEvent: SafetyAuditEvent = {
      id: `SAFE-${Date.now().toString(36)}-CASHREQ`,
      timestamp: nowIso,
      merchantId: khata.merchantId,
      agentName: 'Minor-Unit Accounting Core',
      category: 'khata_ledger',
      status: 'synced',
      title: `Cash-at-Shop Request Sent (${khata.id})`,
      detail: `${khata.customerName} requested physical cash settlement of ${reqAmount} ${khata.currencyCode}. Waiting for Seller confirmation in Ledger Customers drawer.`,
      khataId: khata.id,
    };

    setState((prev) => ({
      ...prev,
      khataAccounts: prev.khataAccounts.map((k) =>
        k.id === khataId
          ? {
              ...k,
              pendingCashRequest: {
                id: `CSH-${Date.now().toString(36).toUpperCase()}`,
                amount: reqAmount,
                requestedAt: nowIso,
              },
            }
          : k
      ),
      safetyLogs: [auditEvent, ...prev.safetyLogs].slice(0, 40),
    }));
  };

  const confirmCashReceivedAtShop = async (khataId: string) => {
    const khata = stateRef.current.khataAccounts.find((k) => k.id === khataId);
    if (!khata || !khata.pendingCashRequest) return;
    await applyKhataSettlement({
      khataId,
      amount: khata.pendingCashRequest.amount,
      rail: khata.autopayRail,
      entryType: 'cash_settlement',
      summaryLabel: 'Physical Cash Received at Shop (Seller Confirmed)',
      agentName: 'Fraud & Tamper Verifier',
    });
  };

  // ============================================================================
  // MULTIMODAL SELLER STOCK FILING (HSN-ANCHORED LIVE CATALOG SYNC + SHA-256)
  // ============================================================================
  const fileStockFromInvoice = async (
    storeId: string,
    params: {
      invoiceNumber: string;
      supplierName: string;
      sourceLabel: string;
      rows: DisambiguatedStockRow[];
    }
  ): Promise<{
    updatedCount: number;
    createdCount: number;
    reenabledCount: number;
    hashShort: string;
  }> => {
    const snap = stateRef.current;
    const store = snap.merchants.find((m) => m.id === storeId);
    if (!store || params.rows.length === 0) {
      return { updatedCount: 0, createdCount: 0, reenabledCount: 0, hashShort: '' };
    }

    const nowIso = new Date().toISOString();
    const validRows = params.rows.filter((r) => r.addedQty > 0 && r.itemName.trim().length > 0);
    if (validRows.length === 0) {
      return { updatedCount: 0, createdCount: 0, reenabledCount: 0, hashShort: '' };
    }

    let updatedCount = 0;
    let createdCount = 0;
    let reenabledCount = 0;
    let totalStockUnitsAdded = 0;

    // Pre-compute counts accurately against current store menu
    const existingById = new Map(store.menu.map((mi) => [mi.id, mi]));
    for (const row of validRows) {
      totalStockUnitsAdded += row.addedQty;
      if (row.matchedMenuItemId && existingById.has(row.matchedMenuItemId)) {
        updatedCount += 1;
        const prevItem = existingById.get(row.matchedMenuItemId)!;
        if (prevItem.stockQty <= 0 && prevItem.stockQty + row.addedQty > 0) {
          reenabledCount += 1;
        }
      } else {
        createdCount += 1;
      }
    }

    const lastLedgerHash =
      snap.ledgerEntries.length > 0
        ? snap.ledgerEntries[snap.ledgerEntries.length - 1].currentHash
        : GENESIS_HASH;
    const digest = await computeLedgerEntryHash({
      previousHash: lastLedgerHash,
      timestamp: nowIso,
      ledgerId: `STOCK-${store.id.slice(-6).toUpperCase()}`,
      orderId: params.invoiceNumber,
      amount: Number(totalStockUnitsAdded.toFixed(2)),
      currencyCode: store.currencyCode,
    });
    const hashShort = digest.slice(0, 12);

    const distinctSplitCount = validRows.filter(
      (r) => r.matchStatus === 'separate_sku_distinct_hsn'
    ).length;

    const auditEvent: SafetyAuditEvent = {
      id: `SAFE-${Date.now().toString(36)}-STK`,
      timestamp: nowIso,
      merchantId: store.id,
      agentName: 'Stock Guardrail & Sync Agent',
      category: 'inventory_sync',
      status: 'verified',
      title: `Invoice ${params.invoiceNumber} Filed (${updatedCount} Updated · ${createdCount} New SKUs)`,
      detail: `${params.supplierName} (${params.sourceLabel}) · +${Number(
        totalStockUnitsAdded.toFixed(2)
      )} retail units synced live across Seller & Customer storefronts${
        distinctSplitCount > 0
          ? ` · ${distinctSplitCount} distinct-HSN SKU(s) kept strictly separate`
          : ''
      }${reenabledCount > 0 ? ` · ${reenabledCount} out-of-stock item(s) re-enabled` : ''}.`,
      hashShort,
    };

    setState((prev) => ({
      ...prev,
      merchants: prev.merchants.map((m) => {
        if (m.id !== storeId) return m;
        const updatedMenu = m.menu.map((mi) => {
          const matchedRows = validRows.filter((r) => r.matchedMenuItemId === mi.id);
          if (matchedRows.length === 0) return mi;
          const totalAdd = matchedRows.reduce((acc, r) => acc + r.addedQty, 0);
          const latestRow = matchedRows[matchedRows.length - 1];
          return {
            ...mi,
            hsnCode: normalizeHsnCode(latestRow.hsnCode),
            taxPercent: latestRow.taxPercent,
            price: latestRow.retailPrice > 0 ? latestRow.retailPrice : mi.price,
            stockQty: Number((mi.stockQty + totalAdd).toFixed(2)),
          };
        });

        const newItems = validRows
          .filter((r) => !r.matchedMenuItemId || !m.menu.some((mi) => mi.id === r.matchedMenuItemId))
          .map((r, idx) => ({
            id: `sku-${Date.now().toString(36)}-${idx}`,
            name: r.itemName.trim(),
            hsnCode: normalizeHsnCode(r.hsnCode),
            taxPercent: r.taxPercent,
            unit: r.retailUnit || 'pack',
            price: Math.max(1, Number(r.retailPrice.toFixed(2))),
            stockQty: Number(r.addedQty.toFixed(2)),
            prepMinutes: m.defaultPrepMinutes || 10,
            localAliases: [r.itemName.trim().toLowerCase(), normalizeHsnCode(r.hsnCode)],
            perishable: false,
          }));

        return {
          ...m,
          menu: [...newItems, ...updatedMenu],
        };
      }),
      safetyLogs: [auditEvent, ...prev.safetyLogs].slice(0, 50),
    }));

    return { updatedCount, createdCount, reenabledCount, hashShort };
  };

  const respondToPreDebitNotice = async (
    noticeId: string,
    action: 'approve' | 'pay_early' | 'dispute',
    disputedOrderId?: string
  ): Promise<void> => {
    const snap = stateRef.current;
    const notice = snap.preDebitNotices.find((n) => n.id === noticeId);
    if (!notice) return;
    const khata = snap.khataAccounts.find((k) => k.id === notice.khataId);
    if (!khata) return;

    if (action === 'approve') {
      const nextStreak = (khata.zeroDisputeStreak || 1) + 1;
      const trustRes = computeTrustScoreAndLimit(
        {
          onTimePickups: khata.onTimePickups || 4,
          settledCycles: khata.settledCycles || 1,
          zeroDisputeStreak: nextStreak,
          missedOrDisputedCount: khata.missedOrDisputedCount || 0,
        },
        khata.currencyCode
      );
      setState((prev) => ({
        ...prev,
        preDebitNotices: prev.preDebitNotices.map((n) =>
          n.id === noticeId ? { ...n, status: 'approved' } : n
        ),
        khataAccounts: prev.khataAccounts.map((k) =>
          k.id === khata.id
            ? {
                ...k,
                zeroDisputeStreak: nextStreak,
                trustScore: Math.min(100, Math.max(k.trustScore + 3, trustRes.score)),
                creditLimit: Math.max(k.creditLimit, trustRes.approvedCreditLimit),
              }
            : k
        ),
        customers: prev.customers.map((c) =>
          c.id === khata.customerId
            ? {
                ...c,
                zeroDisputeStreak: nextStreak,
                trustScore: Math.min(100, Math.max(c.trustScore + 3, trustRes.score)),
              }
            : c
        ),
      }));
      return;
    }

    if (action === 'pay_early') {
      await payKhataDigitally(khata.id, khata.balance, notice.autopayRail);
      return;
    }

    if (action === 'dispute') {
      const nextDisputes = (khata.missedOrDisputedCount || 0) + 1;
      const nextScore = Math.max(0, khata.trustScore - 12);
      const trustRes = computeTrustScoreAndLimit(
        {
          onTimePickups: khata.onTimePickups || 4,
          settledCycles: khata.settledCycles || 1,
          zeroDisputeStreak: 0,
          missedOrDisputedCount: nextDisputes,
        },
        khata.currencyCode
      );
      setState((prev) => ({
        ...prev,
        preDebitNotices: prev.preDebitNotices.map((n) =>
          n.id === noticeId
            ? { ...n, status: 'disputed', disputedOrderId: disputedOrderId || 'Order Flagged' }
            : n
        ),
        khataAccounts: prev.khataAccounts.map((k) =>
          k.id === khata.id
            ? {
                ...k,
                zeroDisputeStreak: 0,
                missedOrDisputedCount: nextDisputes,
                trustScore: nextScore,
                creditLimit: trustRes.approvedCreditLimit,
              }
            : k
        ),
        customers: prev.customers.map((c) =>
          c.id === khata.customerId
            ? {
                ...c,
                zeroDisputeStreak: 0,
                missedOrDisputedCount: nextDisputes,
                trustScore: nextScore,
              }
            : c
        ),
        ledgerEntries: prev.ledgerEntries.map((le) =>
          disputedOrderId && le.orderId === disputedOrderId
            ? { ...le, disputed: true, disputeReason: 'Customer flagged pre-debit discrepancy' }
            : le
        ),
      }));
    }
  };

  const activeCity = getCityPreset(state.activeCityId);
  void activeCity;

  return (
    <TvaritaContext.Provider
      value={{
        theme: state.theme,
        toggleTheme,
        language: state.language,
        setLanguage,
        isRtl: isRtlLanguage(state.language),
        audioMuted,
        toggleAudioMuted,
        aiEngineMode,
        setAiEngineMode,
        currencyOverride: state.currencyOverride,
        setCurrencyOverride,
        activeCityId: state.activeCityId,
        setActiveCityId,
        session: state.session,
        merchants: state.merchants,
        customers: state.customers,
        khataAccounts: state.khataAccounts,
        orders: state.orders,
        ledgerEntries: state.ledgerEntries,
        preDebitNotices: state.preDebitNotices,
        safetyLogs: state.safetyLogs,
        paymentNotifications: state.paymentNotifications,
        chainVerification,
        sellerTab: state.sellerTab,
        setSellerTab,
        dismissPaymentBanner,
        markStorePaymentsSeen,
        activeSellerStore,
        activeCustomer,
        demoLogin,
        loginAsDemoSeller,
        loginAsDemoCustomer,
        loginExisting,
        registerSellerStore,
        registerCustomer,
        switchRole,
        signOut,
        resetDemo,
        updateMerchantStore,
        updateCustomerProfile,
        customerLocationModalOpen,
        setCustomerLocationModalOpen,
        placeCustomerOrder,
        acceptOrderManual,
        fastForwardOrderPrep,
        confirmOrderPickup,
        verifyChainNow,
        updateKhataTerms,
        triggerPreDebitNotice,
        respondToPreDebitNotice,
        simulateDueDateAutopay,
        payKhataDigitally,
        requestCashSettlementAtShop,
        confirmCashReceivedAtShop,
        fileStockFromInvoice,
        recordSafetyEvent,
      }}
    >
      {children}
    </TvaritaContext.Provider>
  );
}

export function useTvarita() {
  const ctx = useContext(TvaritaContext);
  if (!ctx) {
    throw new Error('useTvarita must be used within TvaritaProvider');
  }
  return ctx;
}
