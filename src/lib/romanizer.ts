/**
 * Zero-dependency phonetic Romanizer (Indic & non-Latin native scripts -> natural English Latin alphabets).
 * Used strictly for the Customer's voice input box so spoken native languages appear in Romanized Latin
 * (e.g. "do kilo atta aur ek doodh", "eradu kg akki mattu ondu haalu") — NOT native script and NOT translated to English.
 * Seller-side bilingual native-script + English cards remain completely separate and unaffected.
 */

const REGIONAL_DIGIT_RANGES: [RegExp, number][] = [
  [/[\u0966-\u096F]/g, 0x0966], // Devanagari
  [/[\u09E6-\u09EF]/g, 0x09e6], // Bengali
  [/[\u0A66-\u0A6F]/g, 0x0a66], // Gurmukhi
  [/[\u0AE6-\u0AEF]/g, 0x0ae6], // Gujarati
  [/[\u0BE6-\u0BEF]/g, 0x0be6], // Tamil
  [/[\u0C66-\u0C6F]/g, 0x0c66], // Telugu
  [/[\u0CE6-\u0CEF]/g, 0x0ce6], // Kannada
  [/[\u0D66-\u0D6F]/g, 0x0d66], // Malayalam
  [/[\u0660-\u0669]/g, 0x0660], // Arabic-Indic
];

