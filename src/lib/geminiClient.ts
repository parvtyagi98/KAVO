import type { CheckoutMode, MenuItem, OrderItemLine } from '../types/tvarita';
import {
  calculateSplitBillMinorUnits,
  detectColloquialUnits,
  detectPromptInjection,
  fromMinorUnits,
  parseCustomerVoiceOrder,
  toMinorUnits,
  type ParsedCustomerVoiceOrder,
} from './deterministicCore';
import {
  buildPreDebitNoticeDual,
  detectLanguageOffline,
  getLanguageByCode,
  translateCustomSellerNote,
  translateItemNameToLang,
  translateOrderForSellerLanguage,
} from './localization';
import { romanizeNativeScriptToLatin } from './romanizer';

export type AiEngineMode = 'gemini_live' | 'deterministic_fallback';

const GEMINI_VOICE_MODEL = 'gemini-2.5-flash';

export function formatGeminiDiagnosticError(rawReason?: string | null): string {
  const raw = String(rawReason || '').trim();
  if (!raw || /missing\s+api\s+key|not\s+configured/i.test(raw)) {
    return 'AI Error: Missing API Key — using offline fallback';
  }
  if (/403|PERMISSION_DENIED|referrer|referer|restricted/i.test(raw)) {
    return 'AI Error: 403 Key Restricted — using offline fallback';
  }
  if (/401|API_KEY_INVALID|invalid\s+api\s+key/i.test(raw)) {
    return 'AI Error: 401 Invalid API Key — using offline fallback';
  }
  if (/429|RESOURCE_EXHAUSTED|quota/i.test(raw)) {
    return 'AI Error: 429 Quota Exceeded — using offline fallback';
  }
  if (/abort|timeout/i.test(raw)) {
    return 'AI Error: Request Timed Out — using offline fallback';
  }
  if (/failed\s+to\s+fetch|network/i.test(raw)) {
    return 'AI Error: Network Unreachable — using offline fallback';
  }
  const clean = raw.replace(/^AI Error:\s*/i, '').replace(/\s*—\s*using offline fallback$/i, '').slice(0, 72);
  return `AI Error: ${clean} — using offline fallback`;
}

export function normalizeAudioMimeType(raw?: string): 'audio/webm' | 'audio/mp4' {
  const base = String(raw || 'audio/webm').split(';')[0].trim().toLowerCase();
  if (base.includes('mp4') || base.includes('m4a') || base.includes('aac')) {
    return 'audio/mp4';
  }
  return 'audio/webm';
}

export function stripMarkdownCodeFences(raw: string): string {
  return raw
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
}

export interface GeminiHealthResponse {
  configured: boolean;
  engine: AiEngineMode;
  model: string;
}

export interface EnrichedVoiceOrderResult extends ParsedCustomerVoiceOrder {
  engine: AiEngineMode;
  apiKeyMissing?: boolean;
  aiError?: string;
  detectedLanguage: string;
  romanizedNativeTranscript: string;
  heardTranscript?: string;
  paymentModeExplicit?: boolean;
  injectionBlocked: boolean;
  injectionReason?: string;
  sellerLanguageSummary: string;
  translatedCustomerNote?: string;
  latencyMs: number;
}

export interface EnrichedPreDebitTranslation {
  engine: AiEngineMode;
  injectionBlocked: boolean;
  injectionReason?: string;
  nativeMessage: string;
  englishMessage: string;
  customMessageNative?: string;
  customMessageEnglish?: string;
  placeholdersPreserved: boolean;
  latencyMs: number;
}

export interface TranslatedOrderItemsResult {
  engine: AiEngineMode;
  aiError?: string;
  items: Array<{
    itemId: string;
    nativeName: string;
    englishName: string;
  }>;
  translatedNote?: string;
  summary?: string;
  latencyMs: number;
}

export async function fetchGeminiHealth(): Promise<GeminiHealthResponse> {
  try {
    const res = await fetch('/api/gemini/health');
    if (res.ok) {
      return (await res.json()) as GeminiHealthResponse;
    }
  } catch {
    // Server unreachable — report fallback mode
  }
  return { configured: false, engine: 'deterministic_fallback', model: GEMINI_VOICE_MODEL };
}

