import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Banknote,
  BellRing,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  Clock,
  CreditCard,
  KeyRound,
  Languages,
  Mic,
  MicOff,
  Minus,
  Plus,
  Receipt,
  ShoppingBag,
  Store,
  Volume2,
  VolumeX,
  Wallet,
  X,
} from 'lucide-react';
import { useTvarita } from '../context/TvaritaContext';
import type {
  AutopayRailId,
  CheckoutMode,
  KhataAccount,
  MerchantStore,
  OrderItemLine,
  StoreCategory,
} from '../types/tvarita';
import {
  AUTOPAY_RAIL_META,
  buildOrderPlacedSpeech,
  buildPreDebitNoticeDual,
  CITY_PRESETS,
  COUNTRY_PROFILES,
  CURRENCIES,
  detectLanguageOffline,
  formatCurrency,
  getBcp47Locale,
  getCountryProfile,
  getLanguageByCode,
  LANGUAGES,
} from '../lib/localization';
import {
  calculateSplitBillMinorUnits,
  detectPromptInjection,
  parseCustomerVoiceOrder,
  type ParsedCustomerVoiceOrder,
} from '../lib/deterministicCore';
import {
  normalizeAudioMimeType,
  parseOrderWithGeminiOrFallback,
  transcribeAudioOrderWithGemini,
  type AiEngineMode,
} from '../lib/geminiClient';
import { romanizeNativeScriptToLatin } from '../lib/romanizer';
import { StorefrontImage } from './StorefrontImage';

type CustomerTab = 'shop' | 'orders_khata';

const CATEGORY_LABELS: Record<StoreCategory, string> = {
  kirana_grocery: 'Kirana & Grocery',
  pharmacy: 'Pharmacy',
  restaurant_tiffin: 'Restaurant & Tiffin',
  cafe_bakery: 'Cafe & Bakery',
};

interface SpeechRecognitionResultItem {
  isFinal?: boolean;
  length: number;
  [index: number]: { transcript: string };
}

interface SpeechRecognitionInstance {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  onresult: ((event: { results: ArrayLike<SpeechRecognitionResultItem> }) => void) | null;
  onerror: ((event: { error?: string }) => void) | null;
  onend: (() => void) | null;
}

type VoiceCaptureMode = 'idle' | 'listening' | 'transcribing';

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      const commaIdx = result.indexOf(',');
      resolve(commaIdx >= 0 ? result.slice(commaIdx + 1) : result);
    };
    reader.onerror = () => reject(new Error('Failed to encode audio recording'));
    reader.readAsDataURL(blob);
  });
}