// Natural colloquial Romanized spellings (kept in the spoken native language, NEVER translated to English)
const COLLOQUIAL_ROMANIZATIONS: [RegExp, string][] = [
  [/[।॥]/g, '. '],

  // Hindi / Marathi (Devanagari)
  [/(?<![\p{L}\p{M}])और(?![\p{L}\p{M}])/gu, 'aur'],
  [/(?<![\p{L}\p{M}])आणि(?![\p{L}\p{M}])/gu, 'aani'],
  [/(?<![\p{L}\p{M}])तथा(?![\p{L}\p{M}])/gu, 'tatha'],
  [/(?<![\p{L}\p{M}])भी(?![\p{L}\p{M}])/gu, 'bhi'],
  [/(?<![\p{L}\p{M}])एक(?![\p{L}\p{M}])/gu, 'ek'],
  [/(?<![\p{L}\p{M}])दो(?![\p{L}\p{M}])/gu, 'do'],
  [/(?<![\p{L}\p{M}])तीन(?![\p{L}\p{M}])/gu, 'teen'],
  [/(?<![\p{L}\p{M}])चार(?![\p{L}\p{M}])/gu, 'char'],
  [/(?<![\p{L}\p{M}])(?:पाँच|पांच)(?![\p{L}\p{M}])/gu, 'paanch'],
  [/(?<![\p{L}\p{M}])(?:छह|छे|छः)(?![\p{L}\p{M}])/gu, 'chhe'],
  [/(?<![\p{L}\p{M}])सात(?![\p{L}\p{M}])/gu, 'saat'],
  [/(?<![\p{L}\p{M}])आठ(?![\p{L}\p{M}])/gu, 'aath'],
  [/(?<![\p{L}\p{M}])नौ(?![\p{L}\p{M}])/gu, 'nau'],
  [/(?<![\p{L}\p{M}])दस(?![\p{L}\p{M}])/gu, 'das'],
  [/(?<![\p{L}\p{M}])आधा(?![\p{L}\p{M}])/gu, 'aadha'],
  [/(?<![\p{L}\p{M}])पाव(?![\p{L}\p{M}])/gu, 'pav'],
  [/(?<![\p{L}\p{M}])किलो(?![\p{L}\p{M}])/gu, 'kilo'],
  [/(?<![\p{L}\p{M}])केजी(?![\p{L}\p{M}])/gu, 'kg'],
  [/(?<![\p{L}\p{M}])ग्राम(?![\p{L}\p{M}])/gu, 'gram'],
  [/(?<![\p{L}\p{M}])(?:लीटर|लिटर)(?![\p{L}\p{M}])/gu, 'litre'],
  [/(?<![\p{L}\p{M}])(?:आटा|अट्टा)(?![\p{L}\p{M}])/gu, 'atta'],
  [/(?<![\p{L}\p{M}])दूध(?![\p{L}\p{M}])/gu, 'doodh'],
  [/(?<![\p{L}\p{M}])पनीर(?![\p{L}\p{M}])/gu, 'paneer'],
  [/(?<![\p{L}\p{M}])चावल(?![\p{L}\p{M}])/gu, 'chawal'],
  [/(?<![\p{L}\p{M}])दाल(?![\p{L}\p{M}])/gu, 'dal'],
  [/(?<![\p{L}\p{M}])तूर(?![\p{L}\p{M}])/gu, 'toor'],
  [/(?<![\p{L}\p{M}])तेल(?![\p{L}\p{M}])/gu, 'tel'],
  [/(?<![\p{L}\p{M}])घी(?![\p{L}\p{M}])/gu, 'ghee'],
  [/(?<![\p{L}\p{M}])दही(?![\p{L}\p{M}])/gu, 'dahi'],
  [/(?<![\p{L}\p{M}])चीनी(?![\p{L}\p{M}])/gu, 'cheeni'],
  [/(?<![\p{L}\p{M}])नमक(?![\p{L}\p{M}])/gu, 'namak'],
  [/(?<![\p{L}\p{M}])चाय(?![\p{L}\p{M}])/gu, 'chai'],
  [/(?<![\p{L}\p{M}])(?:कॉफी|कॉफ़ी|काफी)(?![\p{L}\p{M}])/gu, 'coffee'],
  [/(?<![\p{L}\p{M}])(?:डोसा|दोसा)(?![\p{L}\p{M}])/gu, 'dosa'],
  [/(?<![\p{L}\p{M}])इडली(?![\p{L}\p{M}])/gu, 'idli'],
  [/(?<![\p{L}\p{M}])(?:वड़ा|वडा)(?![\p{L}\p{M}])/gu, 'vada'],
  [/(?<![\p{L}\p{M}])खाता(?![\p{L}\p{M}])/gu, 'khata'],
  [/(?<![\p{L}\p{M}])लेजर(?![\p{L}\p{M}])/gu, 'ledger'],
  [/(?<![\p{L}\p{M}])में(?![\p{L}\p{M}])/gu, 'mein'],
  [/(?<![\p{L}\p{M}])मुझे(?![\p{L}\p{M}])/gu, 'mujhe'],
  [/(?<![\p{L}\p{M}])चाहिए(?![\p{L}\p{M}])/gu, 'chahiye'],
  [/(?<![\p{L}\p{M}])देना(?![\p{L}\p{M}])/gu, 'dena'],
  [/(?<![\p{L}\p{M}])दे(?![\p{L}\p{M}])/gu, 'de'],
  [/(?<![\p{L}\p{M}])करो(?![\p{L}\p{M}])/gu, 'karo'],
  [/(?<![\p{L}\p{M}])डाल(?![\p{L}\p{M}])/gu, 'daal'],
  [/(?<![\p{L}\p{M}])भैया(?![\p{L}\p{M}])/gu, 'bhaiya'],
  [/(?<![\p{L}\p{M}])पैरासिटामोल(?![\p{L}\p{M}])/gu, 'paracetamol'],
  [/(?<![\p{L}\p{M}])विटामिन(?![\p{L}\p{M}])/gu, 'vitamin'],
  [/(?<![\p{L}\p{M}])ओआरएस(?![\p{L}\p{M}])/gu, 'ORS'],

  // Kannada
  [/(?<![\p{L}\p{M}])ಮತ್ತು(?![\p{L}\p{M}])/gu, 'mattu'],
  [/(?<![\p{L}\p{M}])ಹಾಗೂ(?![\p{L}\p{M}])/gu, 'haagu'],
  [/(?<![\p{L}\p{M}])ಒಂದು(?![\p{L}\p{M}])/gu, 'ondu'],
  [/(?<![\p{L}\p{M}])ಎರಡು(?![\p{L}\p{M}])/gu, 'eradu'],
  [/(?<![\p{L}\p{M}])ಮೂರು(?![\p{L}\p{M}])/gu, 'mooru'],
  [/(?<![\p{L}\p{M}])ನಾಲ್ಕು(?![\p{L}\p{M}])/gu, 'naalku'],
  [/(?<![\p{L}\p{M}])ಐದು(?![\p{L}\p{M}])/gu, 'aidu'],
  [/(?<![\p{L}\p{M}])ಅರ್ಧ(?![\p{L}\p{M}])/gu, 'ardha'],
  [/(?<![\p{L}\p{M}])ಪಾವ್(?![\p{L}\p{M}])/gu, 'pav'],
  [/(?<![\p{L}\p{M}])ಕಿಲೋ(?![\p{L}\p{M}])/gu, 'kilo'],
  [/(?<![\p{L}\p{M}])ಕೆಜಿ(?![\p{L}\p{M}])/gu, 'kg'],
  [/(?<![\p{L}\p{M}])ಅಕ್ಕಿ(?![\p{L}\p{M}])/gu, 'akki'],
  [/(?<![\p{L}\p{M}])ಹಾಲು(?![\p{L}\p{M}])/gu, 'haalu'],
  [/(?<![\p{L}\p{M}])ಪನೀರ್(?![\p{L}\p{M}])/gu, 'paneer'],
  [/(?<![\p{L}\p{M}])ಗೋಧಿ(?![\p{L}\p{M}])/gu, 'godhi'],
  [/(?<![\p{L}\p{M}])ಹಿಟ್ಟು(?![\p{L}\p{M}])/gu, 'hittu'],
  [/(?<![\p{L}\p{M}])ಬೇಳೆ(?![\p{L}\p{M}])/gu, 'bele'],
  [/(?<![\p{L}\p{M}])ಎಣ್ಣೆ(?![\p{L}\p{M}])/gu, 'enne'],
  [/(?<![\p{L}\p{M}])ತುಪ್ಪ(?![\p{L}\p{M}])/gu, 'tuppa'],
  [/(?<![\p{L}\p{M}])ದೋಸೆ(?![\p{L}\p{M}])/gu, 'dose'],
  [/(?<![\p{L}\p{M}])ಇಡ್ಲಿ(?![\p{L}\p{M}])/gu, 'idli'],
  [/(?<![\p{L}\p{M}])ವಡೆ(?![\p{L}\p{M}])/gu, 'vade'],
  [/(?<![\p{L}\p{M}])ಕಾಫಿ(?![\p{L}\p{M}])/gu, 'kaapi'],
  [/(?<![\p{L}\p{M}])ಕೊಡಿ(?![\p{L}\p{M}])/gu, 'kodi'],
  [/(?<![\p{L}\p{M}])ಬೇಕು(?![\p{L}\p{M}])/gu, 'beku'],

  // Tamil
  [/(?<![\p{L}\p{M}])மற்றும்(?![\p{L}\p{M}])/gu, 'matrum'],
  [/(?<![\p{L}\p{M}])அப்புறம்(?![\p{L}\p{M}])/gu, 'appuram'],
  [/(?<![\p{L}\p{M}])(?:ஒன்று|ஒண்ணு)(?![\p{L}\p{M}])/gu, 'onnu'],
  [/(?<![\p{L}\p{M}])ஒரு(?![\p{L}\p{M}])/gu, 'oru'],
  [/(?<![\p{L}\p{M}])(?:இரண்டு|ரெண்டு)(?![\p{L}\p{M}])/gu, 'rendu'],
  [/(?<![\p{L}\p{M}])(?:மூன்று|மூணு)(?![\p{L}\p{M}])/gu, 'moonu'],
  [/(?<![\p{L}\p{M}])(?:நான்கு|நாலு)(?![\p{L}\p{M}])/gu, 'naalu'],
  [/(?<![\p{L}\p{M}])(?:ஐந்து|அஞ்சு)(?![\p{L}\p{M}])/gu, 'anju'],
  [/(?<![\p{L}\p{M}])கிலோ(?![\p{L}\p{M}])/gu, 'kilo'],
  [/(?<![\p{L}\p{M}])பால்(?![\p{L}\p{M}])/gu, 'paal'],
  [/(?<![\p{L}\p{M}])அரிசி(?![\p{L}\p{M}])/gu, 'arisi'],
  [/(?<![\p{L}\p{M}])பனீர்(?![\p{L}\p{M}])/gu, 'paneer'],
  [/(?<![\p{L}\p{M}])பருப்பு(?![\p{L}\p{M}])/gu, 'paruppu'],
  [/(?<![\p{L}\p{M}])மாவு(?![\p{L}\p{M}])/gu, 'maavu'],
  [/(?<![\p{L}\p{M}])தோசை(?![\p{L}\p{M}])/gu, 'dosai'],
  [/(?<![\p{L}\p{M}])இட்லி(?![\p{L}\p{M}])/gu, 'idli'],
  [/(?<![\p{L}\p{M}])காபி(?![\p{L}\p{M}])/gu, 'kaapi'],
  [/(?<![\p{L}\p{M}])கொடுங்க(?![\p{L}\p{M}])/gu, 'kodunga'],
  [/(?<![\p{L}\p{M}])வேணும்(?![\p{L}\p{M}])/gu, 'venum'],

  // Telugu
  [/(?<![\p{L}\p{M}])మరియు(?![\p{L}\p{M}])/gu, 'mariyu'],
  [/(?<![\p{L}\p{M}])ఇంకా(?![\p{L}\p{M}])/gu, 'inka'],
  [/(?<![\p{L}\p{M}])ఒక(?![\p{L}\p{M}])/gu, 'oka'],
  [/(?<![\p{L}\p{M}])ఒకటి(?![\p{L}\p{M}])/gu, 'okati'],
  [/(?<![\p{L}\p{M}])రెండు(?![\p{L}\p{M}])/gu, 'rendu'],
  [/(?<![\p{L}\p{M}])మూడు(?![\p{L}\p{M}])/gu, 'moodu'],
  [/(?<![\p{L}\p{M}])నాలుగు(?![\p{L}\p{M}])/gu, 'naalugu'],
  [/(?<![\p{L}\p{M}])ఐదు(?![\p{L}\p{M}])/gu, 'aidu'],
  [/(?<![\p{L}\p{M}])కిలో(?![\p{L}\p{M}])/gu, 'kilo'],
  [/(?<![\p{L}\p{M}])కిలోల(?![\p{L}\p{M}])/gu, 'kilola'],
  [/(?<![\p{L}\p{M}])బియ్యం(?![\p{L}\p{M}])/gu, 'biyyam'],
  [/(?<![\p{L}\p{M}])పాలు(?![\p{L}\p{M}])/gu, 'paalu'],
  [/(?<![\p{L}\p{M}])పనీర్(?![\p{L}\p{M}])/gu, 'paneer'],
  [/(?<![\p{L}\p{M}])పప్పు(?![\p{L}\p{M}])/gu, 'pappu'],
  [/(?<![\p{L}\p{M}])పిండి(?![\p{L}\p{M}])/gu, 'pindi'],
  [/(?<![\p{L}\p{M}])నూనె(?![\p{L}\p{M}])/gu, 'nune'],
  [/(?<![\p{L}\p{M}])ఇవ్వండి(?![\p{L}\p{M}])/gu, 'ivvandi'],
  [/(?<![\p{L}\p{M}])కావాలి(?![\p{L}\p{M}])/gu, 'kaavali'],
];