interface RawGeminiParsedPayload {
  ok?: boolean;
  apiKeyMissing?: boolean;
  reason?: string;
  engine?: AiEngineMode;
  detectedLanguage?: string;
  romanizedNativeTranscript?: string;
  nativeTranscript?: string;
  transcript?: string;
  heardTranscript?: string;
  englishTranslation?: string;
  translatedToEnglish?: string;
  injectionDetected?: boolean;
  injectionReason?: string;
  paymentMode?: string | null;
  checkoutMode?: string;
  sellerLanguageSummary?: string;
  translatedCustomerNote?: string;
  items?: {
    itemId?: string;
    catalogItemId?: string;
    matchedName?: string;
    quantity?: number;
    colloquialPhrase?: string;
  }[];
}

function mapPaymentModeToCheckout(
  paymentMode?: string | null,
  checkoutMode?: string | null
): CheckoutMode | null {
  const raw = String(paymentMode || checkoutMode || '').trim().toLowerCase();
  if (raw === 'buy_once') return 'buy_once';
  if (raw === 'biweekly_ledger' || raw === 'ledger_biweekly') return 'ledger_biweekly';
  if (raw === 'weekly_ledger' || raw === 'ledger_weekly') return 'ledger_weekly';
  return null;
}

/**
 * Calls server-side /api/gemini/parse-order (backed by @google/genai gemini-2.5-flash)
 * for automatic language detection, multimodal audio + cross-script multi-item extraction, and Seller translation,
 * surfacing real API errors cleanly while keeping instant deterministic fallback intact.
 */