function formatTimer(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function CustomerPortal() {
  const {
    activeCustomer,
    activeCityId,
    merchants,
    orders,
    khataAccounts,
    ledgerEntries,
    preDebitNotices,
    language,
    audioMuted,
    toggleAudioMuted,
    aiEngineMode,
    setAiEngineMode,
    placeCustomerOrder,
    fastForwardOrderPrep,
    respondToPreDebitNotice,
    simulateDueDateAutopay,
    payKhataDigitally,
    requestCashSettlementAtShop,
    updateCustomerProfile,
    recordSafetyEvent,
    customerLocationModalOpen,
    setCustomerLocationModalOpen,
  } = useTvarita();

  const [activeTab, setActiveTab] = useState<CustomerTab>('shop');
  const [openMerchantId, setOpenMerchantId] = useState<string | null>(null);
  const [checkoutOpen, setCheckoutOpen] = useState(false);

  // Cart & checkout state
  const [cart, setCart] = useState<Record<string, number>>({});
  const [voiceCustomItems, setVoiceCustomItems] = useState<Record<string, OrderItemLine>>({});
  const [checkoutMode, setCheckoutMode] = useState<CheckoutMode>('ledger_weekly');
  const [selectedRail, setSelectedRail] = useState<AutopayRailId>('upi_autopay');
  const [customerNote, setCustomerNote] = useState('');

  // Customer-only mixed Regional + English voice state
  const [voiceLang, setVoiceLang] = useState<string>(
    activeCustomer?.preferredLanguage || language || 'hi'
  );
  const [voiceInput, setVoiceInput] = useState('');
  const [parsedVoice, setParsedVoice] = useState<ParsedCustomerVoiceOrder | null>(null);
  const [voiceParseAttempted, setVoiceParseAttempted] = useState(false);
  const [aiSellerSummary, setAiSellerSummary] = useState<string | undefined>(undefined);
  const [aiSellerNote, setAiSellerNote] = useState<string | undefined>(undefined);
  const [lastOrderEngine, setLastOrderEngine] = useState<AiEngineMode | null>(null);
  const [aiParsingBusy, setAiParsingBusy] = useState(false);
  const [injectionAlert, setInjectionAlert] = useState<string | null>(null);
  const [voiceCaptureMode, setVoiceCaptureMode] = useState<VoiceCaptureMode>('idle');
  const [voiceBarLevels, setVoiceBarLevels] = useState<number[]>([0.2, 0.28, 0.22, 0.3, 0.24, 0.28, 0.2]);
  const [micNotice, setMicNotice] = useState<string | null>(null);
  const [detectedLanguage, setDetectedLanguage] = useState<string | null>(null);
  const [aiDiagnosticError, setAiDiagnosticError] = useState<string | null>(null);
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const audioMonitorRafRef = useRef<number | null>(null);
  const recordingChunksRef = useRef<Blob[]>([]);
  const recordingTimerRef = useRef<number | null>(null);
  const speechTranscriptRef = useRef('');
  const speechStartedRef = useRef(false);
  const lastSpeechAtRef = useRef(0);
  const isFinishingCaptureRef = useRef(false);
  const voiceInputRef = useRef<HTMLInputElement | null>(null);
  const parseSeqRef = useRef(0);

  const isListening = voiceCaptureMode === 'listening';

  const stopAudioMonitor = () => {
    if (audioMonitorRafRef.current !== null) {
      window.cancelAnimationFrame(audioMonitorRafRef.current);
      audioMonitorRafRef.current = null;
    }
    if (audioContextRef.current) {
      try {
        void audioContextRef.current.close();
      } catch {
        // ignore audio context close error
      }
      audioContextRef.current = null;
    }
    setVoiceBarLevels([0.2, 0.28, 0.22, 0.3, 0.24, 0.28, 0.2]);
  };

  const stopAllVoiceCapture = () => {
    isFinishingCaptureRef.current = false;
    speechStartedRef.current = false;
    stopAudioMonitor();
    if (recordingTimerRef.current !== null) {
      window.clearTimeout(recordingTimerRef.current);
      recordingTimerRef.current = null;
    }
    if (recognitionRef.current) {
      try {
        recognitionRef.current.onresult = null;
        recognitionRef.current.onerror = null;
        recognitionRef.current.onend = null;
        recognitionRef.current.stop();
      } catch {
        // ignore stop error
      }
      recognitionRef.current = null;
    }
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      try {
        mediaRecorderRef.current.onstop = null;
        mediaRecorderRef.current.stop();
      } catch {
        // ignore stop error
      }
    }
    mediaRecorderRef.current = null;
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((track) => track.stop());
      mediaStreamRef.current = null;
    }
    recordingChunksRef.current = [];
    setVoiceCaptureMode('idle');
  };

  useEffect(() => {
    return () => {
      stopAllVoiceCapture();
    };
  }, []);

  // My Orders & Khata state
  const [showPastOrders, setShowPastOrders] = useState(false);
  const [breakdownKhataId, setBreakdownKhataId] = useState<string | null>(null);
  const [payNowKhataId, setPayNowKhataId] = useState<string | null>(null);
  const [payNowMethod, setPayNowMethod] = useState<'upi' | 'net_banking' | 'card' | 'cash'>('upi');
  const [payNowAmount, setPayNowAmount] = useState('');
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  // Customer Settings modal state
  const [locNeighborhood, setLocNeighborhood] = useState('');
  const [locCity, setLocCity] = useState('');
  const [locCountry, setLocCountry] = useState('IN');
  const [locCurrency, setLocCurrency] = useState('INR');
  const [locSpeakingLang, setLocSpeakingLang] = useState('hi');

  useEffect(() => {
    if (!activeCustomer) return;
    setLocNeighborhood(activeCustomer.neighborhood);
    setLocCity(activeCustomer.city);
    setLocCountry(activeCustomer.countryCode);
    setLocCurrency(
      activeCustomer.preferredCurrency || getCountryProfile(activeCustomer.countryCode).currencyCode
    );
    setLocSpeakingLang(activeCustomer.preferredLanguage || language || 'hi');
  }, [activeCustomer, customerLocationModalOpen, language]);

  useEffect(() => {
    if (activeCustomer?.preferredLanguage) {
      setVoiceLang(activeCustomer.preferredLanguage);
    }
  }, [activeCustomer?.preferredLanguage]);

  const openMerchant: MerchantStore | null = useMemo(
    () => merchants.find((m) => m.id === openMerchantId) || null,
    [merchants, openMerchantId]
  );

  useEffect(() => {
    stopAllVoiceCapture();
    if (!openMerchant) return;
    const countryProfile = getCountryProfile(openMerchant.countryCode);
    setSelectedRail(openMerchant.enabledRails[0] || countryProfile.autopayRails[0] || 'upi_autopay');
    setCart({});
    setVoiceCustomItems({});
    setVoiceInput('');
    setParsedVoice(null);
    setVoiceParseAttempted(false);
    setAiSellerSummary(undefined);
    setAiSellerNote(undefined);
    setLastOrderEngine(null);
    setInjectionAlert(null);
    setCustomerNote('');
    setMicNotice(null);
    setDetectedLanguage(null);
    setAiDiagnosticError(null);
    setCheckoutOpen(false);
    setVoiceLang(activeCustomer?.preferredLanguage || language || 'auto');
  }, [openMerchant?.id]);

  const nearbyStores = useMemo(() => {
    const targetCityId = activeCustomer?.cityId || activeCityId;
    const inCity = merchants.filter((m) => m.cityId === targetCityId || m.isUserCreated);
    return inCity.length > 0 ? inCity : merchants;
  }, [merchants, activeCustomer?.cityId, activeCityId]);

  const customerOrders = useMemo(() => {
    if (!activeCustomer) return [];
    return orders.filter((o) => o.customerId === activeCustomer.id);
  }, [orders, activeCustomer]);

  const latestActiveOrder = useMemo(
    () => customerOrders.find((o) => o.status !== 'picked_up') || null,
    [customerOrders]
  );

  const pastOrders = useMemo(
    () => customerOrders.filter((o) => o.status === 'picked_up'),
    [customerOrders]
  );

  const customerKhatas = useMemo(() => {
    if (!activeCustomer) return [];
    return khataAccounts.filter((k) => k.customerId === activeCustomer.id);
  }, [khataAccounts, activeCustomer]);

  const customerNotices = useMemo(() => {
    if (!activeCustomer) return [];
    return preDebitNotices.filter((n) => n.customerId === activeCustomer.id);
  }, [preDebitNotices, activeCustomer]);

  const payNowKhata: KhataAccount | null = useMemo(
    () => customerKhatas.find((k) => k.id === payNowKhataId) || null,
    [customerKhatas, payNowKhataId]
  );

  const breakdownKhata: KhataAccount | null = useMemo(
    () => customerKhatas.find((k) => k.id === breakdownKhataId) || null,
    [customerKhatas, breakdownKhataId]
  );

  const getPendingBillsForKhata = (khataId: string) =>
    ledgerEntries
      .filter((le) => le.ledgerId === khataId && !le.settled && le.creditAdded > 0)
      .slice()
      .reverse();

  if (!activeCustomer) return null;

  const cartLines: OrderItemLine[] = openMerchant
    ? Object.entries(cart)
        .filter(([, qty]) => qty > 0)
        .map(([itemId, qty]) => {
          const menuItem = openMerchant.menu.find((m) => m.id === itemId);
          if (menuItem) {
            return {
              itemId: menuItem.id,
              name: menuItem.name,
              unit: menuItem.unit,
              quantity: qty,
              unitPrice: menuItem.price,
              lineTotal: Number((qty * menuItem.price).toFixed(2)),
            };
          }
          const extra = voiceCustomItems[itemId];
          if (extra) {
            return {
              ...extra,
              quantity: qty,
              lineTotal: Number((qty * extra.unitPrice).toFixed(2)),
            };
          }
          return null;
        })
        .filter((x): x is OrderItemLine => x !== null)
    : [];

  const totalItemCount = cartLines.reduce((sum, l) => sum + Math.ceil(l.quantity), 0);

  const cartBill = openMerchant
    ? calculateSplitBillMinorUnits(
        cartLines,
        openMerchant.countryCode,
        openMerchant.currencyCode,
        checkoutMode === 'buy_once' ? 999999999 : 0
      )
    : null;

  const adjustCart = (itemId: string, delta: number) => {
    setCart((prev) => {
      const next = Math.max(0, Number(((prev[itemId] || 0) + delta).toFixed(2)));
      if (next <= 0) {
        const copy = { ...prev };
        delete copy[itemId];
        return copy;
      }
      return { ...prev, [itemId]: next };
    });
  };

  const applyVoiceOrderToCart = (
    text: string,
    langCode: string,
    englishHint?: string,
    audioPayload?: { base64Audio: string; audioMimeType: string }
  ) => {
    const trimmedText = text.trim();
    const hasAudio = Boolean(audioPayload?.base64Audio && audioPayload.base64Audio.length > 120);

    if (!openMerchant || (!trimmedText && !hasAudio)) {
      setParsedVoice(null);
      setVoiceParseAttempted(false);
      setInjectionAlert(null);
      return;
    }

    if (trimmedText) {
      const guard = detectPromptInjection(`${trimmedText} ${customerNote}`);
      if (guard.blocked) {
        setParsedVoice(null);
        setVoiceParseAttempted(false);
        setInjectionAlert(
          'Blocked unsafe command. Voice orders can only add store items and choose payment mode.'
        );
        recordSafetyEvent({
          merchantId: openMerchant.id,
          agentName: 'Fraud & Tamper Verifier',
          category: 'guardrail',
          status: 'blocked',
          title: 'Prompt Injection Blocked in Customer Voice Order',
          detail: `${guard.matchedRule} · Payload "${trimmedText.slice(0, 80)}" rejected.`,
        });
        return;
      }
    }

    setInjectionAlert(null);
    setVoiceLang(langCode);
    setVoiceParseAttempted(true);

    // Snapshot cart before this voice/text turn so both instant preview and async Gemini response
    // atomically merge ALL spoken items at once without wiping prior cart items or double-counting.
    const baseCartSnapshot: Record<string, number> = { ...cart };
    const baseExtrasSnapshot: Record<string, OrderItemLine> = { ...voiceCustomItems };

    const applyParsed = (parsed: ParsedCustomerVoiceOrder) => {
      setParsedVoice(parsed);
      if (parsed.items.length === 0) {
        return;
      }
      if (parsed.paymentModeExplicit) {
        setCheckoutMode(parsed.detectedCheckoutMode);
      }

      const aggregatedById: Record<string, OrderItemLine> = {};
      for (const line of parsed.items) {
        const menuMatch = openMerchant.menu.find((m) => m.id === line.itemId);
        if (menuMatch && menuMatch.stockQty <= 0) continue;
        const prev = aggregatedById[line.itemId];
        const nextQty = Number(((prev?.quantity || 0) + line.quantity).toFixed(2));
        aggregatedById[line.itemId] = {
          itemId: line.itemId,
          name: menuMatch ? menuMatch.name : line.name,
          unit: menuMatch ? menuMatch.unit : line.unit,
          quantity: nextQty,
          unitPrice: menuMatch ? menuMatch.price : line.unitPrice,
          lineTotal: Number((nextQty * (menuMatch ? menuMatch.price : line.unitPrice)).toFixed(2)),
        };
      }

      const matchedEntries = Object.values(aggregatedById);
      if (matchedEntries.length > 0) {
        const nextCart: Record<string, number> = { ...baseCartSnapshot };
        const nextExtras: Record<string, OrderItemLine> = { ...baseExtrasSnapshot };
        for (const entry of matchedEntries) {
          nextCart[entry.itemId] = entry.quantity;
          const menuMatch = openMerchant.menu.find((m) => m.id === entry.itemId);
          if (!menuMatch) {
            nextExtras[entry.itemId] = entry;
          }
        }
        setCart(nextCart);
        setVoiceCustomItems(nextExtras);
      }
    };

    if (trimmedText) {
      setDetectedLanguage(detectLanguageOffline(trimmedText, langCode));
      const romanizedPreview = romanizeNativeScriptToLatin(trimmedText);
      if (romanizedPreview) {
        setVoiceInput(romanizedPreview);
      }
      const instant = parseCustomerVoiceOrder(
        trimmedText,
        openMerchant.menu,
        openMerchant.countryCode,
        openMerchant.currencyCode,
        englishHint
      );
      applyParsed({
        ...instant,
        nativeTranscript: romanizedPreview || instant.nativeTranscript,
      });
    }

    const seq = ++parseSeqRef.current;
    setAiParsingBusy(true);
    void parseOrderWithGeminiOrFallback({
      utterance: trimmedText,
      base64Audio: hasAudio ? audioPayload?.base64Audio : undefined,
      audioMimeType: hasAudio ? audioPayload?.audioMimeType : undefined,
      customerLang: langCode,
      sellerLang: openMerchant.defaultLanguage,
      catalog: openMerchant.menu,
      countryCode: openMerchant.countryCode,
      currencyCode: openMerchant.currencyCode,
      customerNote: customerNote.trim() || undefined,
      knownEnglishHint: englishHint,
    }).then(async (enriched) => {
      if (parseSeqRef.current !== seq) return;

      // If audio was recorded without a browser transcript and direct multimodal parsing came back empty,
      // try dedicated Gemini audio transcription fallback as a safety net.
      if (
        hasAudio &&
        audioPayload &&
        enriched.items.length === 0 &&
        !enriched.romanizedNativeTranscript &&
        !enriched.heardTranscript &&
        !trimmedText
      ) {
        try {
          const fallbackTx = await transcribeAudioOrderWithGemini({
            base64Audio: audioPayload.base64Audio,
            mimeType: audioPayload.audioMimeType,
            customerLang: langCode,
          });
          if (parseSeqRef.current !== seq) return;
          if (fallbackTx.ok && fallbackTx.transcript) {
            const romanizedFallback = romanizeNativeScriptToLatin(fallbackTx.transcript);
            setVoiceInput(romanizedFallback);
            setDetectedLanguage(detectLanguageOffline(romanizedFallback, langCode));
            const fallbackParsed = parseCustomerVoiceOrder(
              romanizedFallback,
              openMerchant.menu,
              openMerchant.countryCode,
              openMerchant.currencyCode
            );
            setAiParsingBusy(false);
            setVoiceCaptureMode('idle');
            setAiEngineMode(fallbackTx.engine);
            setLastOrderEngine(fallbackTx.engine);
            setAiDiagnosticError(null);
            applyParsed({
              ...fallbackParsed,
              nativeTranscript: romanizedFallback,
            });
            return;
          }
        } catch {
          // fall through to standard result handling
        }
      }

      setAiParsingBusy(false);
      setVoiceCaptureMode('idle');
      setAiEngineMode(enriched.engine);
      setLastOrderEngine(enriched.engine);
      setAiDiagnosticError(enriched.aiError || null);
      if (enriched.detectedLanguage) {
        setDetectedLanguage(enriched.detectedLanguage);
      }
      if (enriched.injectionBlocked) {
        setParsedVoice(null);
        setVoiceParseAttempted(false);
        setInjectionAlert(enriched.injectionReason || 'Unsafe order instruction blocked.');
        return;
      }
      const romanizedDisplay = romanizeNativeScriptToLatin(
        (enriched.romanizedNativeTranscript || enriched.heardTranscript || '').trim()
      );
      if (romanizedDisplay) {
        setVoiceInput(romanizedDisplay);
      }
      applyParsed({
        ...enriched,
        nativeTranscript: romanizedDisplay || enriched.nativeTranscript,
      });
      setAiSellerSummary(enriched.sellerLanguageSummary || undefined);
      setAiSellerNote(enriched.translatedCustomerNote || undefined);
    });
  };

  const speakOrderPlacedOnce = (text: string, langCode: string) => {
    if (audioMuted) return;
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    try {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(text);
      utter.lang = getBcp47Locale(langCode);
      utter.rate = 0.98;
      window.speechSynthesis.speak(utter);
    } catch {
      // ignore synthesis restriction
    }
  };

  const releaseMediaStream = () => {
    stopAudioMonitor();
    if (recordingTimerRef.current !== null) {
      window.clearTimeout(recordingTimerRef.current);
      recordingTimerRef.current = null;
    }
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((track) => track.stop());
      mediaStreamRef.current = null;
    }
  };

  const finishVoiceCapture = (activeLang: string) => {
    if (isFinishingCaptureRef.current) return;
    isFinishingCaptureRef.current = true;

    if (recognitionRef.current) {
      try {
        recognitionRef.current.onend = null;
        recognitionRef.current.onerror = null;
        recognitionRef.current.stop();
      } catch {
        // ignore stop error
      }
      recognitionRef.current = null;
    }

    if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
      try {
        mediaRecorderRef.current.stop();
        return;
      } catch {
        // fall through to direct transcript parse
      }
    }

    releaseMediaStream();
    setVoiceCaptureMode('idle');
    isFinishingCaptureRef.current = false;

    const captured = speechTranscriptRef.current.trim();
    if (captured) {
      applyVoiceOrderToCart(captured, activeLang);
    }
  };

  const toggleMic = async () => {
    if (voiceCaptureMode === 'transcribing') return;

    // User tapped "Listening… Tap to Finish"
    if (voiceCaptureMode === 'listening') {
      finishVoiceCapture(voiceLang);
      return;
    }

    setMicNotice(null);
    setInjectionAlert(null);
    speechTranscriptRef.current = '';
    speechStartedRef.current = false;
    lastSpeechAtRef.current = 0;
    isFinishingCaptureRef.current = false;

    // 1. Direct user-gesture microphone unlock with noise suppression, echo cancellation, and auto gain
    let stream: MediaStream;
    try {
      if (!navigator.mediaDevices || typeof navigator.mediaDevices.getUserMedia !== 'function') {
        throw new DOMException(
          'MediaDevices.getUserMedia is not available in this browser.',
          'NotFoundError'
        );
      }
      stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      });
    } catch (err) {
      const errName =
        err instanceof DOMException || err instanceof Error ? err.name : 'MicrophoneError';
      const errMessage =
        err instanceof DOMException || err instanceof Error ? err.message : String(err);
      if (errName === 'NotAllowedError' || errName === 'PermissionDeniedError') {
        setMicNotice(
          `Microphone permission denied (${errName}): ${errMessage || 'Allow microphone access in your browser settings, or type your order below.'}`
        );
      } else if (errName === 'NotFoundError' || errName === 'DevicesNotFoundError') {
        setMicNotice(
          `No microphone found (${errName}): ${errMessage || 'Connect a microphone or type your order below.'}`
        );
      } else {
        setMicNotice(`Microphone error (${errName}): ${errMessage}`);
      }
      setVoiceCaptureMode('idle');
      window.requestAnimationFrame(() => voiceInputRef.current?.focus());
      return;
    }

    mediaStreamRef.current = stream;
    recordingChunksRef.current = [];
    setVoiceCaptureMode('listening');

    const activeVoiceLang = voiceLang;

    // 2. Start live Web Audio AnalyserNode for real-time voice-level bars + 4s post-speech silence auto-finish
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        const audioCtx = new AudioCtx();
        audioContextRef.current = audioCtx;
        const source = audioCtx.createMediaStreamSource(stream);
        const analyser = audioCtx.createAnalyser();
        analyser.fftSize = 256;
        analyser.smoothingTimeConstant = 0.72;
        source.connect(analyser);

        const freqData = new Uint8Array(analyser.frequencyBinCount);
        const timeData = new Uint8Array(analyser.fftSize);
        let lastUiUpdate = 0;

        const tickLevel = () => {
          if (!audioContextRef.current) return;

          analyser.getByteTimeDomainData(timeData);
          let sumSq = 0;
          for (let i = 0; i < timeData.length; i += 1) {
            const norm = (timeData[i] - 128) / 128;
            sumSq += norm * norm;
          }
          const rms = Math.sqrt(sumSq / timeData.length);
          const now = performance.now();

          // Detect speech activity above ambient noise floor
          if (rms > 0.032) {
            speechStartedRef.current = true;
            lastSpeechAtRef.current = now;
          }

          // Auto-finish after 5 seconds of silence once speech has started
          if (
            speechStartedRef.current &&
            lastSpeechAtRef.current > 0 &&
            now - lastSpeechAtRef.current >= 5000
          ) {
            finishVoiceCapture(activeVoiceLang);
            return;
          }

          if (now - lastUiUpdate >= 65) {
            lastUiUpdate = now;
            analyser.getByteFrequencyData(freqData);
            const bucketSize = Math.max(1, Math.floor(freqData.length / 10));
            const bars: number[] = [];
            for (let b = 0; b < 7; b += 1) {
              let peak = 0;
              const start = b * bucketSize + 1;
              for (let j = start; j < Math.min(freqData.length, start + bucketSize); j += 1) {
                if (freqData[j] > peak) peak = freqData[j];
              }
              const scaled = Math.min(1, Math.max(0.18, (peak / 210) * 1.15 + rms * 1.4));
              bars.push(Number(scaled.toFixed(2)));
            }
            setVoiceBarLevels(bars);
          }

          audioMonitorRafRef.current = window.requestAnimationFrame(tickLevel);
        };

        audioMonitorRafRef.current = window.requestAnimationFrame(tickLevel);
      }
    } catch {
      // Continue cleanly even if AudioContext is unavailable
    }

    // 3. Simultaneously record clean noise-suppressed audio with MediaRecorder for catalog-grounded Gemini multimodal parsing
    if (typeof MediaRecorder !== 'undefined') {
      try {
        const candidateMimes = [
          'audio/webm;codecs=opus',
          'audio/webm',
          'audio/mp4',
          'audio/ogg;codecs=opus',
        ];
        const chosenMime =
          candidateMimes.find((m) =>
            typeof MediaRecorder.isTypeSupported === 'function'
              ? MediaRecorder.isTypeSupported(m)
              : false
          ) || '';

        const recorder = chosenMime
          ? new MediaRecorder(stream, { mimeType: chosenMime })
          : new MediaRecorder(stream);

        mediaRecorderRef.current = recorder;

        recorder.ondataavailable = (ev) => {
          if (ev.data && ev.data.size > 0) {
            recordingChunksRef.current.push(ev.data);
          }
        };

        recorder.onstop = async () => {
          releaseMediaStream();
          mediaRecorderRef.current = null;
          isFinishingCaptureRef.current = false;

          if (recognitionRef.current) {
            try {
              recognitionRef.current.onend = null;
              recognitionRef.current.onerror = null;
              recognitionRef.current.stop();
            } catch {
              // ignore stop error
            }
            recognitionRef.current = null;
          }

          const chunks = recordingChunksRef.current;
          recordingChunksRef.current = [];
          const capturedSpeech = speechTranscriptRef.current.trim();

          if (chunks.length > 0) {
            const rawMime = chosenMime || recorder.mimeType || 'audio/webm';
            const cleanAudioMime = normalizeAudioMimeType(rawMime);
            const blob = new Blob(chunks, { type: cleanAudioMime });
            setVoiceCaptureMode('transcribing');
            try {
              const base64Audio = await blobToBase64(blob);
              applyVoiceOrderToCart(capturedSpeech, activeVoiceLang, undefined, {
                base64Audio,
                audioMimeType: cleanAudioMime,
              });
              return;
            } catch {
              setVoiceCaptureMode('idle');
              if (capturedSpeech) {
                applyVoiceOrderToCart(capturedSpeech, activeVoiceLang);
              }
              return;
            }
          }

          setVoiceCaptureMode('idle');
          if (capturedSpeech) {
            applyVoiceOrderToCart(capturedSpeech, activeVoiceLang);
          }
        };

        recorder.start(250);
        // Generous 25s ceiling so continuous listening never cuts off mid-sentence
        recordingTimerRef.current = window.setTimeout(() => {
          finishVoiceCapture(activeVoiceLang);
        }, 25000);
      } catch {
        mediaRecorderRef.current = null;
      }
    }

    // 4. Start continuous SpeechRecognition / webkitSpeechRecognition so live words stream into the input without cutting off on pauses
    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionInstance;
      webkitSpeechRecognition?: new () => SpeechRecognitionInstance;
    };
    const SpeechRec = win.SpeechRecognition || win.webkitSpeechRecognition;

    if (SpeechRec) {
      try {
        const rec = new SpeechRec();
        // NEVER hardcode 'en-US' — only hint a specific non-English BCP-47 locale when selected;
        // otherwise leave rec.lang unset so live preview doesn't force English-only recognition.
        if (activeVoiceLang && activeVoiceLang !== 'auto' && activeVoiceLang !== 'en') {
          rec.lang = getBcp47Locale(activeVoiceLang);
        }
        rec.interimResults = true;
        rec.continuous = true;
        rec.maxAlternatives = 1;

        rec.onresult = (event) => {
          let interim = '';
          let finalChunk = '';
          for (let i = 0; i < event.results.length; i += 1) {
            const resItem = event.results[i];
            const textPiece = resItem?.[0]?.transcript || '';
            if (resItem?.isFinal) {
              finalChunk += `${textPiece} `;
            } else {
              interim += `${textPiece} `;
            }
          }
          const combined = `${finalChunk}${interim}`.trim();
          if (combined) {
            speechTranscriptRef.current = combined;
            speechStartedRef.current = true;
            lastSpeechAtRef.current = performance.now();
            setVoiceInput(romanizeNativeScriptToLatin(combined));
            setMicNotice(null);
          }
        };

        // SpeechRecognition is visual preview ONLY: catch errors/end silently and NEVER stop active MediaRecorder
        rec.onerror = () => {
          recognitionRef.current = null;
        };

        rec.onend = () => {
          recognitionRef.current = null;
          // Only finalize via SpeechRecognition if MediaRecorder is not actively recording
          if (!mediaRecorderRef.current || mediaRecorderRef.current.state !== 'recording') {
            if (!isFinishingCaptureRef.current && speechTranscriptRef.current.trim()) {
              finishVoiceCapture(activeVoiceLang);
            }
          }
        };

        recognitionRef.current = rec;
        rec.start();
      } catch {
        recognitionRef.current = null;
      }
    }
  };

  const handlePlaceOrder = () => {
    if (!openMerchant || cartLines.length === 0) return;

    const noteGuard = detectPromptInjection(customerNote);
    if (noteGuard.blocked) {
      setInjectionAlert('Remove unsafe instructions from your note to place the order.');
      return;
    }

    const unitNotes = parsedVoice
      ? parsedVoice.colloquialMatches.map((m) => `${m.phrase} = ${m.standardMetricLabel}`)
      : undefined;

    const effectiveOrderLang =
      voiceLang === 'auto' ? activeCustomer.preferredLanguage || 'en' : voiceLang;
    const resolvedDetectedLang =
      detectedLanguage ||
      (parsedVoice?.nativeTranscript
        ? detectLanguageOffline(parsedVoice.nativeTranscript, effectiveOrderLang)
        : getLanguageByCode(effectiveOrderLang).englishName);

    const created = placeCustomerOrder({
      merchantId: openMerchant.id,
      items: cartLines.map((line) => ({
        ...line,
        englishName: line.englishName || line.name,
      })),
      checkoutMode,
      paymentRail: selectedRail,
      orderLanguage: effectiveOrderLang,
      detectedLanguage: resolvedDetectedLang,
      voiceTranscriptNative: parsedVoice?.nativeTranscript || undefined,
      voiceTranscriptEnglish: parsedVoice?.englishTranslation || undefined,
      colloquialUnitNotes: unitNotes && unitNotes.length > 0 ? unitNotes : undefined,
      customerNote: customerNote.trim() || undefined,
      aiTranslatedSummary: aiSellerSummary,
      aiTranslatedNote: aiSellerNote,
      aiEngineUsed: lastOrderEngine || aiEngineMode,
      placedVia: parsedVoice ? 'voice' : 'catalog',
    });

    if (created) {
      const spoken = buildOrderPlacedSpeech(effectiveOrderLang, {
        storeName: openMerchant.storeName,
        itemCount: cartLines.length,
        total: formatCurrency(created.total, created.currencyCode),
      });
      speakOrderPlacedOnce(spoken, effectiveOrderLang);

      setCheckoutOpen(false);
      setOpenMerchantId(null);
      setCart({});
      setVoiceCustomItems({});
      setParsedVoice(null);
      setDetectedLanguage(null);
      setAiDiagnosticError(null);
      setCustomerNote('');
      setActiveTab('orders_khata');
    }
  };

  const openPayNow = (khata: KhataAccount) => {
    setPayNowKhataId(khata.id);
    setPayNowAmount(String(khata.balance));
    setPayNowMethod('upi');
  };

  const handleSubmitPayNow = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!payNowKhata) return;
    const amt = parseFloat(payNowAmount);
    if (isNaN(amt) || amt <= 0) return;

    if (payNowMethod === 'cash') {
      requestCashSettlementAtShop(payNowKhata.id, amt);
      setToastMsg(
        `Cash payment of ${formatCurrency(Math.min(amt, payNowKhata.balance), payNowKhata.currencyCode)} requested at ${payNowKhata.merchantName}.`
      );
      setPayNowKhataId(null);
      return;
    }

    const railMap: Record<'upi' | 'net_banking' | 'card', AutopayRailId> = {
      upi: 'upi_autopay',
      net_banking: 'net_banking_enach',
      card: 'digital_card',
    };
    const res = await payKhataDigitally(payNowKhata.id, amt, railMap[payNowMethod]);
    if (res.ok) {
      setToastMsg(
        res.remaining === 0
          ? `Paid in full! Scheduled Autopay cancelled so you will not be charged again.`
          : `Paid ${formatCurrency(amt, payNowKhata.currencyCode)}. Remaining Autopay adjusted to ${formatCurrency(res.remaining, payNowKhata.currencyCode)}.`
      );
      setPayNowKhataId(null);
    }
  };

  const handleSaveCustomerSettings = (e: React.FormEvent) => {
    e.preventDefault();
    const matchedCity = CITY_PRESETS.find(
      (c) =>
        c.city.toLowerCase() === locCity.trim().toLowerCase() || c.countryCode === locCountry
    );
    const countryProfile = getCountryProfile(locCountry);
    updateCustomerProfile(activeCustomer.id, {
      neighborhood: locNeighborhood.trim() || activeCustomer.neighborhood,
      city: locCity.trim() || matchedCity?.city || activeCustomer.city,
      cityId: matchedCity?.id || activeCustomer.cityId,
      countryCode: locCountry,
      preferredCurrency: locCurrency,
      preferredLanguage: locSpeakingLang,
      defaultAutopayRail: countryProfile.autopayRails[0] || 'upi_autopay',
    });
    setVoiceLang(locSpeakingLang);
    setCustomerLocationModalOpen(false);
  };

  const activeOrderStep = latestActiveOrder
    ? latestActiveOrder.status === 'received'
      ? 0
      : latestActiveOrder.status === 'accepted'
        ? 1
        : 2
    : -1;

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-[#F8FAFC] pb-24">
      {/* 2 Large, Clear Customer Tabs */}
      <div className="border-b border-slate-200 bg-white">
        <div className="mx-auto grid max-w-5xl grid-cols-2 px-4 sm:px-6">
          <button
            type="button"
            onClick={() => {
              setActiveTab('shop');
              setOpenMerchantId(null);
            }}
            className={`flex items-center justify-center gap-2 border-b-2 py-4 text-sm sm:text-base font-semibold transition-colors whitespace-nowrap ${
              activeTab === 'shop'
                ? 'border-blue-600 text-blue-600'
                : 'border-transparent text-slate-500 hover:text-slate-900'
            }`}
          >
            <Store className="h-4 w-4 shrink-0" />
            <span>Shop Nearby</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setActiveTab('orders_khata');
              setOpenMerchantId(null);
            }}
            className={`flex items-center justify-center gap-2 border-b-2 py-4 text-sm sm:text-base font-semibold transition-colors whitespace-nowrap ${
              activeTab === 'orders_khata'
                ? 'border-blue-600 text-blue-600'
                : 'border-transparent text-slate-500 hover:text-slate-900'
            }`}
          >
            <Wallet className="h-4 w-4 shrink-0" />
            <span>My Orders &amp; Ledger</span>
          </button>
        </div>
      </div>

      <main className="mx-auto max-w-5xl px-4 py-6 sm:px-6 sm:py-8">
        {/* ================================================================ */}
        {/* TAB 1: SHOP NEARBY (STORE GRID OR OPEN STOREFRONT)               */}
        {/* ================================================================ */}
        {activeTab === 'shop' && !openMerchant && (
          <div className="space-y-6">
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-slate-900">
                Nearby Stores in {activeCustomer.city}
              </h1>
              <p className="mt-1 text-sm text-slate-500">
                Choose a shop to speak or tap your order and pick up with a 4-digit PIN.
              </p>
            </div>

            {/* Clean 2-Column Store Grid */}
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              {nearbyStores.map((store) => (
                <div
                  key={store.id}
                  className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm flex flex-col"
                >
                  <div className="h-48 w-full overflow-hidden bg-slate-100">
                    <StorefrontImage
                      src={store.storefrontPhotoUrl}
                      alt={store.storeName}
                      storeName={store.storeName}
                      category={store.category}
                      className="h-full w-full object-cover"
                    />
                  </div>
                  <div className="flex flex-1 items-center justify-between gap-4 p-5">
                    <div className="min-w-0">
                      <h2 className="truncate text-lg font-bold text-slate-900">
                        {store.storeName}
                      </h2>
                      <p className="mt-0.5 text-sm text-slate-500">
                        {CATEGORY_LABELS[store.category]} · {store.neighborhood}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setOpenMerchantId(store.id)}
                      className="shrink-0 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-800 transition-colors"
                    >
                      Open Store
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* INSIDE AN OPEN STORE */}
        {activeTab === 'shop' && openMerchant && (
          <div className="space-y-6">
            {/* Simple Back Header */}
            <div className="flex items-center justify-between gap-4">
              <button
                type="button"
                onClick={() => setOpenMerchantId(null)}
                className="inline-flex items-center gap-2 text-sm font-semibold text-slate-700 hover:text-slate-900"
              >
                <ArrowLeft className="h-4 w-4" />
                <span>All Stores</span>
              </button>
              <span className="text-sm text-slate-500">
                {CATEGORY_LABELS[openMerchant.category]} · {openMerchant.neighborhood}
              </span>
            </div>

            {/* Store Banner */}
            <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
              <div className="relative h-44 w-full bg-slate-100">
                <StorefrontImage
                  src={openMerchant.storefrontPhotoUrl}
                  alt={openMerchant.storeName}
                  storeName={openMerchant.storeName}
                  category={openMerchant.category}
                  className="h-full w-full object-cover"
                />
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-950/80 via-slate-950/35 to-transparent px-6 pb-4 pt-12 text-white">
                  <h1 className="text-2xl font-bold">{openMerchant.storeName}</h1>
                  <p className="text-sm text-slate-200">
                    {openMerchant.neighborhood}, {openMerchant.city}
                  </p>
                </div>
              </div>
            </div>

            {/* ONE Prominent "Speak Your Order" Card */}
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-lg font-bold text-slate-900">Speak Your Order</h2>
                  <p className="text-sm text-slate-500">
                    {voiceLang === 'auto'
                      ? 'Speak or type in any language — we auto-detect and translate for the shopkeeper.'
                      : `Speak or type in ${getLanguageByCode(voiceLang).englishName} + English (or any language) — we translate for the shopkeeper.`}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <select
                    value={voiceLang}
                    onChange={(e) => setVoiceLang(e.target.value)}
                    aria-label="Speaking language"
                    className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-800"
                  >
                    <option value="auto">Auto-Detect (Any Language)</option>
                    {LANGUAGES.map((l) => (
                      <option key={l.code} value={l.code}>
                        {l.englishName} ({l.nativeName})
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={toggleAudioMuted}
                    aria-label={audioMuted ? 'Unmute confirmation voice' : 'Mute confirmation voice'}
                    title={audioMuted ? 'Voice confirmation muted' : 'Voice confirmation on'}
                    className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                  >
                    {audioMuted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <div className="space-y-3">
                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      void toggleMic();
                    }}
                    disabled={voiceCaptureMode === 'transcribing'}
                    className={`inline-flex shrink-0 items-center justify-center gap-2.5 rounded-xl px-5 py-3 text-sm font-semibold text-white transition-colors ${
                      voiceCaptureMode === 'transcribing'
                        ? 'bg-slate-400 cursor-wait'
                        : isListening
                          ? 'bg-rose-600 hover:bg-rose-700'
                          : 'bg-blue-600 hover:bg-blue-700'
                    }`}
                  >
                    {isListening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
                    <span>
                      {voiceCaptureMode === 'transcribing'
                        ? 'Detecting & Matching…'
                        : isListening
                          ? 'Listening… Tap to Finish'
                          : 'Speak Order'}
                    </span>
                    {isListening && (
                      <span
                        aria-hidden="true"
                        className="ml-1 inline-flex h-4 items-center gap-0.5"
                      >
                        {voiceBarLevels.map((lvl, idx) => (
                          <span
                            key={idx}
                            className="w-0.5 rounded-full bg-white/95 transition-all duration-75"
                            style={{ height: `${Math.round(4 + lvl * 12)}px` }}
                          />
                        ))}
                      </span>
                    )}
                  </button>
                  <span className="inline-flex items-center rounded-lg border border-blue-200 bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-700">
                    {voiceLang === 'auto'
                      ? 'Auto-Detect · Any Language'
                      : `${getLanguageByCode(voiceLang).englishName} + English`}
                  </span>
                  {detectedLanguage && (
                    <span className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-800">
                      <Languages className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
                      <span>Detected: {detectedLanguage}</span>
                    </span>
                  )}
                  {isListening && (
                    <span className="text-xs font-medium text-slate-500">
                      Noise-filtered · auto-finishes after 5s pause
                    </span>
                  )}
                </div>

                <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                  <div className="relative flex-1">
                    <input
                      ref={voiceInputRef}
                      type="text"
                      value={voiceInput}
                      onChange={(e) => {
                        setVoiceInput(e.target.value);
                        if (!e.target.value.trim()) {
                          setVoiceParseAttempted(false);
                          setParsedVoice(null);
                          setDetectedLanguage(null);
                          setAiDiagnosticError(null);
                        }
                        if (micNotice) setMicNotice(null);
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          applyVoiceOrderToCart(voiceInput, voiceLang);
                        }
                      }}
                      placeholder="Speak or type in any language + English, e.g. '2 kg atta aur 1 pav paneer add karo'..."
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:outline-none"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => applyVoiceOrderToCart(voiceInput, voiceLang)}
                    disabled={aiParsingBusy || !voiceInput.trim()}
                    className="shrink-0 rounded-xl bg-slate-900 px-5 py-3 text-sm font-semibold text-white hover:bg-slate-800 disabled:bg-slate-300 disabled:cursor-not-allowed transition-colors"
                  >
                    {aiParsingBusy ? 'Matching…' : 'Add to Cart'}
                  </button>
                </div>
              </div>

              {/* Instant "Heard & Matched" Confirmation Strip */}
              {parsedVoice && parsedVoice.items.length > 0 && !injectionAlert && (
                <div className="rounded-xl border border-emerald-200 bg-emerald-50/75 px-4 py-3 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-800">
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                      <span>
                        {parsedVoice.items.length > 1
                          ? `Added ${parsedVoice.items.length} items to cart`
                          : 'Voice order added to cart'}
                      </span>
                    </div>
                    <span className="rounded-md border border-emerald-200 bg-white px-2 py-0.5 text-[11px] font-semibold text-emerald-700">
                      {checkoutMode === 'buy_once'
                        ? 'Buy Once · Pay Now'
                        : checkoutMode === 'ledger_biweekly'
                          ? 'Biweekly Ledger'
                          : 'Weekly Ledger'}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-xs font-semibold text-slate-600">Matched to Cart:</span>
                    {parsedVoice.items.map((line) => (
                      <span
                        key={line.itemId}
                        className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-900 shadow-2xs"
                      >
                        <span className="num-tabular text-emerald-700">{line.quantity}×</span>
                        <span>{line.name}</span>
                        {line.colloquialMatched && (
                          <span className="text-[11px] font-normal text-slate-500">
                            ({line.colloquialMatched})
                          </span>
                        )}
                      </span>
                    ))}
                  </div>
                  {parsedVoice.englishTranslation &&
                    parsedVoice.englishTranslation !== 'No store catalog items matched yet' &&
                    parsedVoice.englishTranslation.toLowerCase() !== voiceInput.trim().toLowerCase() && (
                      <div className="text-[11px] text-slate-600">
                        <span className="font-semibold text-slate-700">English:</span>{' '}
                        {parsedVoice.englishTranslation}
                      </div>
                    )}
                </div>
              )}

              {/* Helpful Store-Item Hint When Nothing Matched */}
              {voiceParseAttempted &&
                !aiParsingBusy &&
                !isListening &&
                voiceCaptureMode !== 'transcribing' &&
                !injectionAlert &&
                (!parsedVoice || parsedVoice.items.length === 0) && (
                  <div className="rounded-xl border border-amber-200 bg-amber-50/80 px-4 py-3 text-xs text-slate-700">
                    <span className="font-semibold text-amber-900">No items matched from this store yet.</span>{' '}
                    Try saying or typing items available here like{' '}
                    <span className="font-semibold text-slate-900">
                      {openMerchant.menu
                        .filter((m) => m.stockQty > 0)
                        .slice(0, 3)
                        .map((m) => `"${m.name}"`)
                        .join(', ')}
                    </span>
                    .
                  </div>
                )}

              {aiDiagnosticError && (
                <div className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-medium text-rose-700">
                  <AlertTriangle className="h-4 w-4 shrink-0 text-rose-600" />
                  <span>{aiDiagnosticError}</span>
                </div>
              )}
              {micNotice && (
                <div className="rounded-xl border border-blue-100 bg-blue-50/70 px-4 py-2.5 text-xs text-slate-700">
                  {micNotice}
                </div>
              )}
              {injectionAlert && (
                <div className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-medium text-rose-700">
                  <AlertTriangle className="h-4 w-4 shrink-0" />
                  <span>{injectionAlert}</span>
                </div>
              )}
            </div>

            {/* Clean List of Store Items with Large + / - Buttons */}
            <div className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
              <div className="border-b border-slate-100 px-6 py-4">
                <h2 className="text-base font-bold text-slate-900">Store Menu</h2>
              </div>

              <div className="divide-y divide-slate-100">
                {openMerchant.menu.map((item) => {
                  const qty = cart[item.id] || 0;
                  const outOfStock = item.stockQty <= 0;
                  return (
                    <div
                      key={item.id}
                      className="flex items-center justify-between gap-4 px-6 py-4"
                    >
                      <div className="min-w-0">
                        <div
                          className={`text-base font-semibold ${
                            outOfStock ? 'text-slate-400 line-through' : 'text-slate-900'
                          }`}
                        >
                          {item.name}
                        </div>
                        <div className="mt-0.5 text-sm text-slate-500">
                          {item.unit} ·{' '}
                          <span className="num-tabular font-semibold text-slate-900">
                            {formatCurrency(item.price, openMerchant.currencyCode)}
                          </span>
                          {outOfStock && (
                            <span className="ml-2 text-xs font-semibold text-rose-600">
                              Out of stock
                            </span>
                          )}
                        </div>
                      </div>

                      {outOfStock ? (
                        <span className="text-xs font-semibold text-slate-400">Unavailable</span>
                      ) : qty === 0 ? (
                        <button
                          type="button"
                          onClick={() => adjustCart(item.id, 1)}
                          className="inline-flex h-11 items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-5 text-sm font-semibold text-slate-900 hover:border-blue-500 hover:text-blue-600 transition-colors"
                        >
                          <Plus className="h-4 w-4" />
                          <span>Add</span>
                        </button>
                      ) : (
                        <div className="inline-flex h-11 items-center rounded-xl bg-slate-900 text-white overflow-hidden">
                          <button
                            type="button"
                            onClick={() => adjustCart(item.id, -1)}
                            aria-label={`Remove ${item.name}`}
                            className="flex h-full w-11 items-center justify-center hover:bg-slate-800"
                          >
                            <Minus className="h-4 w-4" />
                          </button>
                          <span className="min-w-[2.5rem] text-center num-tabular text-sm font-bold">
                            {qty}
                          </span>
                          <button
                            type="button"
                            onClick={() => adjustCart(item.id, 1)}
                            aria-label={`Add more ${item.name}`}
                            className="flex h-full w-11 items-center justify-center hover:bg-slate-800"
                          >
                            <Plus className="h-4 w-4" />
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* ================================================================ */}
        {/* TAB 2: MY ORDERS & KHATA                                         */}
        {/* ================================================================ */}
        {activeTab === 'orders_khata' && (
          <div className="space-y-8">
            {toastMsg && (
              <div className="flex items-center justify-between gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 px-5 py-4 text-sm font-medium text-emerald-900">
                <div className="flex items-center gap-2.5">
                  <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />
                  <span>{toastMsg}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setToastMsg(null)}
                  className="text-emerald-700 hover:text-emerald-900"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            )}

            {/* TOP CARD: LATEST ACTIVE ORDER */}
            <section className="space-y-3">
              <h2 className="text-lg font-bold text-slate-900">Active Order</h2>

              {!latestActiveOrder ? (
                <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
                  <ShoppingBag className="mx-auto h-9 w-9 text-slate-300" />
                  <p className="mt-2 text-base font-semibold text-slate-900">No active orders</p>
                  <p className="mt-1 text-sm text-slate-500">
                    Browse nearby stores to place a voice or menu order.
                  </p>
                  <button
                    type="button"
                    onClick={() => setActiveTab('shop')}
                    className="mt-4 rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-slate-800"
                  >
                    Shop Nearby
                  </button>
                </div>
              ) : (
                <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-6">
                  {/* Store & Total */}
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div>
                      <h3 className="text-xl font-bold text-slate-900">
                        {latestActiveOrder.merchantName}
                      </h3>
                      <p className="mt-0.5 text-sm text-slate-500">
                        {latestActiveOrder.checkoutMode === 'buy_once'
                          ? 'Buy Once'
                          : latestActiveOrder.checkoutMode === 'ledger_biweekly'
                            ? 'Biweekly Ledger'
                            : 'Weekly Ledger'}{' '}
                        · {latestActiveOrder.items.length} item
                        {latestActiveOrder.items.length === 1 ? '' : 's'}
                      </p>
                    </div>
                    <div className="text-right">
                      <div className="num-tabular text-2xl font-bold text-slate-900">
                        {formatCurrency(latestActiveOrder.total, latestActiveOrder.currencyCode)}
                      </div>
                      <div className="text-xs text-slate-500">Charged at pickup</div>
                    </div>
                  </div>

                  {/* 3 Simple Steps */}
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                    {[
                      {
                        idx: 0,
                        label: 'Waiting for Seller',
                        sub:
                          activeOrderStep === 0
                            ? 'Awaiting confirmation'
                            : 'Confirmed by seller',
                      },
                      {
                        idx: 1,
                        label:
                          latestActiveOrder.status === 'accepted'
                            ? `Preparing (${formatTimer(latestActiveOrder.prepSecondsRemaining)})`
                            : 'Preparing',
                        sub:
                          latestActiveOrder.status === 'accepted'
                            ? 'Countdown running'
                            : activeOrderStep > 1
                              ? 'Packed & ready'
                              : 'Starts after confirm',
                      },
                      {
                        idx: 2,
                        label: 'Ready for Pickup',
                        sub:
                          latestActiveOrder.status === 'ready_for_pickup'
                            ? 'Show PIN at counter'
                            : 'Waiting for prep',
                      },
                    ].map((step) => {
                      const done = activeOrderStep > step.idx;
                      const current = activeOrderStep === step.idx;
                      return (
                        <div
                          key={step.idx}
                          className={`rounded-xl border p-4 ${
                            done
                              ? 'border-emerald-200 bg-emerald-50/70'
                              : current
                                ? 'border-blue-300 bg-blue-50/60'
                                : 'border-slate-200 bg-slate-50/60'
                          }`}
                        >
                          <div className="flex items-center gap-2">
                            <span
                              className={`flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold ${
                                done
                                  ? 'bg-emerald-600 text-white'
                                  : current
                                    ? 'bg-blue-600 text-white'
                                    : 'bg-slate-200 text-slate-600'
                              }`}
                            >
                              {step.idx + 1}
                            </span>
                            <span className="text-sm font-bold text-slate-900">{step.label}</span>
                          </div>
                          <p className="mt-1.5 pl-8 text-xs text-slate-600">{step.sub}</p>
                        </div>
                      );
                    })}
                  </div>

                  {/* Giant, Easy-to-Read 4-Digit Pickup PIN Box */}
                  <div className="flex flex-col items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-slate-50 px-6 py-5 sm:flex-row">
                    <div>
                      <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
                        <KeyRound className="h-4 w-4 text-blue-600" />
                        <span>4-Digit Pickup PIN</span>
                      </div>
                      <p className="mt-1 text-xs text-slate-500">
                        {latestActiveOrder.pickupPin
                          ? 'Tell this code to the shopkeeper when collecting your order.'
                          : 'Your PIN will appear automatically once the seller confirms.'}
                      </p>
                      {latestActiveOrder.status === 'accepted' && (
                        <button
                          type="button"
                          onClick={() => fastForwardOrderPrep(latestActiveOrder.id)}
                          className="mt-2 text-xs font-semibold text-blue-600 hover:underline"
                        >
                          Demo: Fast-Forward Timer
                        </button>
                      )}
                    </div>

                    <div className="rounded-2xl border-2 border-slate-900 bg-white px-7 py-3 text-center">
                      <div className="num-tabular text-4xl font-extrabold tracking-[0.22em] text-slate-900">
                        {latestActiveOrder.pickupPin || '— — — —'}
                      </div>
                    </div>
                  </div>

                  {/* Clean Item List */}
                  <div className="divide-y divide-slate-100 border-t border-slate-100 pt-2">
                    {latestActiveOrder.items.map((line) => (
                      <div
                        key={line.itemId}
                        className="flex items-center justify-between py-2 text-sm text-slate-700"
                      >
                        <span>
                          <strong className="num-tabular text-slate-900">{line.quantity}×</strong>{' '}
                          {line.name} ({line.unit})
                        </span>
                        <span className="num-tabular font-semibold text-slate-900">
                          {formatCurrency(line.lineTotal, latestActiveOrder.currencyCode)}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </section>

            {/* BOTTOM SECTION: MY LEDGER & BILLS */}
            <section className="space-y-4">
              <div className="flex flex-wrap items-end justify-between gap-2">
                <div>
                  <h2 className="text-lg font-bold text-slate-900">My Ledger &amp; Bills</h2>
                  <p className="text-xs text-slate-500">
                    Tap any store card to view all itemized pending bills and settle directly.
                  </p>
                </div>
              </div>

              {customerKhatas.length === 0 ? (
                <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
                  No active Ledger accounts yet.
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                  {customerKhatas.map((khata) => {
                    const notice = customerNotices.find((n) => n.khataId === khata.id);
                    const hasBalance = khata.balance > 0;
                    const pendingBills = getPendingBillsForKhata(khata.id);
                    const pendingCount = hasBalance ? pendingBills.length : 0;
                    const localizedNotice = notice
                      ? buildPreDebitNoticeDual(notice.customerLanguage || language, {
                          khataId: notice.khataId,
                          storeName: notice.merchantName,
                          standingBalance: formatCurrency(
                            notice.standingBalance,
                            notice.currencyCode
                          ),
                          pendingOrderCount: notice.pendingOrderCount,
                          debitDate: notice.debitDate,
                          autopayRail: AUTOPAY_RAIL_META[notice.autopayRail].shortLabel,
                        })
                      : null;

                    return (
                      <div
                        key={khata.id}
                        role="button"
                        tabIndex={0}
                        onClick={() => setBreakdownKhataId(khata.id)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            setBreakdownKhataId(khata.id);
                          }
                        }}
                        className="group cursor-pointer rounded-2xl border border-slate-200 bg-white p-6 shadow-sm flex flex-col justify-between gap-5 transition-all hover:border-blue-400 hover:shadow-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                      >
                        <div className="space-y-4">
                          <div className="flex items-start justify-between gap-3">
                            <div className="min-w-0">
                              <h3 className="truncate text-base font-bold text-slate-900 group-hover:text-blue-700 transition-colors">
                                {khata.merchantName}
                              </h3>
                              <p className="mt-0.5 text-xs text-slate-500 capitalize">
                                {khata.id} · {khata.cycle} Ledger
                              </p>
                              <div className="mt-2">
                                <span
                                  className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                                    pendingCount > 0
                                      ? 'border-blue-200 bg-blue-50 text-blue-700'
                                      : 'border-emerald-200 bg-emerald-50 text-emerald-700'
                                  }`}
                                >
                                  <span className="num-tabular">
                                    {pendingCount} Pending Bill{pendingCount === 1 ? '' : 's'}
                                  </span>
                                  <ChevronRight className="h-3.5 w-3.5" />
                                </span>
                              </div>
                            </div>
                            <div className="text-right shrink-0">
                              <div className="num-tabular text-3xl font-bold text-slate-900">
                                {formatCurrency(khata.balance, khata.currencyCode)}
                              </div>
                              <div className="mt-0.5 text-xs text-slate-500">
                                {hasBalance
                                  ? `Auto-debits on ${khata.nextDebitDate}`
                                  : 'Paid in full'}
                              </div>
                            </div>
                          </div>

                          {/* 3-Day Pre-Debit Reminder Banner (if active) */}
                          {notice && hasBalance && (
                            <div
                              onClick={(e) => e.stopPropagation()}
                              className="rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-900 space-y-1.5"
                            >
                              <div className="flex items-center gap-1.5 font-bold text-amber-800">
                                <BellRing className="h-3.5 w-3.5 shrink-0" />
                                <span>3-Day Autopay Reminder</span>
                              </div>
                              <p className="leading-relaxed">
                                {notice.localizedNoticeNative || localizedNotice?.native}
                              </p>
                              {notice.customMessageNative && (
                                <p className="border-t border-amber-200/80 pt-1.5 font-semibold text-slate-900">
                                  Shop note: “{notice.customMessageNative}”
                                </p>
                              )}
                              {notice.status === 'scheduled' && (
                                <div className="pt-1 flex items-center gap-3">
                                  <button
                                    type="button"
                                    onClick={() => void respondToPreDebitNotice(notice.id, 'approve')}
                                    className="font-semibold text-emerald-700 hover:underline"
                                  >
                                    Keep Autopay
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => void respondToPreDebitNotice(notice.id, 'dispute')}
                                    className="font-semibold text-rose-700 hover:underline"
                                  >
                                    Report issue
                                  </button>
                                </div>
                              )}
                            </div>
                          )}

                          {/* Pending Cash-at-Shop Notice */}
                          {khata.pendingCashRequest && (
                            <div className="flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50/70 px-3.5 py-2.5 text-xs font-medium text-amber-900">
                              <Banknote className="h-4 w-4 shrink-0 text-amber-700" />
                              <span>
                                Cash payment of{' '}
                                <strong className="num-tabular">
                                  {formatCurrency(
                                    khata.pendingCashRequest.amount,
                                    khata.currencyCode
                                  )}
                                </strong>{' '}
                                waiting for seller confirmation at shop.
                              </span>
                            </div>
                          )}
                        </div>

                        {hasBalance && (
                          <div
                            onClick={(e) => e.stopPropagation()}
                            className="space-y-2"
                          >
                            <button
                              type="button"
                              onClick={() => openPayNow(khata)}
                              className="w-full rounded-xl bg-slate-900 py-3 text-sm font-semibold text-white hover:bg-slate-800 transition-colors"
                            >
                              Pay Now
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                void simulateDueDateAutopay(khata.id).then((res) => {
                                  if (res.ok) setToastMsg(res.message);
                                })
                              }
                              className="w-full text-center text-xs font-medium text-slate-500 hover:text-blue-600"
                            >
                              Demo: Simulate Due Date Autopay ({AUTOPAY_RAIL_META[khata.autopayRail].shortLabel})
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </section>

            {/* COLLAPSIBLE PAST ORDERS TOGGLE */}
            {pastOrders.length > 0 && (
              <section className="border-t border-slate-200 pt-4">
                <button
                  type="button"
                  onClick={() => setShowPastOrders((v) => !v)}
                  className="inline-flex items-center gap-2 text-sm font-semibold text-slate-600 hover:text-slate-900"
                >
                  <span>View Past Orders ({pastOrders.length})</span>
                  {showPastOrders ? (
                    <ChevronUp className="h-4 w-4" />
                  ) : (
                    <ChevronDown className="h-4 w-4" />
                  )}
                </button>

                {showPastOrders && (
                  <div className="mt-4 space-y-3">
                    {pastOrders.map((order) => (
                      <div
                        key={order.id}
                        className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white px-5 py-4"
                      >
                        <div>
                          <div className="text-sm font-bold text-slate-900">
                            {order.merchantName}
                          </div>
                          <div className="mt-0.5 text-xs text-slate-500">
                            {order.items.map((i) => `${i.quantity}× ${i.name}`).join(', ')}
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="num-tabular text-sm font-bold text-slate-900">
                            {formatCurrency(order.total, order.currencyCode)}
                          </div>
                          <div className="text-xs text-emerald-700 font-medium">
                            Completed · PIN {order.pickupPin}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            )}
          </div>
        )}
      </main>

      {/* SIMPLE STICKY BOTTOM CART BAR (INSIDE OPEN STORE) */}
      {activeTab === 'shop' && openMerchant && cartLines.length > 0 && cartBill && (
        <div className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-200 bg-white/95 backdrop-blur-xs px-4 py-3 shadow-lg">
          <div className="mx-auto max-w-5xl">
            <button
              type="button"
              onClick={() => setCheckoutOpen(true)}
              className="flex w-full items-center justify-between rounded-xl bg-blue-600 px-6 py-3.5 text-sm sm:text-base font-semibold text-white hover:bg-blue-700 transition-colors"
            >
              <span>
                View Cart ({totalItemCount} item{totalItemCount === 1 ? '' : 's'})
              </span>
              <span className="num-tabular font-bold">
                {formatCurrency(cartBill.grandTotal, openMerchant.currencyCode)}
              </span>
            </button>
          </div>
        </div>
      )}

      {/* SINGLE-SCREEN CHECKOUT MODAL */}
      {checkoutOpen && openMerchant && cartBill && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/40 p-0 sm:p-4"
          onClick={() => setCheckoutOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-t-2xl sm:rounded-2xl border border-slate-200 bg-white p-6 shadow-xl space-y-5"
          >
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-lg font-bold text-slate-900">Checkout</h2>
                <p className="text-xs text-slate-500">{openMerchant.storeName}</p>
              </div>
              <button
                type="button"
                onClick={() => setCheckoutOpen(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Cart Items */}
            <div className="divide-y divide-slate-100 rounded-xl border border-slate-200 px-4">
              {cartLines.map((line) => (
                <div
                  key={line.itemId}
                  className="flex items-center justify-between py-3 text-sm"
                >
                  <span className="text-slate-800">
                    <strong className="num-tabular">{line.quantity}×</strong> {line.name}
                  </span>
                  <span className="num-tabular font-semibold text-slate-900">
                    {formatCurrency(line.lineTotal, openMerchant.currencyCode)}
                  </span>
                </div>
              ))}
              <div className="flex items-center justify-between py-3 text-xs text-slate-500">
                <span>{cartBill.taxLabel}</span>
                <span className="num-tabular">
                  {formatCurrency(cartBill.taxAmount, openMerchant.currencyCode)}
                </span>
              </div>
              <div className="flex items-center justify-between py-3 text-base font-bold text-slate-900">
                <span>Total</span>
                <span className="num-tabular">
                  {formatCurrency(cartBill.grandTotal, openMerchant.currencyCode)}
                </span>
              </div>
            </div>

            {/* 3 Big Payment Option Cards */}
            <div className="space-y-2.5">
              <div className="text-xs font-semibold text-slate-600">How would you like to pay?</div>
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                {(
                  [
                    { id: 'buy_once', title: 'Buy Once (Pay Now)', sub: 'Single receipt' },
                    { id: 'ledger_weekly', title: 'Weekly Ledger', sub: 'Auto-debit 7 days' },
                    { id: 'ledger_biweekly', title: 'Biweekly Ledger', sub: 'Auto-debit 14 days' },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setCheckoutMode(opt.id)}
                    className={`rounded-xl border p-3.5 text-left transition-colors ${
                      checkoutMode === opt.id
                        ? 'border-blue-600 bg-blue-50/70 ring-1 ring-blue-600'
                        : 'border-slate-200 bg-white hover:bg-slate-50'
                    }`}
                  >
                    <div className="text-sm font-bold text-slate-900">{opt.title}</div>
                    <div className="mt-0.5 text-xs text-slate-500">{opt.sub}</div>
                  </button>
                ))}
              </div>
            </div>

            {/* Optional Note */}
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">
                Note for Shopkeeper (Optional)
              </label>
              <input
                type="text"
                value={customerNote}
                onChange={(e) => setCustomerNote(e.target.value)}
                placeholder="e.g. Pack fresh please"
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400"
              />
            </div>

            {/* One Big Place Order Button */}
            <button
              type="button"
              onClick={handlePlaceOrder}
              className="w-full rounded-xl bg-slate-900 py-3.5 text-base font-semibold text-white hover:bg-slate-800 transition-colors"
            >
              Place Order · {formatCurrency(cartBill.grandTotal, openMerchant.currencyCode)}
            </button>
          </div>
        </div>
      )}

      {/* STORE KHATA BREAKDOWN SIDE DRAWER (ITEMIZED PENDING BILLS + DIRECT PAY NOW) */}
      {breakdownKhata && (() => {
        const storeMeta = merchants.find((m) => m.id === breakdownKhata.merchantId) || null;
        const hasBalance = breakdownKhata.balance > 0;
        const pendingBills = hasBalance ? getPendingBillsForKhata(breakdownKhata.id) : [];
        const activeNotice = customerNotices.find((n) => n.khataId === breakdownKhata.id);
        const localizedNotice = activeNotice
          ? buildPreDebitNoticeDual(activeNotice.customerLanguage || language, {
              khataId: activeNotice.khataId,
              storeName: activeNotice.merchantName,
              standingBalance: formatCurrency(
                activeNotice.standingBalance,
                activeNotice.currencyCode
              ),
              pendingOrderCount: activeNotice.pendingOrderCount,
              debitDate: activeNotice.debitDate,
              autopayRail: AUTOPAY_RAIL_META[activeNotice.autopayRail].shortLabel,
            })
          : null;

        return (
          <div
            className="fixed inset-0 z-50 flex justify-end bg-slate-900/40"
            onClick={() => setBreakdownKhataId(null)}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="flex h-full w-full max-w-lg flex-col border-l border-slate-200 bg-white shadow-2xl"
            >
              {/* Drawer Header */}
              <div className="flex items-start justify-between gap-3 border-b border-slate-200 px-6 py-5">
                <div className="flex items-center gap-3.5 min-w-0">
                  <div className="h-12 w-12 shrink-0 overflow-hidden rounded-xl border border-slate-200 bg-slate-100">
                    <StorefrontImage
                      src={storeMeta?.storefrontPhotoUrl}
                      alt={breakdownKhata.merchantName}
                      storeName={breakdownKhata.merchantName}
                      category={storeMeta?.category || 'kirana_grocery'}
                      className="h-full w-full object-cover"
                    />
                  </div>
                  <div className="min-w-0">
                    <h2 className="truncate text-lg font-bold text-slate-900">
                      {breakdownKhata.merchantName}
                    </h2>
                    <p className="mt-0.5 text-xs text-slate-500 capitalize">
                      <span className="num-tabular font-semibold text-blue-600">
                        {breakdownKhata.id}
                      </span>{' '}
                      · {breakdownKhata.cycle} Ledger
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setBreakdownKhataId(null)}
                  aria-label="Close store Ledger breakdown"
                  className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              {/* Scrollable Body */}
              <div className="flex-1 overflow-y-auto p-6 space-y-6">
                {/* 1. Store Ledger Summary */}
                <div className="rounded-2xl border border-slate-200 bg-slate-50 p-5 space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="text-xs font-medium text-slate-500">Store Ledger Summary · Total Due</div>
                      <div className="mt-1 num-tabular text-3xl font-extrabold text-slate-900">
                        {formatCurrency(breakdownKhata.balance, breakdownKhata.currencyCode)}
                      </div>
                    </div>
                    <span
                      className={`inline-flex items-center rounded-full border px-3 py-1 text-xs font-bold num-tabular ${
                        pendingBills.length > 0
                          ? 'border-blue-200 bg-blue-50 text-blue-700'
                          : 'border-emerald-200 bg-emerald-50 text-emerald-700'
                      }`}
                    >
                      {pendingBills.length} Pending Bill{pendingBills.length === 1 ? '' : 's'}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200/80 pt-3 text-xs text-slate-600">
                    <span>
                      {hasBalance ? (
                        <>
                          Scheduled Autopay:{' '}
                          <strong className="num-tabular text-slate-900">
                            {breakdownKhata.nextDebitDate}
                          </strong>
                        </>
                      ) : (
                        <span className="font-semibold text-emerald-700">
                          All settled — no Autopay debit scheduled
                        </span>
                      )}
                    </span>
                    <span className="font-medium text-slate-500">
                      {AUTOPAY_RAIL_META[breakdownKhata.autopayRail].shortLabel}
                    </span>
                  </div>
                </div>

                {/* Active 3-Day Pre-Debit Reminder + Custom Seller Message */}
                {activeNotice && hasBalance && (
                  <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900 space-y-2">
                    <div className="flex items-center gap-1.5 font-bold text-amber-800">
                      <BellRing className="h-3.5 w-3.5 shrink-0" />
                      <span>3-Day Autopay Reminder</span>
                    </div>
                    <p className="leading-relaxed">
                      {activeNotice.localizedNoticeNative || localizedNotice?.native}
                    </p>
                    {activeNotice.customMessageNative && (
                      <p className="border-t border-amber-200/80 pt-2 font-semibold text-slate-900">
                        Shop note: “{activeNotice.customMessageNative}”
                      </p>
                    )}
                  </div>
                )}

                {/* Pending Cash-at-Shop Notice */}
                {breakdownKhata.pendingCashRequest && (
                  <div className="flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50/70 px-4 py-3 text-xs font-medium text-amber-900">
                    <Banknote className="h-4 w-4 shrink-0 text-amber-700" />
                    <span>
                      Cash payment of{' '}
                      <strong className="num-tabular">
                        {formatCurrency(
                          breakdownKhata.pendingCashRequest.amount,
                          breakdownKhata.currencyCode
                        )}
                      </strong>{' '}
                      waiting for seller confirmation at shop.
                    </span>
                  </div>
                )}

                {/* 2. Itemized List of All Pending Bills */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="flex items-center gap-1.5 text-sm font-bold text-slate-900">
                      <Receipt className="h-4 w-4 text-blue-600" />
                      <span>Itemized Pending Bills ({pendingBills.length})</span>
                    </h3>
                  </div>

                  {pendingBills.length === 0 ? (
                    <div className="rounded-2xl border border-emerald-200 bg-emerald-50/60 p-6 text-center">
                      <CheckCircle2 className="mx-auto h-7 w-7 text-emerald-600" />
                      <p className="mt-2 text-sm font-bold text-emerald-900">
                        0 Pending Bills
                      </p>
                      <p className="mt-0.5 text-xs text-emerald-700">
                        All verified bills at {breakdownKhata.merchantName} are settled.
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {pendingBills.map((bill) => {
                        const formattedDate = new Date(bill.timestamp).toLocaleDateString(
                          undefined,
                          { month: 'short', day: 'numeric', year: 'numeric' }
                        );
                        const parsedSummaryLines =
                          bill.items && bill.items.length > 0
                            ? null
                            : bill.itemsSummary
                                .split(',')
                                .map((s) => s.trim())
                                .filter(Boolean);

                        return (
                          <div
                            key={bill.id}
                            className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs space-y-3"
                          >
                            <div className="flex items-start justify-between gap-3">
                              <div>
                                <div className="flex flex-wrap items-center gap-2">
                                  <span className="num-tabular text-sm font-bold text-slate-900">
                                    {bill.orderId}
                                  </span>
                                  {bill.pickupPinVerified && (
                                    <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700">
                                      <CheckCircle2 className="h-3 w-3" />
                                      Pickup Verified
                                      {bill.pickupPin ? ` · PIN ${bill.pickupPin}` : ''}
                                    </span>
                                  )}
                                </div>
                                <div className="mt-0.5 text-xs text-slate-500">
                                  {formattedDate}
                                </div>
                              </div>
                              <div className="text-right shrink-0">
                                <div className="num-tabular text-base font-bold text-slate-900">
                                  {formatCurrency(bill.creditAdded, bill.currencyCode)}
                                </div>
                                <div className="text-[11px] text-slate-400">Unpaid bill</div>
                              </div>
                            </div>

                            {/* Itemized Products & Quantities */}
                            <div className="divide-y divide-slate-100 rounded-xl bg-slate-50 px-3.5 py-1 text-xs">
                              {bill.items && bill.items.length > 0 ? (
                                bill.items.map((line) => (
                                  <div
                                    key={line.itemId}
                                    className="flex items-center justify-between gap-2 py-2 text-slate-700"
                                  >
                                    <span>
                                      <strong className="num-tabular text-slate-900">
                                        {line.quantity}×
                                      </strong>{' '}
                                      {line.name}{' '}
                                      <span className="text-slate-500">({line.unit})</span>
                                    </span>
                                    <span className="num-tabular font-semibold text-slate-900">
                                      {formatCurrency(line.lineTotal, bill.currencyCode)}
                                    </span>
                                  </div>
                                ))
                              ) : (
                                (parsedSummaryLines || [bill.itemsSummary]).map((part, idx) => (
                                  <div key={idx} className="py-2 text-slate-700 font-medium">
                                    {part}
                                  </div>
                                ))
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>

              {/* 3. Direct Payment Action Footer */}
              {hasBalance && (
                <div className="border-t border-slate-200 bg-white px-6 py-4 space-y-2">
                  <button
                    type="button"
                    onClick={() => openPayNow(breakdownKhata)}
                    className="w-full rounded-xl bg-blue-600 py-3.5 text-sm font-semibold text-white hover:bg-blue-700 transition-colors"
                  >
                    Pay Now · {formatCurrency(breakdownKhata.balance, breakdownKhata.currencyCode)}
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      void simulateDueDateAutopay(breakdownKhata.id).then((res) => {
                        if (res.ok) setToastMsg(res.message);
                      })
                    }
                    className="w-full text-center text-xs font-medium text-slate-500 hover:text-blue-600"
                  >
                    Demo: Simulate Due Date Autopay ({AUTOPAY_RAIL_META[breakdownKhata.autopayRail].shortLabel})
                  </button>
                </div>
              )}
            </div>
          </div>
        );
      })()}

      {/* CLEAN "PAY NOW" MODAL (UPI, NET BANKING, CARD, OR CASH AT SHOP) */}
      {payNowKhata && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4"
          onClick={() => setPayNowKhataId(null)}
        >
          <form
            onSubmit={handleSubmitPayNow}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xl space-y-5"
          >
            <div className="flex items-start justify-between">
              <div>
                <h2 className="text-lg font-bold text-slate-900">Pay {payNowKhata.merchantName}</h2>
                <p className="text-xs text-slate-500">
                  {payNowKhata.id} · Balance{' '}
                  <strong className="num-tabular text-slate-900">
                    {formatCurrency(payNowKhata.balance, payNowKhata.currencyCode)}
                  </strong>
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPayNowKhataId(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">
                Amount ({payNowKhata.currencyCode})
              </label>
              <input
                type="number"
                step="0.01"
                min={1}
                max={payNowKhata.balance}
                value={payNowAmount}
                onChange={(e) => setPayNowAmount(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-4 py-3 num-tabular text-xl font-bold text-slate-900"
              />
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              {(
                [
                  { id: 'upi', label: 'UPI' },
                  { id: 'net_banking', label: 'Net Banking' },
                  { id: 'card', label: 'Card' },
                  { id: 'cash', label: 'Cash at Shop' },
                ] as const
              ).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setPayNowMethod(m.id)}
                  className={`flex items-center justify-center gap-2 rounded-xl border py-3 text-sm font-semibold transition-colors ${
                    payNowMethod === m.id
                      ? 'border-blue-600 bg-blue-50 text-blue-700'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  {m.id === 'cash' ? (
                    <Banknote className="h-4 w-4" />
                  ) : (
                    <CreditCard className="h-4 w-4" />
                  )}
                  <span>{m.label}</span>
                </button>
              ))}
            </div>

            <button
              type="submit"
              className="w-full rounded-xl bg-blue-600 py-3.5 text-sm font-semibold text-white hover:bg-blue-700 transition-colors"
            >
              {payNowMethod === 'cash'
                ? 'Notify Shop of Cash Payment'
                : `Pay ${formatCurrency(Number(payNowAmount) || 0, payNowKhata.currencyCode)} Now`}
            </button>
          </form>
        </div>
      )}

      {/* CUSTOMER LOCATION, CURRENCY & SPEAKING LANGUAGE SETTINGS MODAL */}
      {customerLocationModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4"
          onClick={() => setCustomerLocationModalOpen(false)}
        >
          <form
            onSubmit={handleSaveCustomerSettings}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xl space-y-4"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-slate-900">Your Location &amp; Language</h2>
              <button
                type="button"
                onClick={() => setCustomerLocationModalOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">
                  Neighborhood
                </label>
                <input
                  type="text"
                  value={locNeighborhood}
                  onChange={(e) => setLocNeighborhood(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-900"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">City</label>
                <input
                  type="text"
                  value={locCity}
                  onChange={(e) => setLocCity(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-900"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">Country</label>
                <select
                  value={locCountry}
                  onChange={(e) => {
                    const code = e.target.value;
                    setLocCountry(code);
                    const cp = getCountryProfile(code);
                    setLocCurrency(cp.currencyCode);
                    const preset = CITY_PRESETS.find((c) => c.countryCode === code);
                    if (preset) {
                      setLocCity(preset.city);
                      setLocNeighborhood(preset.neighborhood);
                    }
                  }}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-900"
                >
                  {Object.values(COUNTRY_PROFILES).map((cp) => (
                    <option key={cp.countryCode} value={cp.countryCode}>
                      {cp.countryName}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">Currency</label>
                <select
                  value={locCurrency}
                  onChange={(e) => setLocCurrency(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 num-tabular text-sm text-slate-900"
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
              <label className="mb-1 block text-xs font-semibold text-slate-600">
                Preferred Speaking Language
              </label>
              <select
                value={locSpeakingLang}
                onChange={(e) => setLocSpeakingLang(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm text-slate-900"
              >
                {LANGUAGES.map((l) => (
                  <option key={l.code} value={l.code}>
                    {l.englishName} ({l.nativeName})
                  </option>
                ))}
              </select>
            </div>

            <button
              type="submit"
              className="w-full rounded-xl bg-slate-900 py-3 text-sm font-semibold text-white hover:bg-slate-800"
            >
              Save Changes
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