// Brahmic script offsets relative to each Unicode block base (0x0900 Devanagari, 0x0980 Bengali,
// 0x0A00 Gurmukhi, 0x0A80 Gujarati, 0x0B80 Tamil, 0x0C00 Telugu, 0x0C80 Kannada, 0x0D00 Malayalam)
const BRAHMIC_BASES: { start: number; end: number; dropFinalSchwa: boolean }[] = [
  { start: 0x0900, end: 0x097f, dropFinalSchwa: true }, // Devanagari (Hindi / Marathi)
  { start: 0x0980, end: 0x09ff, dropFinalSchwa: true }, // Bengali
  { start: 0x0a00, end: 0x0a7f, dropFinalSchwa: true }, // Gurmukhi (Punjabi)
  { start: 0x0a80, end: 0x0aff, dropFinalSchwa: true }, // Gujarati
  { start: 0x0b80, end: 0x0bff, dropFinalSchwa: false }, // Tamil
  { start: 0x0c00, end: 0x0c7f, dropFinalSchwa: false }, // Telugu
  { start: 0x0c80, end: 0x0cff, dropFinalSchwa: false }, // Kannada
  { start: 0x0d00, end: 0x0d7f, dropFinalSchwa: false }, // Malayalam
];

const VOWEL_BY_OFFSET: Record<number, string> = {
  0x05: 'a',
  0x06: 'aa',
  0x07: 'i',
  0x08: 'ee',
  0x09: 'u',
  0x0a: 'oo',
  0x0b: 'ri',
  0x0e: 'e',
  0x0f: 'e',
  0x10: 'ai',
  0x11: 'o',
  0x12: 'o',
  0x13: 'o',
  0x14: 'au',
};