export async function parseOrderWithGeminiOrFallback(params: {
  utterance: string;
  base64Audio?: string;
  audioMimeType?: string;
  customerLang: string;
  sellerLang: string;
  catalog: MenuItem[];
  countryCode: string;
  currencyCode: string;
  customerNote?: string;
  knownEnglishHint?: string;
}): Promise<EnrichedVoiceOrderResult> {
  const startedAt = performance.now();
  const {
    utterance,
    base64Audio,
    audioMimeType,
    customerLang,
    sellerLang,
    catalog,
    countryCode,
    currencyCode,
    customerNote,
    knownEnglishHint,
  } = params;

  const trimmedUtterance = utterance.trim();
  const romanizedInput = romanizeNativeScriptToLatin(trimmedUtterance);
  const hasAudio = Boolean(base64Audio && base64Audio.trim().length > 120);
  const safeAudioMime = hasAudio ? normalizeAudioMimeType(audioMimeType) : undefined;
  const offlineDetectedLang = detectLanguageOffline(trimmedUtterance, customerLang);

  // 1. Deterministic pre-flight prompt-injection guard
  if (trimmedUtterance || customerNote) {
    const injCheck = detectPromptInjection(`${trimmedUtterance} ${customerNote || ''}`);
    if (injCheck.blocked) {
      const emptyBill = calculateSplitBillMinorUnits([], countryCode, currencyCode, 0);
      return {
        items: [],
        detectedCheckoutMode: 'ledger_weekly',
        paymentModeExplicit: false,
        colloquialMatches: [],
        nativeTranscript: romanizedInput,
        romanizedNativeTranscript: romanizedInput,
        heardTranscript: romanizedInput,
        detectedLanguage: offlineDetectedLang,
        englishTranslation: '',
        bill: emptyBill,
        engine: 'deterministic_fallback',
        apiKeyMissing: false,
        injectionBlocked: true,
        injectionReason: injCheck.matchedRule || 'Blocked adversarial instruction',
        sellerLanguageSummary: '',
        latencyMs: Math.max(1, Math.round(performance.now() - startedAt)),
      };
    }
  }

  // 2. Always compute deterministic baseline first so fallback is instantaneous & rock-solid
  const deterministic = parseCustomerVoiceOrder(
    trimmedUtterance,
    catalog,
    countryCode,
    currencyCode,
    knownEnglishHint
  );

  const customerLangMeta = getLanguageByCode(customerLang === 'auto' ? 'en' : customerLang);
  const sellerLangMeta = getLanguageByCode(sellerLang);

  const fallbackSellerSummary = translateOrderForSellerLanguage(
    deterministic.items,
    deterministic.detectedCheckoutMode,
    customerLang === 'auto' ? 'en' : customerLang,
    sellerLang,
    customerNote
  );

  // 3. Call server-side /api/gemini/parse-order with full catalog JSON + audio (if recorded) + transcript
  let data: RawGeminiParsedPayload | null = null;
  let serverReportedKeyMissing = false;
  let diagnosticErrorReason: string | undefined;

  try {
    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), hasAudio ? 18000 : 12000);

    const response = await fetch('/api/gemini/parse-order', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
      body: JSON.stringify({
        utterance: trimmedUtterance,
        base64Audio: hasAudio ? base64Audio : undefined,
        audioMimeType: safeAudioMime,
        customerLang,
        customerLangName: customerLang === 'auto' ? 'Auto-Detect' : customerLangMeta.englishName,
        sellerLang,
        sellerLangName: sellerLangMeta.englishName,
        catalog: catalog.map((c) => ({
          id: c.id,
          name: c.name,
          unit: c.unit,
          price: c.price,
          localAliases: c.localAliases,
        })),
        countryCode,
        currencyCode,
        customerNote: customerNote || '',
      }),
    });
    window.clearTimeout(timeoutId);

    const contentType = response.headers.get('content-type') || '';
    if (contentType.includes('application/json')) {
      const json = (await response.json()) as RawGeminiParsedPayload;
      if (response.ok && json.ok) {
        data = json;
      } else {
        if (json.apiKeyMissing) {
          serverReportedKeyMissing = true;
        }
        if (json.reason) {
          diagnosticErrorReason = json.reason;
        } else {
          diagnosticErrorReason = `${response.status} ${response.statusText || 'Server error'}`;
        }
      }
    } else {
      diagnosticErrorReason = `${response.status} ${response.statusText || 'Unexpected server response'}`;
    }
  } catch (err) {
    diagnosticErrorReason = err instanceof Error ? err.message : 'Network error';
  }

  if (!data || !data.ok) {
    const aiError = formatGeminiDiagnosticError(
      serverReportedKeyMissing ? 'Missing API Key' : diagnosticErrorReason || 'Gemini API unreachable'
    );
    return {
      ...deterministic,
      nativeTranscript: romanizedInput,
      romanizedNativeTranscript: romanizedInput,
      heardTranscript: romanizedInput,
      detectedLanguage: offlineDetectedLang,
      engine: 'deterministic_fallback',
      apiKeyMissing: serverReportedKeyMissing,
      aiError,
      injectionBlocked: false,
      sellerLanguageSummary: fallbackSellerSummary.translatedSummary,
      translatedCustomerNote: fallbackSellerSummary.translatedNote,
      latencyMs: Math.max(1, Math.round(performance.now() - startedAt)),
    };
  }

  const rawResolvedTranscript = (
    data.romanizedNativeTranscript ||
    data.nativeTranscript ||
    data.transcript ||
    data.heardTranscript ||
    trimmedUtterance
  ).trim();
  const resolvedTranscript = romanizeNativeScriptToLatin(rawResolvedTranscript);
  const resolvedDetectedLanguage =
    (data.detectedLanguage || '').trim() || detectLanguageOffline(rawResolvedTranscript, customerLang);
  const resolvedEnglish = (
    data.englishTranslation ||
    data.translatedToEnglish ||
    ''
  ).trim() || deterministic.englishTranslation;

  if (data.injectionDetected || (resolvedTranscript && detectPromptInjection(resolvedTranscript).blocked)) {
    const emptyBill = calculateSplitBillMinorUnits([], countryCode, currencyCode, 0);
    return {
      items: [],
      detectedCheckoutMode: 'ledger_weekly',
      paymentModeExplicit: false,
      colloquialMatches: [],
      nativeTranscript: resolvedTranscript,
      romanizedNativeTranscript: resolvedTranscript,
      heardTranscript: resolvedTranscript,
      detectedLanguage: resolvedDetectedLanguage,
      englishTranslation: '',
      bill: emptyBill,
      engine: data.engine || 'gemini_live',
      apiKeyMissing: false,
      injectionBlocked: true,
      injectionReason: data.injectionReason || 'AI guardrail blocked unsafe command',
      sellerLanguageSummary: '',
      latencyMs: Math.max(1, Math.round(performance.now() - startedAt)),
    };
  }

  // Reconcile EVERY Gemini-extracted item strictly against active store catalog prices in integer minor units,
  // aggregating quantities if the same itemId was mentioned multiple times in the sentence.
  const reconciledById = new Map<
    string,
    OrderItemLine & { normalizedNote: string; colloquialMatched?: string }
  >();

  if (Array.isArray(data.items) && data.items.length > 0) {
    for (const aiItem of data.items) {
      const qty = Number(aiItem.quantity);
      if (!Number.isFinite(qty) || qty <= 0 || qty > 100) continue;

      const requestedId = (aiItem.itemId || aiItem.catalogItemId || '').trim();
      const requestedIdLower = requestedId.toLowerCase();
      const targetName = (aiItem.matchedName || '').trim().toLowerCase();
      const catalogMatch =
        (requestedId
          ? catalog.find((c) => c.id === requestedId) ||
            catalog.find((c) => c.id.toLowerCase() === requestedIdLower) ||
            catalog.find((c) => c.name.toLowerCase() === requestedIdLower)
          : undefined) ||
        (targetName
          ? catalog.find((c) => c.name.toLowerCase() === targetName) ||
            catalog.find(
              (c) =>
                c.name.toLowerCase().includes(targetName) ||
                targetName.includes(c.name.toLowerCase()) ||
                (c.localAliases || []).some((a) => a.toLowerCase() === targetName)
            )
          : undefined);

      if (catalogMatch) {
        const existing = reconciledById.get(catalogMatch.id);
        const safeQty = Math.max(0.25, Number(((existing?.quantity || 0) + qty).toFixed(2)));
        const unitMinor = toMinorUnits(catalogMatch.price, currencyCode);
        const lineTotal = fromMinorUnits(Math.round(unitMinor * safeQty), currencyCode);
        reconciledById.set(catalogMatch.id, {
          itemId: catalogMatch.id,
          name: catalogMatch.name,
          englishName: catalogMatch.name,
          nativeName: translateItemNameToLang(catalogMatch.name, sellerLang),
          unit: catalogMatch.unit,
          quantity: safeQty,
          unitPrice: catalogMatch.price,
          lineTotal,
          normalizedNote: `${safeQty}× ${catalogMatch.unit}`,
          colloquialMatched: existing?.colloquialMatched || aiItem.colloquialPhrase || undefined,
        });
      }
    }
  }

  const reconciledItems = Array.from(reconciledById.values());

  // Safety net: if Gemini returned an English translation or cleaner audio transcript but empty items,
  // run deterministic catalog matching on the English translation and native transcript too.
  let backupParsed = deterministic;
  if (reconciledItems.length === 0) {
    if (resolvedEnglish && resolvedEnglish !== 'No store catalog items matched yet') {
      const fromEnglish = parseCustomerVoiceOrder(
        resolvedEnglish,
        catalog,
        countryCode,
        currencyCode,
        resolvedEnglish
      );
      if (fromEnglish.items.length > 0) {
        backupParsed = fromEnglish;
      }
    }
    if (
      backupParsed.items.length === 0 &&
      resolvedTranscript &&
      resolvedTranscript !== trimmedUtterance
    ) {
      const fromTranscript = parseCustomerVoiceOrder(
        resolvedTranscript,
        catalog,
        countryCode,
        currencyCode,
        resolvedEnglish || knownEnglishHint
      );
      if (fromTranscript.items.length > 0) {
        backupParsed = fromTranscript;
      }
    }
  }

  const finalItems = reconciledItems.length > 0 ? reconciledItems : backupParsed.items;
  const mappedMode = mapPaymentModeToCheckout(data.paymentMode, data.checkoutMode);
  const paymentModeExplicit = Boolean(mappedMode || backupParsed.paymentModeExplicit);
  const finalCheckoutMode: CheckoutMode = mappedMode || backupParsed.detectedCheckoutMode;

  const lockedBill = calculateSplitBillMinorUnits(
    finalItems,
    countryCode,
    currencyCode,
    finalCheckoutMode === 'buy_once' ? 999999999 : 0
  );

  const colloquialMatches = detectColloquialUnits(resolvedTranscript);
  const updatedSellerSummary = translateOrderForSellerLanguage(
    finalItems,
    finalCheckoutMode,
    customerLang === 'auto' ? 'en' : customerLang,
    sellerLang,
    customerNote
  );

  return {
    items: finalItems,
    detectedCheckoutMode: finalCheckoutMode,
    paymentModeExplicit,
    colloquialMatches,
    nativeTranscript: resolvedTranscript,
    romanizedNativeTranscript: resolvedTranscript,
    heardTranscript: resolvedTranscript,
    detectedLanguage: resolvedDetectedLanguage,
    englishTranslation: resolvedEnglish,
    bill: lockedBill,
    engine: 'gemini_live',
    apiKeyMissing: false,
    injectionBlocked: false,
    sellerLanguageSummary:
      data.sellerLanguageSummary || updatedSellerSummary.translatedSummary,
    translatedCustomerNote:
      data.translatedCustomerNote || updatedSellerSummary.translatedNote,
    latencyMs: Math.max(1, Math.round(performance.now() - startedAt)),
  };
}

