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
  getLanguageByCode,
  translateCustomSellerNote,
  translateItemNameToLang,
  translateOrderForSellerLanguage,
} from './localization';

export type AiEngineMode = 'gemini_live' | 'deterministic_fallback';

export interface GeminiHealthResponse {
  configured: boolean;
  engine: AiEngineMode;
  model: string;
}

export interface EnrichedVoiceOrderResult extends ParsedCustomerVoiceOrder {
  engine: AiEngineMode;
  heardTranscript?: string;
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

export async function fetchGeminiHealth(): Promise<GeminiHealthResponse> {
  try {
    const res = await fetch('/api/gemini/health');
    if (!res.ok) {
      return { configured: false, engine: 'deterministic_fallback', model: 'gemini-4-hydrogen' };
    }
    return (await res.json()) as GeminiHealthResponse;
  } catch {
    return { configured: false, engine: 'deterministic_fallback', model: 'gemini-4-hydrogen' };
  }
}

/**
 * Calls server-side Gemini 4 Hydrogen for multimodal audio + code-switched extraction & Seller-language translation,
 * while locking ALL financial math, prices, tax, and prompt-injection checks inside deterministic TypeScript.
 * Guarantees zero-failure fallback to the local deterministic engine if Gemini is offline, missing, or rate-limited.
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
  const hasAudio = Boolean(base64Audio && base64Audio.trim().length > 120);

  // 1. Deterministic pre-flight prompt-injection guard
  if (trimmedUtterance || customerNote) {
    const injCheck = detectPromptInjection(`${trimmedUtterance} ${customerNote || ''}`);
    if (injCheck.blocked) {
      const emptyBill = calculateSplitBillMinorUnits([], countryCode, currencyCode, 0);
      return {
        items: [],
        detectedCheckoutMode: 'ledger_weekly',
        colloquialMatches: [],
        nativeTranscript: trimmedUtterance,
        heardTranscript: trimmedUtterance,
        englishTranslation: '',
        bill: emptyBill,
        engine: 'deterministic_fallback',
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

  const customerLangMeta = getLanguageByCode(customerLang);
  const sellerLangMeta = getLanguageByCode(sellerLang);

  const fallbackSellerSummary = translateOrderForSellerLanguage(
    deterministic.items,
    deterministic.detectedCheckoutMode,
    customerLang,
    sellerLang,
    customerNote
  );

  // 3. Attempt live server-side Gemini multimodal audio + transcript extraction grounded in the open store catalog
  try {
    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), hasAudio ? 15000 : 10000);

    const response = await fetch('/api/gemini/parse-order', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
      body: JSON.stringify({
        utterance: trimmedUtterance,
        base64Audio: hasAudio ? base64Audio : undefined,
        audioMimeType: hasAudio ? audioMimeType || 'audio/webm' : undefined,
        customerLang,
        customerLangName: customerLangMeta.englishName,
        sellerLang,
        sellerLangName: sellerLangMeta.englishName,
        catalog: catalog.map((c) => ({
          id: c.id,
          name: c.name,
          nativeName: translateItemNameToLang(c.name, customerLang),
          unit: c.unit,
          price: c.price,
          hsnCode: c.hsnCode,
          localAliases: c.localAliases,
        })),
        countryCode,
        currencyCode,
        customerNote: customerNote || '',
      }),
    });
    window.clearTimeout(timeoutId);

    if (!response.ok) {
      return {
        ...deterministic,
        heardTranscript: trimmedUtterance,
        engine: 'deterministic_fallback',
        injectionBlocked: false,
        sellerLanguageSummary: fallbackSellerSummary.translatedSummary,
        translatedCustomerNote: fallbackSellerSummary.translatedNote,
        latencyMs: Math.max(1, Math.round(performance.now() - startedAt)),
      };
    }

    const data = (await response.json()) as {
      ok?: boolean;
      engine?: AiEngineMode;
      heardTranscript?: string;
      injectionDetected?: boolean;
      injectionReason?: string;
      checkoutMode?: CheckoutMode;
      englishTranslation?: string;
      sellerLanguageSummary?: string;
      translatedCustomerNote?: string;
      items?: {
        catalogItemId?: string;
        matchedName?: string;
        quantity?: number;
        unit?: string;
        colloquialPhrase?: string;
        translatedNameForSeller?: string;
        translatedUnitForSeller?: string;
      }[];
    };

    if (!data.ok) {
      return {
        ...deterministic,
        heardTranscript: trimmedUtterance,
        engine: 'deterministic_fallback',
        injectionBlocked: false,
        sellerLanguageSummary: fallbackSellerSummary.translatedSummary,
        translatedCustomerNote: fallbackSellerSummary.translatedNote,
        latencyMs: Math.max(1, Math.round(performance.now() - startedAt)),
      };
    }

    const resolvedTranscript = (data.heardTranscript || trimmedUtterance).trim();

    if (data.injectionDetected || (resolvedTranscript && detectPromptInjection(resolvedTranscript).blocked)) {
      const emptyBill = calculateSplitBillMinorUnits([], countryCode, currencyCode, 0);
      return {
        items: [],
        detectedCheckoutMode: 'ledger_weekly',
        colloquialMatches: [],
        nativeTranscript: resolvedTranscript,
        heardTranscript: resolvedTranscript,
        englishTranslation: '',
        bill: emptyBill,
        engine: data.engine || 'gemini_live',
        injectionBlocked: true,
        injectionReason: data.injectionReason || 'AI guardrail blocked unsafe command',
        sellerLanguageSummary: '',
        latencyMs: Math.max(1, Math.round(performance.now() - startedAt)),
      };
    }

    // Reconcile Gemini-extracted items strictly against catalog prices in deterministic integer minor units
    const reconciledItems: (OrderItemLine & { normalizedNote: string; colloquialMatched?: string })[] = [];
    const seenIds = new Set<string>();

    if (Array.isArray(data.items) && data.items.length > 0) {
      for (const aiItem of data.items) {
        const qty = Number(aiItem.quantity);
        if (!Number.isFinite(qty) || qty <= 0 || qty > 50) continue;

        const targetName = (aiItem.matchedName || '').trim().toLowerCase();
        const catalogMatch =
          catalog.find((c) => c.id === aiItem.catalogItemId) ||
          (targetName
            ? catalog.find((c) => c.name.toLowerCase() === targetName) ||
              catalog.find(
                (c) =>
                  c.name.toLowerCase().includes(targetName) ||
                  targetName.includes(c.name.toLowerCase()) ||
                  (c.localAliases || []).some((a) => a.toLowerCase() === targetName)
              )
            : undefined);

        if (catalogMatch && !seenIds.has(catalogMatch.id)) {
          seenIds.add(catalogMatch.id);
          const safeQty = Math.max(0.25, Number(qty.toFixed(2)));
          const unitMinor = toMinorUnits(catalogMatch.price, currencyCode);
          const lineTotal = fromMinorUnits(Math.round(unitMinor * safeQty), currencyCode);
          reconciledItems.push({
            itemId: catalogMatch.id,
            name: catalogMatch.name,
            unit: catalogMatch.unit,
            quantity: safeQty,
            unitPrice: catalogMatch.price,
            lineTotal,
            normalizedNote: `${safeQty}× ${catalogMatch.unit}`,
            colloquialMatched: aiItem.colloquialPhrase || undefined,
          });
        }
      }
    }

    // If audio produced a cleaner heardTranscript than the browser draft, also run deterministic parsing on it as backup
    const transcriptFallback =
      reconciledItems.length === 0 && resolvedTranscript && resolvedTranscript !== trimmedUtterance
        ? parseCustomerVoiceOrder(resolvedTranscript, catalog, countryCode, currencyCode, knownEnglishHint)
        : deterministic;

    // Prefer Gemini's matched items; otherwise use deterministic parser on the resolved transcript
    const finalItems = reconciledItems.length > 0 ? reconciledItems : transcriptFallback.items;
    const finalCheckoutMode: CheckoutMode =
      data.checkoutMode === 'buy_once' ||
      data.checkoutMode === 'ledger_weekly' ||
      data.checkoutMode === 'ledger_biweekly'
        ? data.checkoutMode
        : transcriptFallback.detectedCheckoutMode;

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
      customerLang,
      sellerLang,
      customerNote
    );

    return {
      items: finalItems,
      detectedCheckoutMode: finalCheckoutMode,
      colloquialMatches,
      nativeTranscript: resolvedTranscript,
      heardTranscript: resolvedTranscript,
      englishTranslation: data.englishTranslation || transcriptFallback.englishTranslation,
      bill: lockedBill,
      engine: 'gemini_live',
      injectionBlocked: false,
      sellerLanguageSummary:
        data.sellerLanguageSummary || updatedSellerSummary.translatedSummary,
      translatedCustomerNote:
        data.translatedCustomerNote || updatedSellerSummary.translatedNote,
      latencyMs: Math.max(1, Math.round(performance.now() - startedAt)),
    };
  } catch {
    return {
      ...deterministic,
      heardTranscript: trimmedUtterance,
      engine: 'deterministic_fallback',
      injectionBlocked: false,
      sellerLanguageSummary: fallbackSellerSummary.translatedSummary,
      translatedCustomerNote: fallbackSellerSummary.translatedNote,
      latencyMs: Math.max(1, Math.round(performance.now() - startedAt)),
    };
  }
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

  try {
    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 8000);
    const langMeta = getLanguageByCode(customerLang);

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

    if (!response.ok) {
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

    if (!data.ok) {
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
  } catch {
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

  try {
    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 12000);
    const langMeta = getLanguageByCode(customerLang);

    const response = await fetch('/api/gemini/transcribe-order', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
      body: JSON.stringify({
        base64Audio,
        mimeType,
        customerLang,
        customerLangName: langMeta.englishName,
      }),
    });
    window.clearTimeout(timeoutId);

    if (!response.ok) {
      return {
        ok: false,
        transcript: '',
        engine: 'deterministic_fallback',
        reason: 'Audio transcription service unavailable',
        latencyMs: Math.max(1, Math.round(performance.now() - startedAt)),
      };
    }

    const data = (await response.json()) as {
      ok?: boolean;
      transcript?: string;
      engine?: AiEngineMode;
      reason?: string;
    };

    const transcript = (data.transcript || '').trim();
    if (!data.ok || !transcript) {
      return {
        ok: false,
        transcript: '',
        engine: 'deterministic_fallback',
        reason: data.reason || 'No speech detected in audio clip',
        latencyMs: Math.max(1, Math.round(performance.now() - startedAt)),
      };
    }

    return {
      ok: true,
      transcript,
      engine: data.engine || 'gemini_live',
      latencyMs: Math.max(1, Math.round(performance.now() - startedAt)),
    };
  } catch {
    return {
      ok: false,
      transcript: '',
      engine: 'deterministic_fallback',
      reason: 'Audio transcription timed out',
      latencyMs: Math.max(1, Math.round(performance.now() - startedAt)),
    };
  }
}