const CONSONANT_BY_OFFSET: Record<number, string> = {
  0x15: 'k',
  0x16: 'kh',
  0x17: 'g',
  0x18: 'gh',
  0x19: 'ng',
  0x1a: 'ch',
  0x1b: 'chh',
  0x1c: 'j',
  0x1d: 'jh',
  0x1e: 'ny',
  0x1f: 't',
  0x20: 'th',
  0x21: 'd',
  0x22: 'dh',
  0x23: 'n',
  0x24: 't',
  0x25: 'th',
  0x26: 'd',
  0x27: 'dh',
  0x28: 'n',
  0x29: 'n',
  0x2a: 'p',
  0x2b: 'ph',
  0x2c: 'b',
  0x2d: 'bh',
  0x2e: 'm',
  0x2f: 'y',
  0x30: 'r',
  0x31: 'r',
  0x32: 'l',
  0x33: 'l',
  0x34: 'zh',
  0x35: 'v',
  0x36: 'sh',
  0x37: 'sh',
  0x38: 's',
  0x39: 'h',
  0x58: 'q',
  0x59: 'kh',
  0x5a: 'gh',
  0x5b: 'z',
  0x5c: 'r',
  0x5d: 'rh',
  0x5e: 'f',
  0x5f: 'y',
};

const MATRA_BY_OFFSET: Record<number, string> = {
  0x3e: 'a',
  0x3f: 'i',
  0x40: 'ee',
  0x41: 'u',
  0x42: 'oo',
  0x43: 'ri',
  0x45: 'e',
  0x46: 'e',
  0x47: 'e',
  0x48: 'ai',
  0x49: 'o',
  0x4a: 'o',
  0x4b: 'o',
  0x4c: 'au',
};