/**
 * Dedicated cross-lingual Seller order translation using gemini-2.5-flash.
 * Runs on every placed order (both voice and manual tap) to guarantee authentic native-script
 * item names (`nativeName`) + English (`englishName`) and translated customer notes on Seller cards.
 */
export async function translateOrderItemsWithGeminiOrFallback(params: {
  items: OrderItemLine[];
  customerNote?: string;
  sourceLanguage: string;
  targetLang: string;
}): Promise<TranslatedOrderItemsResult> {
  const startedAt = performance.now();
  const { items, customerNote, sourceLanguage, targetLang } = params;
  const targetMeta = getLanguageByCode(targetLang || 'en');

  const offlineFallbackItems = items.map((it) => ({
    itemId: it.itemId,
    nativeName: translateItemNameToLang(it.englishName || it.name, targetMeta.code),
    englishName: it.englishName || it.name,
  }));
  const offlineFallbackSummary = translateOrderForSellerLanguage(
    items,
    'ledger_weekly',
    'en',
    targetMeta.code,
    customerNote
  );

  if (items.length === 0) {
    return {
      engine: 'deterministic_fallback',
      items: [],
      latencyMs: Math.max(1, Math.round(performance.now() - startedAt)),
    };
  }

  let parsedItems: Array<{ itemId?: string; nativeName?: string; englishName?: string }> | null = null;
  let translatedNote = '';
  let summary = '';
  let errorReason: string | undefined;

  // Call server-side /api/gemini/translate-order
  try {
    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 12000);
    const response = await fetch('/api/gemini/translate-order', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
      body: JSON.stringify({
        items: items.map((it) => ({ itemId: it.itemId, name: it.englishName || it.name, unit: it.unit })),
        customerNote: customerNote || '',
        sourceLanguage,
        targetLang: targetMeta.code,
        targetLangName: targetMeta.englishName,
      }),
    });
    window.clearTimeout(timeoutId);

    const contentType = response.headers.get('content-type') || '';
    if (contentType.includes('application/json')) {
      const json = (await response.json()) as {
        ok?: boolean;
        reason?: string;
        items?: Array<{ itemId?: string; nativeName?: string; englishName?: string }>;
        translatedNote?: string;
        summary?: string;
      };
      if (response.ok && json.ok && Array.isArray(json.items)) {
        parsedItems = json.items;
        translatedNote = (json.translatedNote || '').trim();
        summary = (json.summary || '').trim();
      } else if (json.reason) {
        errorReason = json.reason;
      } else {
        errorReason = `${response.status} ${response.statusText || 'Server error'}`;
      }
    } else {
      errorReason = `${response.status} ${response.statusText || 'Unexpected server response'}`;
    }
  } catch (err) {
    errorReason = err instanceof Error ? err.message : 'Network error';
  }

  if (parsedItems && parsedItems.length > 0) {
    const merged = items.map((it) => {
      const match = parsedItems?.find((p) => p.itemId === it.itemId);
      const fallbackNative = translateItemNameToLang(it.englishName || it.name, targetMeta.code);
      return {
        itemId: it.itemId,
        nativeName: (match?.nativeName || '').trim() || fallbackNative,
        englishName: (match?.englishName || '').trim() || it.englishName || it.name,
      };
    });
    return {
      engine: 'gemini_live',
      items: merged,
      translatedNote: translatedNote || offlineFallbackSummary.translatedNote,
      summary: summary || offlineFallbackSummary.translatedSummary,
      latencyMs: Math.max(1, Math.round(performance.now() - startedAt)),
    };
  }

  return {
    engine: 'deterministic_fallback',
    aiError: formatGeminiDiagnosticError(errorReason || 'Missing API Key'),
    items: offlineFallbackItems,
    translatedNote: offlineFallbackSummary.translatedNote,
    summary: offlineFallbackSummary.translatedSummary,
    latencyMs: Math.max(1, Math.round(performance.now() - startedAt)),
  };
}

