export type ThemeMode = 'obsidian' | 'parchment';

export type UserRole = 'seller' | 'customer';

export type FulfillmentMode = 'inventory_autopilot' | 'made_to_order';

export type StoreCategory =
  | 'kirana_grocery'
  | 'restaurant_tiffin'
  | 'cafe_bakery'
  | 'pharmacy';

export type CheckoutMode = 'buy_once' | 'ledger_weekly' | 'ledger_biweekly';

export type OrderStatus =
  | 'received'
  | 'accepted'
  | 'ready_for_pickup'
  | 'picked_up';

export type AutopayRailId =
  | 'upi_autopay'
  | 'net_banking_enach'
  | 'digital_card'
  | 'direct_debit'
  | 'mobile_money'
  | 'upi_cross_border';

export type SellerTab =
  | 'orders'
  | 'stock'
  | 'khata'
  | 'settings_guardrails';

export type LanguageRegion =
  | 'indian_south_asian'
  | 'americas_europe'
  | 'middle_east_africa'
  | 'east_southeast_asia';

export type PreDebitNoticeStatus =
  | 'scheduled'
  | 'approved'
  | 'paid_early'
  | 'disputed';

export interface MenuItem {
  id: string;
  name: string;
  hsnCode?: string;
  taxPercent?: number;
  localAliases: string[];
  unit: string;
  colloquialUnitHint?: string;
  price: number;
  prepMinutes: number;
  stockQty: number;
  perishable: boolean;
  photoUrl?: string;
  categoryTag?: string;
}

export interface MerchantStore {
  id: string;
  storeName: string;
  ownerName: string;
  contact: string;
  email?: string;
  category: StoreCategory;
  neighborhood: string;
  city: string;
  cityId: string;
  countryCode: string;
  currencyCode: string;
  defaultLanguage: string;
  fulfillmentMode: FulfillmentMode;
  defaultPrepMinutes: number;
  distanceLabel: string;
  storefrontPhotoUrl?: string;
  enabledRails: AutopayRailId[];
  menu: MenuItem[];
  isUserCreated?: boolean;
  createdAt: string;
}

export interface CustomerProfile {
  id: string;
  fullName: string;
  contact: string;
  email?: string;
  neighborhood: string;
  city: string;
  cityId: string;
  countryCode: string;
  preferredCurrency?: string;
  preferredLanguage: string;
  profilePhotoUrl?: string;
  defaultAutopayRail: AutopayRailId;
  trustScore: number; // 0 - 100
  onTimePickups: number;
  settledCycles?: number;
  zeroDisputeStreak?: number;
  missedOrDisputedCount?: number;
  createdAt: string;
}

export interface KhataAccount {
  id: string; // e.g., KHT-042
  merchantId: string;
  merchantName: string;
  customerId: string;
  customerName: string;
  customerNeighborhood?: string;
  preferredLanguage?: string;
  cycle: 'weekly' | 'biweekly';
  autopayRail: AutopayRailId;
  currencyCode: string;
  balance: number;
  creditLimit: number;
  trustScore: number;
  onTimePickups?: number;
  settledCycles?: number;
  zeroDisputeStreak?: number;
  missedOrDisputedCount?: number;
  nextDebitDate: string;
  mandateActive: boolean;
  lastUpdatedAt: string;
  entriesCount: number;
  pendingCashRequest?: {
    id: string;
    amount: number;
    requestedAt: string;
  } | null;
}

export interface OrderItemLine {
  itemId: string;
  name: string;
  nativeName?: string;
  englishName?: string;
  unit: string;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
}

export interface LiveOrder {
  id: string; // e.g., ORD-4821
  merchantId: string;
  merchantName: string;
  customerId: string;
  customerName: string;
  items: OrderItemLine[];
  subtotal: number;
  taxAmount: number;
  taxLabel: string;
  total: number;
  currencyCode: string;
  checkoutMode: CheckoutMode;
  khataId?: string;
  paymentRail: AutopayRailId;
  status: OrderStatus;
  fulfillmentMode: FulfillmentMode;
  prepMinutes: number;
  prepSecondsRemaining: number;
  pickupPin: string; // 4-digit PIN
  autoAccepted: boolean;
  stockDeducted: boolean;
  createdAt: string;
  acceptedAt?: string;
  readyAt?: string;
  pickedUpAt?: string;
  orderLanguage?: string;
  detectedLanguage?: string;
  sellerLanguageCode?: string;
  voiceTranscriptNative?: string;
  voiceTranscriptEnglish?: string;
  colloquialUnitNotes?: string[];
  customerNote?: string;
  aiTranslatedSummary?: string;
  aiTranslatedNote?: string;
  aiEngineUsed?: 'gemini_live' | 'deterministic_fallback';
  receiptHash?: string;
  placedVia?: 'voice' | 'catalog';
}

export interface SafetyAuditEvent {
  id: string;
  timestamp: string;
  merchantId: string;
  agentName: string;
  category: 'voice_order' | 'inventory_sync' | 'khata_ledger' | 'pickup_pin' | 'guardrail';
  status: 'verified' | 'blocked' | 'synced';
  title: string;
  detail: string;
  orderId?: string;
  khataId?: string;
  hashShort?: string;
}

export interface LedgerHashEntry {
  id: string;
  index: number;
  timestamp: string;
  ledgerId: string; // KHT-XXX
  merchantId: string;
  customerId: string;
  customerName: string;
  orderId: string;
  itemsSummary: string;
  items?: OrderItemLine[];
  subtotal: number;
  taxAmount: number;
  grandTotal: number;
  paidNow: number;
  creditAdded: number;
  amount: number; // Canonical hash amount (= creditAdded for credit entry, or grandTotal for settlement)
  currencyCode: string;
  entryType: 'credit_order' | 'split_sale' | 'early_settlement' | 'autopay_debit' | 'cash_settlement';
  source: 'voice_counter' | 'customer_portal' | 'settlement';
  settled: boolean;
  pickupPin?: string;
  pickupPinVerified: boolean;
  disputed?: boolean;
  disputeReason?: string;
  transcriptNative?: string;
  transcriptEnglish?: string;
  previousHash: string;
  currentHash: string;
}

export interface PreDebitNotice {
  id: string;
  khataId: string;
  merchantId: string;
  merchantName: string;
  customerId: string;
  customerName: string;
  customerLanguage: string;
  standingBalance: number;
  currencyCode: string;
  pendingOrderCount: number;
  debitDate: string;
  autopayRail: AutopayRailId;
  status: PreDebitNoticeStatus;
  triggeredAt: string;
  regulatoryWarning?: string;
  disputedOrderId?: string;
  customMessageEnglish?: string;
  customMessageNative?: string;
  localizedNoticeNative?: string;
  localizedNoticeEnglish?: string;
  aiEngineUsed?: 'gemini_live' | 'deterministic_fallback';
}

export type PaymentMethodLabel =
  | 'UPI'
  | 'Net Banking'
  | 'Card'
  | 'Autopay'
  | 'Cash at Shop';

export interface SellerPaymentNotification {
  id: string;
  merchantId: string;
  customerId: string;
  customerName: string;
  ledgerId: string; // KHT-XXX or Buy Once order ID
  orderId?: string;
  amountPaid: number;
  remainingBalance: number;
  currencyCode: string;
  method: PaymentMethodLabel;
  timestamp: string;
  dismissedBanner?: boolean;
  seenInKhata?: boolean;
}

export interface AuthSession {
  authenticated: boolean;
  activeRole: UserRole;
  sellerStoreId: string | null;
  customerId: string | null;
  loginMethod: 'otp' | 'google' | 'demo' | 'register';
}