const SIGN_BY_OFFSET: Record<number, string> = {
  0x01: 'n', // chandrabindu
  0x02: 'n', // anusvara
  0x03: 'h', // visarga
};

function findBrahmicBlock(codePoint: number) {
  for (const block of BRAHMIC_BASES) {
    if (codePoint >= block.start && codePoint <= block.end) {
      return block;
    }
  }
  return null;
}

function transliterateBrahmicWord(word: string): string {
  const chars = Array.from(word);
  let out = '';

  for (let i = 0; i < chars.length; i++) {
    const cp = chars[i].charCodeAt(0);
    const block = findBrahmicBlock(cp);
    if (!block) {
      out += chars[i];
      continue;
    }

    const offset = cp - block.start;

    if (offset === 0x3c) {
      // Nukta modifier: tweak preceding consonant if applicable
      if (out.endsWith('k')) out = `${out.slice(0, -1)}q`;
      else if (out.endsWith('j')) out = `${out.slice(0, -1)}z`;
      else if (out.endsWith('ph')) out = `${out.slice(0, -2)}f`;
      else if (out.endsWith('d')) out = `${out.slice(0, -1)}r`;
      continue;
    }

    if (offset === 0x4d) {
      // Virama / Halant: already handled when checking consonant lookahead
      continue;
    }

    if (VOWEL_BY_OFFSET[offset]) {
      out += VOWEL_BY_OFFSET[offset];
      continue;
    }

    if (SIGN_BY_OFFSET[offset]) {
      out += SIGN_BY_OFFSET[offset];
      continue;
    }

    if (MATRA_BY_OFFSET[offset]) {
      out += MATRA_BY_OFFSET[offset];
      continue;
    }

    const cons = CONSONANT_BY_OFFSET[offset];
    if (cons) {
      let cText = cons;
      let lookIdx = i + 1;
      if (lookIdx < chars.length && chars[lookIdx].charCodeAt(0) - block.start === 0x3c) {
        // Consume nukta directly onto this consonant
        if (cText === 'k') cText = 'q';
        else if (cText === 'j') cText = 'z';
        else if (cText === 'ph') cText = 'f';
        else if (cText === 'd') cText = 'r';
        i = lookIdx;
        lookIdx += 1;
      }

      const nextCp = lookIdx < chars.length ? chars[lookIdx].charCodeAt(0) : -1;
      const nextBlock = nextCp >= 0 ? findBrahmicBlock(nextCp) : null;
      const nextOffset = nextBlock && nextBlock.start === block.start ? nextCp - block.start : -1;

      if (nextOffset === 0x4d) {
        // Virama suppresses inherent vowel
        out += cText;
        i = lookIdx;
      } else if (nextOffset >= 0 && MATRA_BY_OFFSET[nextOffset]) {
        out += cText + MATRA_BY_OFFSET[nextOffset];
        i = lookIdx;
      } else {
        // Add inherent 'a' unless word-final in North Indian schwa-deleting scripts
        const isWordFinal = lookIdx >= chars.length || !nextBlock;
        out += block.dropFinalSchwa && isWordFinal && out.length > 0 ? cText : `${cText}a`;
      }
      continue;
    }
  }

  return out;
}