/**
 * Translates 3-day pre-debit reminders & optional custom seller notes into the customer's preferred
 * language via Gemini 4 Hydrogen with protected numeric placeholders ({{amount}}, {{dueDate}}, {{ledgerId}}).
 * Automatically falls back to deterministic templates if offline, missing key, or rate-limited.
 */
export async function translatePreDebitWithGeminiOrFallback(params: {
  khataId: string;
  storeName: string;
  standingBalanceFormatted: string;
  pendingOrderCount: number;
  debitDate: string;
  autopayRailLabel: string;
  customerLang: string;
  customMessage?: string;
}): Promise<EnrichedPreDebitTranslation> {
  const startedAt = performance.now();
  const {
    khataId,
    storeName,
    standingBalanceFormatted,
    pendingOrderCount,
    debitDate,
    autopayRailLabel,
    customerLang,
    customMessage,
  } = params;

  if (customMessage) {
    const inj = detectPromptInjection(customMessage);
    if (inj.blocked) {
      return {
        engine: 'deterministic_fallback',
        injectionBlocked: true,
        injectionReason: inj.matchedRule || 'Blocked unsafe custom note',
        nativeMessage: '',
        englishMessage: '',
        placeholdersPreserved: true,
        latencyMs: Math.max(1, Math.round(performance.now() - startedAt)),
      };
    }
  }

  const deterministicNotice = buildPreDebitNoticeDual(customerLang, {
    khataId,
    storeName,
    standingBalance: standingBalanceFormatted,
    pendingOrderCount,
    debitDate,
    autopayRail: autopayRailLabel,
  });
  const deterministicCustom = customMessage?.trim()
    ? translateCustomSellerNote(customMessage, customerLang)
    : null;

  const langMeta = getLanguageByCode(customerLang);

  try {
    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 8000);

    const response = await fetch('/api/gemini/translate-predebit', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
      body: JSON.stringify({
        khataId,
        storeName,
        standingBalanceFormatted,
        pendingOrderCount,
        debitDate,
        autopayRailLabel,
        customerLang,
        customerLangName: langMeta.englishName,
        customMessage: customMessage || '',
      }),
    });
    window.clearTimeout(timeoutId);

    const contentType = response.headers.get('content-type') || '';
    if (response.ok && contentType.includes('application/json')) {
      const data = (await response.json()) as {
        ok?: boolean;
        injectionBlocked?: boolean;
        injectionReason?: string;
        nativeMessage?: string;
        englishMessage?: string;
        customMessageNative?: string;
        customMessageEnglish?: string;
        placeholdersPreserved?: boolean;
      };

      if (data.ok) {
        if (data.injectionBlocked) {
          return {
            engine: 'gemini_live',
            injectionBlocked: true,
            injectionReason: data.injectionReason || 'Blocked unsafe message',
            nativeMessage: deterministicNotice.native,
            englishMessage: deterministicNotice.english,
            placeholdersPreserved: true,
            latencyMs: Math.max(1, Math.round(performance.now() - startedAt)),
          };
        }

        const nativeMsg = data.nativeMessage || deterministicNotice.native;
        const tokensIntact =
          nativeMsg.includes(khataId) &&
          nativeMsg.includes(standingBalanceFormatted) &&
          nativeMsg.includes(debitDate);

        return {
          engine: tokensIntact ? 'gemini_live' : 'deterministic_fallback',
          injectionBlocked: false,
          nativeMessage: tokensIntact ? nativeMsg : deterministicNotice.native,
          englishMessage: data.englishMessage || deterministicNotice.english,
          customMessageNative: data.customMessageNative || deterministicCustom?.native,
          customMessageEnglish: data.customMessageEnglish || deterministicCustom?.english,
          placeholdersPreserved: true,
          latencyMs: Math.max(1, Math.round(performance.now() - startedAt)),
        };
      }
    }
  } catch {
    // Fall through to deterministic fallback
  }

  return {
    engine: 'deterministic_fallback',
    injectionBlocked: false,
    nativeMessage: deterministicNotice.native,
    englishMessage: deterministicNotice.english,
    customMessageNative: deterministicCustom?.native,
    customMessageEnglish: deterministicCustom?.english,
    placeholdersPreserved: true,
    latencyMs: Math.max(1, Math.round(performance.now() - startedAt)),
  };
}

export interface AudioTranscriptionResult {
  ok: boolean;
  transcript: string;
  engine: AiEngineMode;
  reason?: string;
  latencyMs: number;
}

/**
 * Transcribes a recorded customer voice order audio clip via server-side Gemini audio transcription
 * when browser SpeechRecognition is unavailable or fails.
 */
export async function transcribeAudioOrderWithGemini(params: {
  base64Audio: string;
  mimeType: string;
  customerLang: string;
}): Promise<AudioTranscriptionResult> {
  const startedAt = performance.now();
  const { base64Audio, mimeType, customerLang } = params;

  if (!base64Audio) {
    return {
      ok: false,
      transcript: '',
      engine: 'deterministic_fallback',
      reason: 'Empty audio recording',
      latencyMs: Math.max(1, Math.round(performance.now() - startedAt)),
    };
  }

  const safeMime = normalizeAudioMimeType(mimeType);
  const langMeta = getLanguageByCode(customerLang);

  let errorReason = 'Audio transcription unavailable';

  try {
    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 15000);

    const response = await fetch('/api/gemini/transcribe-order', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
      body: JSON.stringify({
        base64Audio,
        mimeType: safeMime,
        customerLang,
        customerLangName: langMeta.englishName,
      }),
    });
    window.clearTimeout(timeoutId);

    const contentType = response.headers.get('content-type') || '';
    if (contentType.includes('application/json')) {
      const data = (await response.json()) as {
        ok?: boolean;
        romanizedNativeTranscript?: string;
        transcript?: string;
        engine?: AiEngineMode;
        reason?: string;
      };
      const transcript = romanizeNativeScriptToLatin(
        (data.romanizedNativeTranscript || data.transcript || '').trim()
      );
      if (response.ok && data.ok && transcript) {
        return {
          ok: true,
          transcript,
          engine: data.engine || 'gemini_live',
          latencyMs: Math.max(1, Math.round(performance.now() - startedAt)),
        };
      }
      if (data.reason) {
        errorReason = data.reason;
      }
    }
  } catch (err) {
    errorReason = err instanceof Error ? err.message : 'Network error';
  }

  return {
    ok: false,
    transcript: '',
    engine: 'deterministic_fallback',
    reason: errorReason,
    latencyMs: Math.max(1, Math.round(performance.now() - startedAt)),
  };
}