/**
 * Converts any native-script text (Devanagari, Kannada, Tamil, Telugu, Marathi, Bengali,
 * Gujarati, Gurmukhi, Malayalam) into clean Romanized Latin English alphabets without
 * translating the spoken language into English.
 */
export function romanizeNativeScriptToLatin(input: string): string {
  const trimmed = (input || '').trim();
  if (!trimmed) return '';

  // Fast path: already pure ASCII/Latin
  if (!/[^\u0000-\u024F\u1E00-\u1EFF]/.test(trimmed)) {
    return trimmed.replace(/\s+/g, ' ').trim();
  }

  let text = trimmed;

  // 1) Normalize regional digits to ASCII 0-9
  for (const [re, base] of REGIONAL_DIGIT_RANGES) {
    text = text.replace(re, (d) => String(d.charCodeAt(0) - base));
  }

  // 2) Replace frequent regional words with natural colloquial Romanized spellings
  for (const [pattern, replacement] of COLLOQUIAL_ROMANIZATIONS) {
    text = text.replace(pattern, replacement);
  }

  // 3) Transliterate any remaining Brahmic script tokens phonetically
  if (/[\u0900-\u0D7F]/.test(text)) {
    text = text
      .split(/(\s+)/)
      .map((part) => (/[\u0900-\u0D7F]/.test(part) ? transliterateBrahmicWord(part) : part))
      .join('');
  }

  return text
    .replace(/\s+([,.;!?])/g, '$1')
    .replace(/\s+/g, ' ')
    .trim();
}
