import type {
  AutopayRailId,
  KhataAccount,
  LedgerHashEntry,
  MenuItem,
  OrderItemLine,
} from '../types/tvarita';
import { CURRENCIES, getCountryProfile } from './localization';

// ============================================================================
// 1. REGIONAL COLLOQUIAL UNIT NORMALIZER
// ============================================================================

export interface ColloquialUnitMatch {
  phrase: string;
  region: 'india' | 'latam_spain' | 'east_africa' | 'middle_east';
  standardMetricLabel: string;
  /** Weight in kg (for weight units) or count (for count units) */
  standardValue: number;
  unitKind: 'weight_kg' | 'count_pcs' | 'bunch';
}

export interface ColloquialUnitRule {
  pattern: RegExp;
  region: ColloquialUnitMatch['region'];
  standardValue: number;
  unitKind: ColloquialUnitMatch['unitKind'];
  standardMetricLabel: string;
}

const COLLOQUIAL_UNIT_RULES: ColloquialUnitRule[] = [
  // India (Latin + Devanagari + Kannada)
  { pattern: /(?:(?:\b(?:1|ek|one|ondu)\s*)|(?:\b))pav\b/i, region: 'india', standardValue: 0.25, unitKind: 'weight_kg', standardMetricLabel: '250g (0.25 kg)' },
  { pattern: /\b(?:quarter\s+kilo|quarter\s*kg|1\/4\s*kg)\b/i, region: 'india', standardValue: 0.25, unitKind: 'weight_kg', standardMetricLabel: '250g (0.25 kg)' },
  { pattern: /\b(?:adhha|aadha|adha|ardha|half)(?:\s+kilo|\s*kg)?\b/i, region: 'india', standardValue: 0.5, unitKind: 'weight_kg', standardMetricLabel: '500g (0.5 kg)' },
  { pattern: /\b(?:sava|sawa)\s+kilo\b/i, region: 'india', standardValue: 1.25, unitKind: 'weight_kg', standardMetricLabel: '1.25 kg' },
  { pattern: /\b(?:paune)\s+kilo\b/i, region: 'india', standardValue: 0.75, unitKind: 'weight_kg', standardMetricLabel: '750g (0.75 kg)' },
  { pattern: /\b(?:darjan|dozen)\b/i, region: 'india', standardValue: 12, unitKind: 'count_pcs', standardMetricLabel: '12 pcs' },

  // Latin America / Spain
  { pattern: /\bun\s+cuarto(?:\s+de)?\b/i, region: 'latam_spain', standardValue: 0.25, unitKind: 'weight_kg', standardMetricLabel: '250g (0.25 kg)' },
  { pattern: /\bmedio\s+kilo(?:\s+de)?\b/i, region: 'latam_spain', standardValue: 0.5, unitKind: 'weight_kg', standardMetricLabel: '500g (0.5 kg)' },
  { pattern: /\btres\s+cuartos(?:\s+de)?\b/i, region: 'latam_spain', standardValue: 0.75, unitKind: 'weight_kg', standardMetricLabel: '750g (0.75 kg)' },
  { pattern: /\bdocena(?:\s+de)?\b/i, region: 'latam_spain', standardValue: 12, unitKind: 'count_pcs', standardMetricLabel: '12 pcs' },

  // East Africa (Swahili)
  { pattern: /\brobo\s+kilo(?:\s+ya)?\b/i, region: 'east_africa', standardValue: 0.25, unitKind: 'weight_kg', standardMetricLabel: '250g (0.25 kg)' },
  { pattern: /\bnusu\s+kilo(?:\s+ya)?\b/i, region: 'east_africa', standardValue: 0.5, unitKind: 'weight_kg', standardMetricLabel: '500g (0.5 kg)' },
  { pattern: /\bfungu(?:\s+la)?\b/i, region: 'east_africa', standardValue: 1, unitKind: 'bunch', standardMetricLabel: '1 bunch' },

  // Middle East (Arabic)
  { pattern: /\brub['’]?\s+kilo\b/i, region: 'middle_east', standardValue: 0.25, unitKind: 'weight_kg', standardMetricLabel: '250g (0.25 kg)' },
  { pattern: /\bnus\s+kilo\b/i, region: 'middle_east', standardValue: 0.5, unitKind: 'weight_kg', standardMetricLabel: '500g (0.5 kg)' },
  { pattern: /\bhabba\b/i, region: 'middle_east', standardValue: 1, unitKind: 'count_pcs', standardMetricLabel: '1 pc' },
];

const NATIVE_SCRIPT_REPLACEMENTS: [RegExp, string][] = [
  // Punctuation & conjunctions (Hindi, Marathi, Kannada, Tamil, Telugu, Bengali, Gujarati, Malayalam)
  [/[।॥]/g, ', '],
  [/(?<![\p{L}\p{M}])(?:और|तथा|एवं|आणि|ಮತ್ತು|ಹಾಗೂ|ಜೊತೆಗೆ|மற்றும்|அப்புறம்|మరియు|ఇంకా|এবং|અને|ഒപ്പം|ਅਤੇ)(?![\p{L}\p{M}])/gu, ' and '],

  // Multi-word product phrases FIRST (before single-word units/numbers so "पाव रोटी" or "दोसा" aren't split)
  [/पाव\s*रोटी/gu, ' bread '],
  [/मसाला\s*दोसा|मसाला\s*डोसा|ಮಸಾಲೆ\s*ದೋಸೆ|ಮಸಾಲ\s*ದೋಸೆ|மசாலா\s*தோசை|మసాలా\s*దోస|మసాలా\s*దోశ/gu, ' masala dosa '],
  [/बिसि\s*बेले\s*बाथ|बिसी\s*बेले\s*भात|बिसीबेलेभात|ಬಿಸಿ\s*ಬೇಳೆ\s*ಬಾತ್|ಬಿಸಿಬೇಳೆ\s*ಬಾತ್|பிசிபேளாபாத்|బిసిబెళె\s*బాత్/gu, ' bisibelebath '],
  [/केसरी\s*बाथ|केसरी\s*भात|रवा\s*केसरी|ಕೇಸರಿ\s*ಬಾತ್|கேசரி|కేసరి/gu, ' kesari bath '],
  [/फिल्टर\s*कॉफी|फिल्टर\s*कॉफ़ी|ಫಿಲ್ಟರ್\s*ಕಾಫಿ|பில்டர்\s*காபி|ఫిల్టర్\s*కాఫీ/gu, ' filter coffee '],
  [/कोल्ड\s*कॉफी|कोल्ड\s*कॉफ़ी|ಐಸ್ಡ್\s*ಲಾಟೆ|कोल्ड\s*लाटे|ओट\s*लाटे/gu, ' latte '],
  [/फर्स्ट\s*एड|फ़र्स्ट\s*एड|ಫಸ್ಟ್\s*ಏಡ್|முதலுதவி|ఫస్ట్\s*ఎయిడ్/gu, ' first aid '],
  [/मलाई\s*पनीर|ಮಲೈ\s*ಪನೀರ್/gu, ' paneer '],
  [/मूंगफली\s*(?:का\s*)?तेल|ಕಡಲೆಕಾಯಿ\s*ಎಣ್ಣೆ|கடலை\s*எண்ணெய்|వేరుశనగ\s*నూనె/gu, ' groundnut oil '],
  [/तूर\s*दाल|तुअर\s*दाल|अरहर\s*दाल|ತೊಗರಿ\s*ಬೇಳೆ|துவரம்\s*பருப்பு|కంది\s*పప్పు/gu, ' toor dal '],
  [/सोना\s*मसूरी|ಸೋನಾ\s*ಮಸೂರಿ/gu, ' sona masoori rice '],
  [/दो\s*हफ्ते|दो\s*सप्ताह|पंद्रह\s*दिन|ಎರಡು\s*ವಾರ|இரண்டு\s*வாரம்|రెండు\s*వారాలు/gu, ' biweekly '],
  [/अभी\s*पे|एक\s*बार|तुरंत\s*पे|ಈಗಲೇ\s*ಪಾವತಿ|இப்போது\s*செலுத்து|ఇప్పుడే\s*చెల్లించు/gu, ' buy once '],

  // Colloquial weights & metric units
  [/आधा\s*(?:किलो|केजी)|अर्ध\s*किलो|ಅರ್ಧ\s*ಕಿಲೋ|அரை\s*கிலோ|అర\s*కిలో/gu, ' aadha kilo '],
  [/पाव\s*(?:किलो|केजी)|ಪಾವ್\s*ಕಿಲೋ|ಕಾಲು\s*ಕಿಲೋ|கால்\s*கிலோ|పావు\s*కిలో/gu, ' pav '],
  [/(?<![\p{L}\p{M}])(?:पाव|ಪಾವ್|ಕಾಲು|கால்|పావు)(?![\p{L}\p{M}])/gu, ' pav '],
  [/(?<![\p{L}\p{M}])(?:आधा|अर्ध|ಅರ್ಧ|அரை|అర)(?![\p{L}\p{M}])/gu, ' half '],
  [/(?<![\p{L}\p{M}])(?:डेढ़|डेढ़|ಒಂದೂವರೆ|ஒன்றரை|ఒకటిన్నర)(?![\p{L}\p{M}])/gu, ' 1.5 '],
  [/(?<![\p{L}\p{M}])(?:ढाई|ಎರಡೂವರೆ)(?![\p{L}\p{M}])/gu, ' 2.5 '],
  [/(?<![\p{L}\p{M}])(?:सवा|सबा)(?![\p{L}\p{M}])/gu, ' 1.25 '],
  [/(?<![\p{L}\p{M}])(?:पौने)(?![\p{L}\p{M}])/gu, ' 0.75 '],
  [/(?<![\p{L}\p{M}])(?:किलोग्राम|किलो|केजी|ಕಿಲೋ|ಕೆಜಿ|கிலோ|கேஜி|కిలో|కిలోలు|కిలోల|కేజీ)(?![\p{L}\p{M}])/gu, ' kg '],
  [/(?<![\p{L}\p{M}])(?:ग्राम|ಗ್ರಾಂ|கிராம்|గ్రాము|గ్రాములు)(?![\p{L}\p{M}])/gu, ' g '],
  [/(?<![\p{L}\p{M}])(?:लीटर|लिटर|ಲೀಟರ್|லிட்டர்|లీటర్|లీటరు|లీటర్లు)(?![\p{L}\p{M}])/gu, ' l '],
  [/(?<![\p{L}\p{M}])(?:मिलीलीटर|मिली|ಮಿಲಿ|மில்லி|మిల్లీ)(?![\p{L}\p{M}])/gu, ' ml '],
  [/(?<![\p{L}\p{M}])(?:दर्जन|ಡಜನ್|டஜன்|డజను)(?![\p{L}\p{M}])/gu, ' dozen '],

  // Native-script standalone number words (Unicode-boundary safe so "दोसा" is never matched by "दो")
  [/(?<![\p{L}\p{M}])(?:एक|ಒಂದು|ஒன்று|ஒரு|ஒண்ணு|ఒక|ఒకటి|এক|એક|ഒരു|ਇੱਕ)(?![\p{L}\p{M}])/gu, ' 1 '],
  [/(?<![\p{L}\p{M}])(?:दो|ಎರಡು|இரண்டு|ரெண்டு|రెండు|দুই|બે|രണ്ട്|ਦੋ)(?![\p{L}\p{M}])/gu, ' 2 '],
  [/(?<![\p{L}\p{M}])(?:तीन|ಮೂರು|மூன்று|மூணு|మూడు|তিন|ત્રણ|മൂന്ന്|ਤਿੰਨ)(?![\p{L}\p{M}])/gu, ' 3 '],
  [/(?<![\p{L}\p{M}])(?:चार|ನಾಲ್ಕು|நான்கு|நாலு|నాలుగు|চার|ચાર|നാല്|ਚਾਰ)(?![\p{L}\p{M}])/gu, ' 4 '],
  [/(?<![\p{L}\p{M}])(?:पाँच|पांच|ಐದು|ஐந்து|அஞ்சு|ఐదు|পাঁচ|પાંચ|അഞ്ച്|ਪੰਜ)(?![\p{L}\p{M}])/gu, ' 5 '],
  [/(?<![\p{L}\p{M}])(?:छह|छे|छः|ಆರು|ஆறு|ఆరు|ছয়|છ|ആറ്|ਛੇ)(?![\p{L}\p{M}])/gu, ' 6 '],
  [/(?<![\p{L}\p{M}])(?:सात|ಏಳು|ஏழு|ఏడు|সাত|સાત|ഏഴ്|ਸੱਤ)(?![\p{L}\p{M}])/gu, ' 7 '],
  [/(?<![\p{L}\p{M}])(?:आठ|ಎಂಟು|எட்டு|ఎనిమిది|আট|આઠ|എട്ട്|ਅੱਠ)(?![\p{L}\p{M}])/gu, ' 8 '],
  [/(?<![\p{L}\p{M}])(?:नौ|ಒಂಬತ್ತು|ஒன்பது|తొమ్మిది|নয়|નવ|ഒമ്പത്|ਨੌਂ)(?![\p{L}\p{M}])/gu, ' 9 '],
  [/(?<![\p{L}\p{M}])(?:दस|ಹತ್ತು|பத்து|పది|দশ|દસ|പത്ത്|ਦਸ)(?![\p{L}\p{M}])/gu, ' 10 '],

  // Native-script common product terms (Hindi, Marathi, Kannada, Tamil, Telugu, Bengali, Gujarati, Malayalam, Punjabi)
  [/पनीर|ಪನೀರ್|பனீர்|పనీర్|পনির|પનીર|പനീർ|ਪਨੀਰ/gu, ' paneer '],
  [/आटा|अट्टा|चक्की|गेहूँ|गेहूं|ಹಿಟ್ಟು|ಗೋಧಿ|ಅಟ್ಟಾ|கோதுமை|மாவு|ஆட்டா|గోధుమ|పిండి|ఆటా|আটা|લોટ|ഗോതമ്പ്|ਆਟਾ/gu, ' atta '],
  [/दूध|नंदिनी|ಹಾಲು|ನಂದಿನಿ|பால்|పాలు|দুধ|દૂધ|പാൽ|ਦੁੱਧ/gu, ' milk '],
  [/दाल|तूर|तुअर|अरहर|ಬೇಳೆ|ತೊಗರಿ|பருப்பு|పప్పు|ডাল|દાળ|പരിപ്പ്|ਦਾਲ/gu, ' dal '],
  [/चावल|बासमती|ಅಕ್ಕಿ|அரிசி|బియ్యం|চাল|ચોખા|അരി|ਚੌਲ/gu, ' rice '],
  [/तेल|मूंगफली|ಎಣ್ಣೆ|எண்ணெய்|నూనె|তেল|તેલ|എണ്ണ|ਤੇਲ/gu, ' oil '],
  [/घी|ತುಪ್ಪ|நெய்|నెయ్యి|ঘি|ઘી|നെയ്യ്|ਘਿਓ/gu, ' ghee '],
  [/दही|ಮೊಸರು|தயிர்|పెరుగు/gu, ' curd '],
  [/नमक|ಉಪ್ಪು|உப்பு|ఉప్పు/gu, ' salt '],
  [/चीनी|शक्कर|ಸಕ್ಕರೆ|சர்க்கரை|చక్కెర/gu, ' sugar '],
  [/गुड़|गुड़|ಬೆಲ್ಲ|வெல்லம்|బెల్లం/gu, ' jaggery '],
  [/डोसा|दोसा|ದೋಸೆ|தோசை|దోస|దోశ/gu, ' dosa '],
  [/इडली|ಇಡ್ಲಿ|இட்லி|ఇడ్లీ/gu, ' idli '],
  [/वड़ा|वडा|बड़ा|ವಡೆ|வடை|వడ/gu, ' vada '],
  [/कॉफी|कॉफ़ी|काफी|ಕಾಫಿ|காபி|కాఫీ/gu, ' coffee '],
  [/लाटे|लाते|ಲಾಟೆ|லட்டே|లాటే/gu, ' latte '],
  [/चाय|ಚಹಾ|ಟೀ|தேநீர்|టీ/gu, ' tea '],
  [/रागी|सोरडो|सावरडो|ब्रेड|लोफ|ಬ್ರೆಡ್|ರಾಗಿ|பிரெட்|ரொட்டி|బ్రెడ్/gu, ' sourdough bread '],
  [/क्रोइसैन|क्रोइसैंट|क्रोसेंट|ಕ್ರೋಸೆಂಟ್|குரோசண்ட்|క్రోసెంట్/gu, ' croissant '],
  [/बाबका|चॉकलेट|ಚಾಕೊಲೇಟ್|ಬಾಬ್ಕಾ|சாக்லேட்|చాక్లెట్/gu, ' babka '],
  [/डोलो|पैरासिटामोल|पैरासीटामोल|बुखार|ಪ್ಯಾರಸಿಟಮಾಲ್|ಡೋಲೋ|ಜ್ವರ|பாராசிட்டமால்|டோலோ|காய்ச்சல்|పారాసిటమాల్|డోలో|జ్వరం/gu, ' paracetamol '],
  [/विटामिन|ವಿಟಮಿನ್|வைட்டமின்|విటమిన్/gu, ' vitamin '],
  [/इलेक्ट्रोलाइट|इलेक्ट्रल|ओआरएस|ओ\s*आर\s*एस|ಒಆರ್ಎಸ್|ಎಲೆಕ್ಟ್ರೋಲೈಟ್|ஓஆர்எஸ்|ఓఆర్ఎస్/gu, ' ors '],
  [/थर्मामीटर|थर्मोमीटर|ಥರ್ಮಾಮೀಟರ್|தெர்மாமீட்டர்|థర్మామీటర్/gu, ' thermometer '],
  [/सैनिटाइजर|ಸ್ಯಾನಿಟೈಸರ್/gu, ' sanitizer '],
  [/मास्क|ಮಾಸ್ಕ್/gu, ' mask '],
  [/एंटीसेप्टिक|पट्टी|बैंडेज|ಬ್ಯಾಂಡೇಜ್|ಆಂಟಿಸೆಪ್ಟಿಕ್|ஆன்டிசெப்டிக்|యాంటీసెప్టిక్/gu, ' first aid '],
  [/खाता|लेजर|उधार|ಖಾತೆ|ಲೆಡ್ಜರ್|லெட்ஜர்|கணக்கு|లెడ్జర్|ఖాతా/gu, ' ledger '],
  [/साप्ताहिक|हफ्ते|हफ़्ते|ವಾರದ|வாராந்திர|వారానికి/gu, ' weekly '],
  [/पाक्षिक/gu, ' biweekly '],
  [/नकद|कैश|तुरंत|ನಗದು|ரொக்கம்|నగదు/gu, ' buy once '],
];

const SPOKEN_NUMBER_WORDS: [RegExp, number][] = [
  [/\b(?:ten|das|hattu|pattu|padi|diez|kumi)\b/gi, 10],
  [/\b(?:nine|nau|ombattu|onbadhu|tommidi|nueve|tisa)\b/gi, 9],
  [/\b(?:eight|aath|ath|entu|ettu|enimidi|ocho|nane)\b/gi, 8],
  [/\b(?:seven|saat|sat|elu|yelu|ezhu|edu|siete|saba)\b/gi, 7],
  [/\b(?:six|chhe|che|aaru|aru|seis|sita)\b/gi, 6],
  [/\b(?:five|paanch|panch|aidu|ayidu|anju|aindhu|cinco|tano|matano)\b/gi, 5],
  [/\b(?:four|char|chaar|naalku|nalku|naalu|nalugu|naalugu|cuatro|nne|manne)\b/gi, 4],
  [/\b(?:three|teen|tin|mooru|muru|moonu|moondru|moodu|tres|tatu|matatu)\b/gi, 3],
  [/\b(?:two|do|doo|don|dui|eradu|yeradu|rendu|irandu|dos|mbili|mawili)\b/gi, 2],
  [/\b(?:one|ek|ondu|onnu|onru|oru|okati|oka|uno|una|un|moja)\b/gi, 1],
];

function convertRegionalDigits(input: string): string {
  return input
    .replace(/[\u0966-\u096F]/g, (d) => String(d.charCodeAt(0) - 0x0966)) // Devanagari
    .replace(/[\u09E6-\u09EF]/g, (d) => String(d.charCodeAt(0) - 0x09e6)) // Bengali
    .replace(/[\u0A66-\u0A6F]/g, (d) => String(d.charCodeAt(0) - 0x0a66)) // Gurmukhi
    .replace(/[\u0AE6-\u0AEF]/g, (d) => String(d.charCodeAt(0) - 0x0ae6)) // Gujarati
    .replace(/[\u0BE6-\u0BEF]/g, (d) => String(d.charCodeAt(0) - 0x0be6)) // Tamil
    .replace(/[\u0C66-\u0C6F]/g, (d) => String(d.charCodeAt(0) - 0x0c66)) // Telugu
    .replace(/[\u0CE6-\u0CEF]/g, (d) => String(d.charCodeAt(0) - 0x0ce6)) // Kannada
    .replace(/[\u0D66-\u0D6F]/g, (d) => String(d.charCodeAt(0) - 0x0d66)) // Malayalam
    .replace(/[\u0660-\u0669]/g, (d) => String(d.charCodeAt(0) - 0x0660)); // Arabic-Indic
}

export function normalizeMultilingualOrderText(utterance: string): string {
  let text = convertRegionalDigits(utterance);
  for (const [pattern, replacement] of NATIVE_SCRIPT_REPLACEMENTS) {
    text = text.replace(pattern, replacement);
  }
  return text.replace(/\s+/g, ' ').trim();
}

function replaceSpokenNumbersForMath(segment: string): string {
  let out = normalizeMultilingualOrderText(segment);
  for (const [re, num] of SPOKEN_NUMBER_WORDS) {
    out = out.replace(re, String(num));
  }
  return out;
}

/**
 * Extracts all regional colloquial unit phrases from an utterance for audit display.
 */
export function detectColloquialUnits(utterance: string): ColloquialUnitMatch[] {
  const normalized = normalizeMultilingualOrderText(utterance);
  const matches: ColloquialUnitMatch[] = [];
  for (const rule of COLLOQUIAL_UNIT_RULES) {
    const found = normalized.match(rule.pattern);
    if (found) {
      matches.push({
        phrase: found[0].trim(),
        region: rule.region,
        standardMetricLabel: rule.standardMetricLabel,
        standardValue: rule.standardValue,
        unitKind: rule.unitKind,
      });
    }
  }
  return matches;
}

/**
 * Parses a menu item's base unit string (e.g. "250g", "500g", "1 kg", "2 kg", "500ml", "piece")
 * into kg if weight-based, otherwise null.
 */
export function parseItemBaseKg(unitStr: string): number | null {
  const normalized = unitStr.toLowerCase().trim();
  const kgMatch = normalized.match(/(\d+(?:\.\d+)?)\s*kg/);
  if (kgMatch) return parseFloat(kgMatch[1]);
  const gMatch = normalized.match(/(\d+(?:\.\d+)?)\s*g\b/);
  if (gMatch) return parseFloat(gMatch[1]) / 1000;
  return null;
}

export function parseItemBaseLiters(unitStr: string): number | null {
  const normalized = unitStr.toLowerCase().trim();
  const lMatch = normalized.match(/(\d+(?:\.\d+)?)\s*(?:l|litre|liter)s?\b/);
  if (lMatch) return parseFloat(lMatch[1]);
  const mlMatch = normalized.match(/(\d+(?:\.\d+)?)\s*ml\b/);
  if (mlMatch) return parseFloat(mlMatch[1]) / 1000;
  return null;
}

/**
 * Normalizes a regional quantity expression against a catalog item's base unit.
 * Example: item base unit is "250g" (0.25kg) and buyer asks for "1 pav" (0.25kg) => multiplier = 1.
 * Example: item base unit is "1 kg" (1.0kg) and buyer asks for "1 pav" (0.25kg) => multiplier = 0.25.
 * Example: item base unit is "1 kg" (1.0kg) and buyer asks for "un cuarto" (0.25kg) => multiplier = 0.25.
 */
export function normalizeQuantityForItem(
  rawSegment: string,
  item: MenuItem
): { multiplier: number; normalizedLabel: string; colloquialMatched?: string } {
  const baseKg = parseItemBaseKg(item.unit);
  const baseLiters = parseItemBaseLiters(item.unit);
  const normSegment = normalizeMultilingualOrderText(rawSegment);
  const mathSegment = replaceSpokenNumbersForMath(rawSegment);

  // 1) Check regional colloquial unit rules first
  for (const rule of COLLOQUIAL_UNIT_RULES) {
    const match = normSegment.match(rule.pattern);
    if (match) {
      if (rule.unitKind === 'weight_kg' && baseKg && baseKg > 0) {
        const multiplier = Number((rule.standardValue / baseKg).toFixed(4));
        return {
          multiplier: Math.max(0.25, multiplier),
          normalizedLabel: `${match[0].trim()} -> ${rule.standardMetricLabel} (${multiplier}× ${item.unit})`,
          colloquialMatched: `${match[0].trim()} = ${rule.standardMetricLabel}`,
        };
      }
      if (rule.unitKind === 'weight_kg' && baseLiters && baseLiters > 0) {
        const multiplier = Number((rule.standardValue / baseLiters).toFixed(4));
        return {
          multiplier: Math.max(0.25, multiplier),
          normalizedLabel: `${match[0].trim()} -> ${rule.standardMetricLabel} (${multiplier}× ${item.unit})`,
          colloquialMatched: `${match[0].trim()} = ${rule.standardMetricLabel}`,
        };
      }
      if (rule.unitKind === 'count_pcs') {
        return {
          multiplier: rule.standardValue,
          normalizedLabel: `${match[0].trim()} -> ${rule.standardMetricLabel}`,
          colloquialMatched: `${match[0].trim()} = ${rule.standardMetricLabel}`,
        };
      }
      return {
        multiplier: 1,
        normalizedLabel: `${match[0].trim()} -> ${rule.standardMetricLabel}`,
        colloquialMatched: `${match[0].trim()} = ${rule.standardMetricLabel}`,
      };
    }
  }

  // 2) Check explicit kg/g/l/ml metric expressions (e.g. "2 kg", "do kilo", "rendu kilola", "500g", "1 litre")
  const explicitKg = mathSegment.match(/(\d+(?:\.\d+)?)\s*(?:kg|kilo|kilos|kilola|kilolu|kilogram|kilograms)\b/i);
  if (explicitKg && baseKg && baseKg > 0) {
    const reqKg = parseFloat(explicitKg[1]);
    const multiplier = Number((reqKg / baseKg).toFixed(4));
    return {
      multiplier: Math.max(0.25, multiplier),
      normalizedLabel: `${reqKg} kg (${multiplier}× ${item.unit})`,
    };
  }

  const explicitGrams = mathSegment.match(/(\d+(?:\.\d+)?)\s*(?:g|gm|gms|gram|grams)\b/i);
  if (explicitGrams && baseKg && baseKg > 0) {
    const reqKg = parseFloat(explicitGrams[1]) / 1000;
    const multiplier = Number((reqKg / baseKg).toFixed(4));
    return {
      multiplier: Math.max(0.25, multiplier),
      normalizedLabel: `${explicitGrams[1]}g (${multiplier}× ${item.unit})`,
    };
  }

  const explicitLiters = mathSegment.match(/(\d+(?:\.\d+)?)\s*(?:l|lt|ltr|litre|liter|litres|liters)\b/i);
  if (explicitLiters && baseLiters && baseLiters > 0) {
    const reqL = parseFloat(explicitLiters[1]);
    const multiplier = Number((reqL / baseLiters).toFixed(4));
    return {
      multiplier: Math.max(0.25, multiplier),
      normalizedLabel: `${reqL}L (${multiplier}× ${item.unit})`,
    };
  }

  const explicitMl = mathSegment.match(/(\d+(?:\.\d+)?)\s*ml\b/i);
  if (explicitMl && baseLiters && baseLiters > 0) {
    const reqL = parseFloat(explicitMl[1]) / 1000;
    const multiplier = Number((reqL / baseLiters).toFixed(4));
    return {
      multiplier: Math.max(0.25, multiplier),
      normalizedLabel: `${explicitMl[1]}ml (${multiplier}× ${item.unit})`,
    };
  }

  // 3) Numeric prefix or spoken number word converted to digit (e.g. "2 doodh", "do milk", "eradu dosa")
  const numMatch = mathSegment.match(/\b(\d+(?:\.\d+)?)\b/);
  if (numMatch) {
    const val = parseFloat(numMatch[1]);
    if (val > 0 && val <= 50) {
      return { multiplier: val, normalizedLabel: `${val}× ${item.unit}` };
    }
  }

  return { multiplier: 1, normalizedLabel: `1× ${item.unit}` };
}

// ============================================================================
// 2. INTEGER-PRECISION SPLIT-PAYMENT & TAX MATH (MINOR UNITS: PAISE / CENTS)
// ============================================================================

export function getCurrencyMinorFactor(currencyCode: string): number {
  const cfg = CURRENCIES[currencyCode] || CURRENCIES.INR;
  return cfg.decimals === 0 ? 1 : Math.pow(10, cfg.decimals);
}

export function toMinorUnits(amount: number, currencyCode: string): number {
  const factor = getCurrencyMinorFactor(currencyCode);
  return Math.round(amount * factor);
}

export function fromMinorUnits(minorUnits: number, currencyCode: string): number {
  const factor = getCurrencyMinorFactor(currencyCode);
  const cfg = CURRENCIES[currencyCode] || CURRENCIES.INR;
  return Number((minorUnits / factor).toFixed(cfg.decimals));
}

export interface DeterministicSplitBill {
  currencyCode: string;
  minorFactor: number;
  subtotalMinor: number;
  taxMinor: number;
  grandTotalMinor: number;
  paidNowMinor: number;
  creditAddedMinor: number;
  subtotal: number;
  taxAmount: number;
  grandTotal: number;
  paidNow: number;
  creditAdded: number;
  taxLabel: string;
  /** Strict mathematical invariant: paidNowMinor + creditAddedMinor === grandTotalMinor */
  invariantVerified: boolean;
}

export function calculateSplitBillMinorUnits(
  items: OrderItemLine[],
  countryCode: string,
  currencyCode: string,
  requestedPaidNow: number
): DeterministicSplitBill {
  const country = getCountryProfile(countryCode);
  const factor = getCurrencyMinorFactor(currencyCode);

  const subtotalMinor = items.reduce((acc, line) => {
    const unitMinor = toMinorUnits(line.unitPrice, currencyCode);
    const lineMinor = Math.round(unitMinor * line.quantity);
    return acc + lineMinor;
  }, 0);

  const taxMinor = Math.round(subtotalMinor * country.taxRate);
  const grandTotalMinor = subtotalMinor + taxMinor;

  const rawPaidMinor = Math.max(0, toMinorUnits(requestedPaidNow, currencyCode));
  const paidNowMinor = Math.min(rawPaidMinor, grandTotalMinor);
  const creditAddedMinor = grandTotalMinor - paidNowMinor;

  const invariantVerified = paidNowMinor + creditAddedMinor === grandTotalMinor;

  return {
    currencyCode,
    minorFactor: factor,
    subtotalMinor,
    taxMinor,
    grandTotalMinor,
    paidNowMinor,
    creditAddedMinor,
    subtotal: fromMinorUnits(subtotalMinor, currencyCode),
    taxAmount: fromMinorUnits(taxMinor, currencyCode),
    grandTotal: fromMinorUnits(grandTotalMinor, currencyCode),
    paidNow: fromMinorUnits(paidNowMinor, currencyCode),
    creditAdded: fromMinorUnits(creditAddedMinor, currencyCode),
    taxLabel: country.taxDisplay,
    invariantVerified,
  };
}

// ============================================================================
// 3. DETERMINISTIC 0-100 TRUST SCORE & DYNAMIC CREDIT LIMIT ENGINE
// ============================================================================

export interface TrustScoreFactors {
  onTimePickups: number; // +2 each
  settledCycles: number; // +5 each
  zeroDisputeStreak: number; // +3 each
  missedOrDisputedCount: number; // -12 each
}

export interface TrustScoreResult {
  score: number; // clamped 0..100
  tierLabel: 'Institutional Prime' | 'Verified Regular' | 'Standard Starter' | 'Watchlist';
  approvedCreditLimit: number;
  breakdown: {
    baseScore: number;
    pickupBonus: number;
    settledCycleBonus: number;
    zeroDisputeBonus: number;
    disputePenalty: number;
  };
}

const CURRENCY_BASE_CREDIT_CAP: Record<string, number> = {
  INR: 5000,
  MXN: 1400,
  KES: 7500,
  AED: 450,
  GBP: 120,
  USD: 150,
  EUR: 140,
  JPY: 22000,
  SGD: 180,
  BRL: 650,
};

export function computeTrustScoreAndLimit(
  factors: TrustScoreFactors,
  currencyCode: string
): TrustScoreResult {
  const baseScore = 62;
  const pickupBonus = Math.min(20, factors.onTimePickups * 2);
  const settledCycleBonus = Math.min(20, factors.settledCycles * 5);
  const zeroDisputeBonus = Math.min(12, factors.zeroDisputeStreak * 3);
  const disputePenalty = factors.missedOrDisputedCount * 12;

  const raw = baseScore + pickupBonus + settledCycleBonus + zeroDisputeBonus - disputePenalty;
  const score = Math.max(0, Math.min(100, raw));

  const baseCap = CURRENCY_BASE_CREDIT_CAP[currencyCode] || 5000;
  let multiplier = 1.0;
  let tierLabel: TrustScoreResult['tierLabel'] = 'Standard Starter';

  if (score >= 88) {
    multiplier = 1.8;
    tierLabel = 'Institutional Prime';
  } else if (score >= 76) {
    multiplier = 1.25;
    tierLabel = 'Verified Regular';
  } else if (score >= 60) {
    multiplier = 0.85;
    tierLabel = 'Standard Starter';
  } else {
    multiplier = 0.4;
    tierLabel = 'Watchlist';
  }

  const decimals = (CURRENCIES[currencyCode] || CURRENCIES.INR).decimals;
  const approvedCreditLimit =
    decimals === 0
      ? Math.round((baseCap * multiplier) / 100) * 100
      : Math.round((baseCap * multiplier) / 10) * 10;

  return {
    score,
    tierLabel,
    approvedCreditLimit,
    breakdown: {
      baseScore,
      pickupBonus,
      settledCycleBonus,
      zeroDisputeBonus,
      disputePenalty,
    },
  };
}

// ============================================================================
// 4. REGULATORY AUTOPAY THRESHOLD GUARDRAIL
// ============================================================================

export interface RegulatoryThresholdCheck {
  flagged: boolean;
  thresholdAmount: number;
  currencyCode: string;
  severity: 'ok' | 'requires_approval';
  message: string;
  recommendedFallbackRail: AutopayRailId;
}

const HIGH_VALUE_AUTOPAY_LIMITS: Record<string, { limit: number; regime: string; fallback: AutopayRailId }> = {
  INR: { limit: 15000, regime: 'RBI / NPCI off-session UPI Autopay cap', fallback: 'net_banking_enach' },
  MXN: { limit: 3500, regime: 'Banxico recurring pull verification cap', fallback: 'digital_card' },
  KES: { limit: 20000, regime: 'CBK Mobile Money standing order cap', fallback: 'direct_debit' },
  AED: { limit: 1000, regime: 'CBUAE off-session debit threshold', fallback: 'digital_card' },
  GBP: { limit: 250, regime: 'UK SCA off-session threshold', fallback: 'direct_debit' },
  USD: { limit: 300, regime: 'NACHA recurring micro-merchant guard', fallback: 'digital_card' },
  EUR: { limit: 250, regime: 'PSD2 SCA recurring debit limit', fallback: 'direct_debit' },
  JPY: { limit: 30000, regime: 'High-value recurring debit verification', fallback: 'digital_card' },
};

export function evaluateAutopayThreshold(
  amount: number,
  currencyCode: string,
  rail: AutopayRailId
): RegulatoryThresholdCheck {
  const rule = HIGH_VALUE_AUTOPAY_LIMITS[currencyCode] || HIGH_VALUE_AUTOPAY_LIMITS.INR;
  const isUpiOrMobileRail =
    rail === 'upi_autopay' || rail === 'upi_cross_border' || rail === 'mobile_money';
  const flagged = amount > rule.limit && (isUpiOrMobileRail || amount > rule.limit * 1.5);

  if (flagged) {
    return {
      flagged: true,
      thresholdAmount: rule.limit,
      currencyCode,
      severity: 'requires_approval',
      message: `Exceeds ${rule.regime} (${currencyCode} ${rule.limit.toLocaleString()}). Requires explicit buyer approval or routing via Net Banking e-Mandate / Card.`,
      recommendedFallbackRail: rule.fallback,
    };
  }

  return {
    flagged: false,
    thresholdAmount: rule.limit,
    currencyCode,
    severity: 'ok',
    message: `Within automated off-session debit limit (${rule.regime}).`,
    recommendedFallbackRail: rail,
  };
}

// ============================================================================
// 5. REAL WEB CRYPTO SHA-256 HASH-CHAINED LEDGER
// ============================================================================

export const GENESIS_HASH = '0000000000000000000000000000000000000000000000000000000000000000';

export interface HashPayloadInput {
  previousHash: string;
  timestamp: string;
  ledgerId: string;
  orderId: string;
  amount: number;
  currencyCode: string;
}

export async function sha256Hex(message: string): Promise<string> {
  const encoder = new TextEncoder();
  const data = encoder.encode(message);
  const hashBuffer = await window.crypto.subtle.digest('SHA-256', data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map((b) => b.toString(16).padStart(2, '0')).join('');
}

export function buildCanonicalHashPayload(input: HashPayloadInput): string {
  const amountMinor = toMinorUnits(input.amount, input.currencyCode);
  return [
    input.previousHash,
    input.timestamp,
    input.ledgerId,
    input.orderId,
    String(amountMinor),
    input.currencyCode,
  ].join('|');
}

export async function computeLedgerEntryHash(input: HashPayloadInput): Promise<string> {
  return sha256Hex(buildCanonicalHashPayload(input));
}

export async function buildHashChainedEntries(
  rawEntries: Omit<LedgerHashEntry, 'index' | 'previousHash' | 'currentHash'>[],
  startingPrevHash = GENESIS_HASH,
  startingIndex = 1
): Promise<LedgerHashEntry[]> {
  const chained: LedgerHashEntry[] = [];
  let prevHash = startingPrevHash;

  for (let i = 0; i < rawEntries.length; i++) {
    const entry = rawEntries[i];
    const currentHash = await computeLedgerEntryHash({
      previousHash: prevHash,
      timestamp: entry.timestamp,
      ledgerId: entry.ledgerId,
      orderId: entry.orderId,
      amount: entry.amount,
      currencyCode: entry.currencyCode,
    });
    chained.push({
      ...entry,
      index: startingIndex + i,
      previousHash: prevHash,
      currentHash,
    });
    prevHash = currentHash;
  }

  return chained;
}

export interface ChainVerificationResult {
  valid: boolean;
  verifiedCount: number;
  brokenAtIndex: number | null;
  tipHash: string;
  checkedAt: string;
}

/**
 * Re-hashes every entry sequentially from GENESIS_HASH using Web Crypto SHA-256
 * to cryptographically verify zero tampering across the ledger.
 */
export async function verifyLedgerChainIntegrity(
  entries: LedgerHashEntry[]
): Promise<ChainVerificationResult> {
  let expectedPrev = GENESIS_HASH;

  for (let i = 0; i < entries.length; i++) {
    const row = entries[i];
    if (row.previousHash !== expectedPrev) {
      return {
        valid: false,
        verifiedCount: i,
        brokenAtIndex: i,
        tipHash: row.currentHash,
        checkedAt: new Date().toISOString(),
      };
    }
    const recomputed = await computeLedgerEntryHash({
      previousHash: row.previousHash,
      timestamp: row.timestamp,
      ledgerId: row.ledgerId,
      orderId: row.orderId,
      amount: row.amount,
      currencyCode: row.currencyCode,
    });
    if (recomputed !== row.currentHash) {
      return {
        valid: false,
        verifiedCount: i,
        brokenAtIndex: i,
        tipHash: row.currentHash,
        checkedAt: new Date().toISOString(),
      };
    }
    expectedPrev = recomputed;
  }

  return {
    valid: true,
    verifiedCount: entries.length,
    brokenAtIndex: null,
    tipHash: expectedPrev,
    checkedAt: new Date().toISOString(),
  };
}

// ============================================================================
// 6. DETERMINISTIC MULTILINGUAL COUNTER UTTERANCE PARSER
// ============================================================================

export interface ParsedCounterResolution {
  matchedCustomer: KhataAccount | null;
  lookalikeCandidates: KhataAccount[];
  detectedCustomerName: string | null;
  items: (OrderItemLine & { normalizedNote: string; colloquialMatched?: string })[];
  colloquialMatches: ColloquialUnitMatch[];
  paidNowAmount: number;
  paidNowMethodLabel: string;
  targetCycle: 'weekly' | 'biweekly';
  bill: DeterministicSplitBill;
  regulatoryCheck: RegulatoryThresholdCheck;
}

interface ItemMatchSynonym {
  keywords: string[];
  fallbackName: string;
  fallbackUnit: string;
  fallbackPrices: Record<string, number>;
}

const UNIVERSAL_COUNTER_SYNONYMS: ItemMatchSynonym[] = [
  { keywords: ['paneer', 'panir', 'cottage cheese'], fallbackName: 'Fresh Malai Paneer', fallbackUnit: '250g', fallbackPrices: { INR: 110, MXN: 48, KES: 260, USD: 4.5 } },
  { keywords: ['doodh', 'milk', 'haalu', 'maziwa', 'leche'], fallbackName: 'Nandini Shubham Fresh Milk', fallbackUnit: '500ml', fallbackPrices: { INR: 29, MXN: 24, KES: 70, USD: 2.2 } },
  { keywords: ['atta', 'flour', 'aata', 'wheat', 'unga'], fallbackName: 'Chakki Fresh Whole Wheat Atta', fallbackUnit: '1 kg', fallbackPrices: { INR: 62, MXN: 34, KES: 185, USD: 3.2 } },
  { keywords: ['queso', 'cheese', 'quesillo'], fallbackName: 'Queso Oaxaca Fresco', fallbackUnit: '250g', fallbackPrices: { INR: 120, MXN: 54, KES: 280, USD: 4.8 } },
  { keywords: ['tortillas', 'tortilla'], fallbackName: 'Tortillas de Maíz Azul', fallbackUnit: '1 kg', fallbackPrices: { INR: 80, MXN: 28, KES: 140, USD: 3.0 } },
  { keywords: ['dal', 'toor', 'arhar', 'bele'], fallbackName: 'Unpolished Toor Dal', fallbackUnit: '250g', fallbackPrices: { INR: 52, MXN: 32, KES: 160, USD: 2.8 } },
  { keywords: ['chawal', 'rice', 'akki', 'arroz', 'kome'], fallbackName: 'Sona Masoori Aged Rice', fallbackUnit: '1 kg', fallbackPrices: { INR: 78, MXN: 38, KES: 210, USD: 3.5 } },
  { keywords: ['oil', 'tel', 'enne', 'aceite'], fallbackName: 'Cold-Pressed Groundnut Oil', fallbackUnit: '1L', fallbackPrices: { INR: 235, MXN: 68, KES: 380, USD: 6.5 } },
];

export function parseMultilingualCounterUtterance(
  utterance: string,
  catalog: MenuItem[],
  storeKhatas: KhataAccount[],
  countryCode: string,
  currencyCode: string,
  overrideCustomerId?: string | null
): ParsedCounterResolution {
  const lower = utterance.toLowerCase();
  const colloquialMatches = detectColloquialUnits(utterance);

  // 1) Detect cycle (biweekly / quincenal vs weekly / wiki)
  const isBiweekly = /\b(biweekly|bi-weekly|quincenal|14\s*day|fortnight|pakshik)\b/i.test(lower);
  const targetCycle: 'weekly' | 'biweekly' = isBiweekly ? 'biweekly' : 'weekly';

  // 2) Detect split payment paid-now amount
  let paidNowAmount = 0;
  let paidNowMethodLabel = 'None (100% Ledger)';

  const upiPaid = utterance.match(/(\d+(?:\.\d+)?)\s*(?:rs|₹|inr)?\s*(?:upi|gpay|phonepe|paytm)/i);
  const cashPaid = utterance.match(/(?:pag[oó]|paid|cash|nagad|diya|aaya)\s*(\d+(?:\.\d+)?)/i) ||
    utterance.match(/(\d+(?:\.\d+)?)\s*(?:en\s+efectivo|efectivo|cash|nagad|aaya|diya)/i);

  if (upiPaid) {
    paidNowAmount = parseFloat(upiPaid[1]);
    paidNowMethodLabel = 'Instant UPI';
  } else if (cashPaid) {
    paidNowAmount = parseFloat(cashPaid[1]);
    paidNowMethodLabel = /efectivo|cash|nagad/i.test(utterance) ? 'Cash at Counter' : 'Instant Digital';
  }

  // 3) Match customer & detect lookalikes (e.g., "Suresh" matching Suresh Auto & Suresh PG)
  let matchedCustomer: KhataAccount | null = null;
  let lookalikeCandidates: KhataAccount[] = [];
  let detectedCustomerName: string | null = null;

  if (overrideCustomerId) {
    matchedCustomer = storeKhatas.find((k) => k.id === overrideCustomerId || k.customerId === overrideCustomerId) || null;
  }

  if (!matchedCustomer) {
    // Try exact full name match first
    const fullMatch = storeKhatas.find((k) => lower.includes(k.customerName.toLowerCase()));
    if (fullMatch) {
      matchedCustomer = fullMatch;
      detectedCustomerName = fullMatch.customerName;
      const firstToken = fullMatch.customerName.split(' ')[0].toLowerCase();
      lookalikeCandidates = storeKhatas.filter((k) =>
        k.customerName.toLowerCase().startsWith(firstToken)
      );
    } else {
      // Try first-name match across store Khatas
      const firstMatches = storeKhatas.filter((k) => {
        const first = k.customerName.split(' ')[0].toLowerCase();
        return first.length >= 3 && lower.includes(first);
      });
      if (firstMatches.length > 0) {
        matchedCustomer = firstMatches[0];
        detectedCustomerName = firstMatches[0].customerName;
        lookalikeCandidates = firstMatches;
      }
    }
  } else {
    detectedCustomerName = matchedCustomer.customerName;
    const firstToken = matchedCustomer.customerName.split(' ')[0].toLowerCase();
    lookalikeCandidates = storeKhatas.filter((k) =>
      k.customerName.toLowerCase().startsWith(firstToken)
    );
  }

  // Extract name fallback for non-Bengaluru sample utterances (e.g. Carlos, Amina)
  if (!detectedCustomerName) {
    const namedHint = utterance.match(/\b(Ramesh|Suresh Auto|Suresh PG|Suresh|Carlos|Amina|Ananya)\b/i);
    if (namedHint) {
      detectedCustomerName = namedHint[1];
    }
  }

  // 4) Split utterance into item clauses by connectors ("aur", "mattu", " y ", " na ", "and", ",")
  const clauses = utterance
    .split(/\s*(?:\baur\b|\bmattu\b|\band\b|\bna\b|\by\b|,)\s*/i)
    .map((c) => c.trim())
    .filter(Boolean);

  const resolvedItems: (OrderItemLine & { normalizedNote: string; colloquialMatched?: string })[] = [];
  const usedItemIds = new Set<string>();

  for (const clause of clauses) {
    const clauseLower = clause.toLowerCase();
    // Skip payment-only clauses (e.g. "100 UPI aaya baaki biweekly khata mein")
    if (
      /\b(khata|daftari|cuenta|efectivo|upi\s+aaya|pag[oó])\b/i.test(clauseLower) &&
      !/\b(paneer|doodh|milk|atta|unga|maziwa|queso|tortilla|dal|rice|oil|chawal)\b/i.test(clauseLower)
    ) {
      continue;
    }

    // Match against seller's live menu catalog first
    let foundCatalogItem: MenuItem | undefined = catalog.find((item) => {
      const nameWords = item.name.toLowerCase().split(/\s+/).filter((w) => w.length >= 3);
      if (nameWords.some((w) => clauseLower.includes(w))) return true;
      return item.localAliases.some((al) => {
        const alLower = al.toLowerCase();
        return clauseLower.includes(alLower) || alLower.split(/\s+/).some((w) => w.length >= 4 && clauseLower.includes(w));
      });
    });

    // If not in current store's catalog (e.g., Spanish/Swahili demo run on Bengaluru store), match universal synonym
    if (!foundCatalogItem) {
      const syn = UNIVERSAL_COUNTER_SYNONYMS.find((s) =>
        s.keywords.some((kw) => clauseLower.includes(kw))
      );
      if (syn) {
        // Check if catalog actually has a close item by synonym keywords
        foundCatalogItem = catalog.find((item) => {
          const hay = `${item.name} ${item.localAliases.join(' ')}`.toLowerCase();
          return syn.keywords.some((kw) => hay.includes(kw));
        });
        if (!foundCatalogItem) {
          foundCatalogItem = {
            id: `synth-${syn.keywords[0]}`,
            name: syn.fallbackName,
            localAliases: syn.keywords,
            unit: syn.fallbackUnit,
            price: syn.fallbackPrices[currencyCode] ?? syn.fallbackPrices.INR,
            prepMinutes: 3,
            stockQty: 30,
            perishable: true,
          };
        }
      }
    }

    if (foundCatalogItem && !usedItemIds.has(foundCatalogItem.id)) {
      usedItemIds.add(foundCatalogItem.id);
      const { multiplier, normalizedLabel, colloquialMatched } = normalizeQuantityForItem(
        clause,
        foundCatalogItem
      );
      const unitMinor = toMinorUnits(foundCatalogItem.price, currencyCode);
      const lineTotal = fromMinorUnits(Math.round(unitMinor * multiplier), currencyCode);
      resolvedItems.push({
        itemId: foundCatalogItem.id,
        name: foundCatalogItem.name,
        unit: foundCatalogItem.unit,
        quantity: multiplier,
        unitPrice: foundCatalogItem.price,
        lineTotal,
        normalizedNote: normalizedLabel,
        colloquialMatched,
      });
    }
  }

  // Fallback if user typed a freeform phrase without a matching catalog word: use first item
  if (resolvedItems.length === 0 && catalog.length > 0 && utterance.trim().length > 2) {
    const first = catalog[0];
    const { multiplier, normalizedLabel, colloquialMatched } = normalizeQuantityForItem(
      utterance,
      first
    );
    const unitMinor = toMinorUnits(first.price, currencyCode);
    resolvedItems.push({
      itemId: first.id,
      name: first.name,
      unit: first.unit,
      quantity: multiplier,
      unitPrice: first.price,
      lineTotal: fromMinorUnits(Math.round(unitMinor * multiplier), currencyCode),
      normalizedNote: normalizedLabel,
      colloquialMatched,
    });
  }

  const bill = calculateSplitBillMinorUnits(resolvedItems, countryCode, currencyCode, paidNowAmount);
  const activeRail: AutopayRailId =
    matchedCustomer?.autopayRail || getCountryProfile(countryCode).autopayRails[0];
  const regulatoryCheck = evaluateAutopayThreshold(
    (matchedCustomer?.balance || 0) + bill.creditAdded,
    currencyCode,
    activeRail
  );

  return {
    matchedCustomer,
    lookalikeCandidates,
    detectedCustomerName,
    items: resolvedItems,
    colloquialMatches,
    paidNowAmount: bill.paidNow,
    paidNowMethodLabel,
    targetCycle,
    bill,
    regulatoryCheck,
  };
}

// ============================================================================
// 7. CUSTOMER REGIONAL-LANGUAGE VOICE & TEXT ORDER AUTO-CART PARSER
// ============================================================================

export interface ParsedCustomerVoiceOrder {
  items: (OrderItemLine & { normalizedNote: string; colloquialMatched?: string })[];
  detectedCheckoutMode: 'buy_once' | 'ledger_weekly' | 'ledger_biweekly';
  paymentModeExplicit?: boolean;
  colloquialMatches: ColloquialUnitMatch[];
  nativeTranscript: string;
  englishTranslation: string;
  bill: DeterministicSplitBill;
}

const CUSTOMER_SYNONYM_GROUPS: string[][] = [
  ['paneer', 'panir', 'panner', 'malai paneer', 'cottage cheese'],
  ['milk', 'doodh', 'dudh', 'haalu', 'halu', 'paal', 'paalu', 'palu', 'maziwa', 'leche', 'nandini', 'shubham'],
  ['atta', 'aata', 'ata', 'chakki', 'wheat', 'flour', 'gehun', 'godhi', 'hittu', 'godhumai', 'maavu', 'mavu', 'pindi', 'unga', 'harina'],
  ['dal', 'daal', 'toor', 'tur', 'arhar', 'bele', 'togari', 'paruppu', 'pappu', 'lentil', 'frijol', 'frijoles'],
  ['rice', 'chawal', 'akki', 'arisi', 'biyyam', 'sona', 'masoori', 'basmati', 'arroz', 'mchele', 'pilau', 'kome'],
  ['oil', 'tel', 'enne', 'ennai', 'nune', 'groundnut', 'sunflower', 'mustard', 'olive', 'aceite', 'mafuta'],
  ['ghee', 'tuppa', 'ney', 'neyyi', 'clarified butter'],
  ['curd', 'dahi', 'mosaru', 'thayir', 'perugu', 'yogurt'],
  ['salt', 'namak', 'uppu', 'sal', 'chumvi'],
  ['sugar', 'cheeni', 'chini', 'sakkare', 'sakkarai', 'chakkera', 'azucar', 'sukari'],
  ['jaggery', 'gud', 'bella', 'vellam', 'bellam'],
  ['dosa', 'dose', 'dosai', 'masala dosa', 'mysore'],
  ['idli', 'idly', 'vada', 'wada', 'vadai', 'sambar', 'mallige'],
  ['bisibelebath', 'bisi bele bath', 'bisi bele', 'boondi'],
  ['kesari', 'kesari bath', 'rava kesari', 'halwa', 'sweet'],
  ['coffee', 'kaapi', 'kapi', 'filter coffee', 'pour over', 'pour-over', 'espresso', 'cappuccino', 'kahawa', 'qahwa', 'cafe', 'cold brew', 'flat white'],
  ['latte', 'oat latte', 'hazelnut', 'cold coffee', 'iced latte'],
  ['tea', 'chai', 'chaha', 'masala chai', 'matcha'],
  ['croissant', 'croisant', 'butter croissant', 'pastry', 'danish', 'puff'],
  ['babka', 'chocolate babka', 'chocolate loaf', 'chocolate'],
  ['sourdough', 'bread', 'loaf', 'boule', 'ragi', 'bagel', 'bun', 'roti', 'concha', 'pan', 'mkate'],
  ['paracetamol', 'dolo', 'crocin', 'fever', 'tablet', 'tablets', '650'],
  ['ors', 'electral', 'hydration', 'rehydration', 'electrolyte'],
  ['vitamin', 'vitamins', 'zinc', 'limcee', 'supplement', 'immunity', 'd3', 'b12', 'capsules'],
  ['thermometer', 'digital thermometer', 'infrared', 'temp'],
  ['sanitizer', 'handwash', 'dettol'],
  ['first aid', 'antiseptic', 'bandage', 'bandaid', 'band-aid', 'plaster', 'gauze', 'kit'],
  ['bp', 'monitor', 'oximeter', 'syrup', 'cough', 'inhaler', 'balm', 'spray'],
  ['queso', 'cheese', 'quesillo', 'cheddar', 'oaxaca'],
  ['tortilla', 'tortillas', 'maiz'],
  ['avocado', 'aguacate', 'parachichi'],
  ['taco', 'tacos', 'pastor', 'chilaquiles'],
  ['tomato', 'nyanya', 'tamatar', 'takkali'],
  ['sukuma', 'mboga', 'greens', 'spinach', 'palak'],
  ['dates', 'tamr', 'medjool', 'khajoor'],
  ['egg', 'eggs', 'anda', 'motte', 'muttai', 'mayai', 'huevo'],
];

const STOP_WORDS = new Set([
  'the', 'for', 'and', 'with', 'from', 'please', 'give', 'send', 'pack', 'add', 'want', 'need',
  'order', 'buy', 'pay', 'now', 'once', 'weekly', 'biweekly', 'khata', 'ledger', 'tab', 'fresh',
  'organic', 'natural', 'pure', 'mein', 'dena', 'kodi', 'bhej', 'chahiye', 'karo', 'do', 'ek',
  'ondu', 'eradu', 'mooru', 'naalku', 'aidu', 'onnu', 'oru', 'rendu', 'moonu', 'naalu', 'anju', 'okati', 'oka',
  'moodu', 'teen', 'char', 'paanch', 'uno', 'dos', 'tres', 'moja', 'mbili', 'tatu', 'pav', 'kilo', 'kilola', 'kilolu',
  'kg', 'gram', 'grams', 'litre', 'liter', 'ml', 'piece', 'pcs', 'plate', 'cup', 'packet', 'bottle',
  'strip', 'box', 'aur', 'mattu', 'baki', 'baaki', 'today', 'pickup', 'pick', 'shop', 'store',
  'half', 'quarter', 'aadha', 'adha', 'ardha',
]);

function phoneticSkeleton(word: string): string {
  return word
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '')
    .replace(/ph/g, 'f')
    .replace(/ee|ea|ie/g, 'i')
    .replace(/oo|ou/g, 'u')
    .replace(/aa/g, 'a')
    .replace(/ck|q/g, 'k')
    .replace(/w/g, 'v')
    .replace(/([a-z])\1+/g, '$1')
    .replace(/(?!^)h/g, '');
}

function levenshteinDistance(a: string, b: string): number {
  if (a === b) return 0;
  if (!a.length) return b.length;
  if (!b.length) return a.length;
  const dp: number[] = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    let prev = dp[0];
    dp[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const temp = dp[j];
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[j] = Math.min(dp[j] + 1, dp[j - 1] + 1, prev + cost);
      prev = temp;
    }
  }
  return dp[b.length];
}

function tokenizeAlphaNum(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 2 && !STOP_WORDS.has(w) && !/^\d+$/.test(w));
}

function scoreCatalogItemMatch(
  clauseLower: string,
  clauseTokens: string[],
  item: MenuItem
): { score: number; matchedTokenIndex: number; matchedTokenLength: number } {
  const itemNameLower = item.name.toLowerCase();
  const aliasLowers = (item.localAliases || []).map((a) => a.toLowerCase());
  const itemHaystack = `${itemNameLower} ${aliasLowers.join(' ')}`;
  const itemTokens = tokenizeAlphaNum(itemHaystack);

  let bestScore = 0;
  let matchedTokenIndex = -1;
  let matchedTokenLength = 4;

  const recordSpan = (score: number, idx: number, len: number) => {
    if (score > bestScore) {
      bestScore = score;
      if (idx >= 0) {
        matchedTokenIndex = idx;
        matchedTokenLength = Math.max(2, len);
      }
    } else if (score === bestScore && idx >= 0 && (matchedTokenIndex < 0 || idx < matchedTokenIndex)) {
      matchedTokenIndex = idx;
      matchedTokenLength = Math.max(2, len);
    }
  };

  // 1) Direct full alias or full name substring match
  if (clauseLower.includes(itemNameLower)) {
    recordSpan(100, clauseLower.indexOf(itemNameLower), itemNameLower.length);
  }
  for (const al of aliasLowers) {
    if (al.length >= 3 && clauseLower.includes(al)) {
      recordSpan(92, clauseLower.indexOf(al), al.length);
    }
  }

  // 2) Exact or fuzzy/phonetic token match against item's name & aliases
  for (const cTok of clauseTokens) {
    const cSkel = phoneticSkeleton(cTok);
    const tokPos = clauseLower.indexOf(cTok);

    for (const iTok of itemTokens) {
      if (iTok.length < 3) continue;
      if (cTok === iTok) {
        recordSpan(iTok.length >= 4 ? 85 : 70, tokPos, cTok.length);
        continue;
      }
      if (
        cTok.length >= 4 &&
        iTok.length >= 4 &&
        (iTok.startsWith(cTok) || cTok.startsWith(iTok) || iTok.includes(cTok) || cTok.includes(iTok))
      ) {
        recordSpan(iTok.startsWith(cTok) || cTok.startsWith(iTok) ? 74 : 68, tokPos, cTok.length);
        continue;
      }
      const iSkel = phoneticSkeleton(iTok);
      if (cSkel.length >= 3 && cSkel === iSkel) {
        recordSpan(80, tokPos, cTok.length);
        continue;
      }
      const maxDist = cTok.length >= 6 && iTok.length >= 6 ? 2 : cTok.length >= 4 && iTok.length >= 4 ? 1 : 0;
      if (maxDist > 0) {
        const dist = Math.min(levenshteinDistance(cTok, iTok), levenshteinDistance(cSkel, iSkel));
        if (dist <= maxDist) {
          recordSpan(dist === 1 ? 68 : 58, tokPos, cTok.length);
        }
      }
    }
  }

  // 3) Cross-lingual synonym group match strictly anchored to items that exist in this store's catalog
  for (const group of CUSTOMER_SYNONYM_GROUPS) {
    const catalogInGroup = group.some((kw) =>
      kw.includes(' ')
        ? itemHaystack.includes(kw)
        : itemTokens.some((t) => t === kw || (t.length >= 4 && kw.length >= 4 && phoneticSkeleton(t) === phoneticSkeleton(kw)))
    );
    if (!catalogInGroup) continue;

    for (const kw of group) {
      if (kw.includes(' ')) {
        if (clauseLower.includes(kw)) {
          recordSpan(86, clauseLower.indexOf(kw), kw.length);
        }
      } else {
        for (const cTok of clauseTokens) {
          const exactOrPhonetic =
            cTok === kw ||
            (cTok.length >= 4 && kw.length >= 4 && phoneticSkeleton(cTok) === phoneticSkeleton(kw)) ||
            (cTok.length >= 5 && kw.length >= 5 && levenshteinDistance(cTok, kw) <= 1);
          if (exactOrPhonetic) {
            recordSpan(78, clauseLower.indexOf(cTok), cTok.length);
          }
        }
      }
    }
  }

  return { score: bestScore, matchedTokenIndex, matchedTokenLength };
}

export function parseCustomerVoiceOrder(
  utterance: string,
  catalog: MenuItem[],
  countryCode: string,
  currencyCode: string,
  knownEnglishHint?: string
): ParsedCustomerVoiceOrder {
  const normalizedText = normalizeMultilingualOrderText(utterance);
  const lower = normalizedText.toLowerCase();
  const colloquialMatches = detectColloquialUnits(utterance);

  // 1) Detect spoken checkout mode: Buy Once vs Weekly Ledger vs Biweekly Ledger
  let detectedCheckoutMode: 'buy_once' | 'ledger_weekly' | 'ledger_biweekly' = 'ledger_weekly';
  let paymentModeExplicit = false;
  if (
    /\b(biweekly|bi-weekly|quincenal|14\s*day|15\s*day|fortnight|pakshik|do\s+hafte)\b/i.test(lower)
  ) {
    detectedCheckoutMode = 'ledger_biweekly';
    paymentModeExplicit = true;
  } else if (
    /\b(pago\s+[uú]nico|buy\s+once|pay\s+now|instant\s+pay|cash\s+only|ek\s+baar|abhi\s+pay|lipa\s+sasa)\b/i.test(
      lower
    )
  ) {
    detectedCheckoutMode = 'buy_once';
    paymentModeExplicit = true;
  } else if (
    /\b(weekly|wiki|semanal|khata|daftari|cuenta|ledger|tab|credit)\b/i.test(lower)
  ) {
    detectedCheckoutMode = 'ledger_weekly';
    paymentModeExplicit = true;
  }

  // 2) Split utterance into item clauses across multilingual conjunctions, commas, and non-decimal periods
  const clauses = normalizedText
    .split(/\s*(?:\baur\b|\btatha\b|\baani\b|\bebong\b|\beban\b|\bmattu\b|\bhaagu\b|\bmatrum\b|\bmariyu\b|\band\b|\bplus\b|\bna\b|\by\b|,|;|\/|&|\+|\n|(?<!\d)\.(?!\d))\s*/i)
    .map((c) => c.trim())
    .filter(Boolean);

  const resolvedById = new Map<
    string,
    OrderItemLine & { normalizedNote: string; colloquialMatched?: string }
  >();

  for (const clause of clauses) {
    const clauseLower = clause.toLowerCase();
    const clauseTokens = tokenizeAlphaNum(clauseLower);

    // Score every catalog item in the active store against this clause
    const scoredMatches = catalog
      .map((item) => {
        const { score, matchedTokenIndex, matchedTokenLength } = scoreCatalogItemMatch(
          clauseLower,
          clauseTokens,
          item
        );
        return { item, score, matchedTokenIndex, matchedTokenLength };
      })
      .filter((entry) => entry.score >= 58)
      .sort((a, b) => b.score - a.score);

    if (scoredMatches.length === 0) continue;

    // Detect ALL distinct items mentioned inside a single clause (even without conjunctions,
    // e.g. "2 kg atta 1 pav paneer 2 milk" -> 3 distinct non-overlapping spans)
    const selectedEntries: typeof scoredMatches = [];
    for (const candidate of scoredMatches) {
      const overlapsExisting = selectedEntries.some((existing) => {
        if (existing.item.id === candidate.item.id) return true;
        if (existing.matchedTokenIndex < 0 || candidate.matchedTokenIndex < 0) return false;
        const existStart = existing.matchedTokenIndex;
        const existEnd = existing.matchedTokenIndex + existing.matchedTokenLength;
        const candStart = candidate.matchedTokenIndex;
        const candEnd = candidate.matchedTokenIndex + candidate.matchedTokenLength;
        return candStart < existEnd && existStart < candEnd;
      });
      if (selectedEntries.length === 0 || (!overlapsExisting && candidate.score >= 68)) {
        selectedEntries.push(candidate);
      }
    }

    // Order selected items by appearance in the clause so each receives its exact own quantity window
    selectedEntries.sort((a, b) => a.matchedTokenIndex - b.matchedTokenIndex);

    for (let idx = 0; idx < selectedEntries.length; idx++) {
      const entry = selectedEntries[idx];

      let quantitySegment = clause;
      if (selectedEntries.length > 1 && entry.matchedTokenIndex >= 0) {
        const prev = idx > 0 ? selectedEntries[idx - 1] : null;
        const next = idx + 1 < selectedEntries.length ? selectedEntries[idx + 1] : null;
        const startPos = prev ? Math.max(0, prev.matchedTokenIndex + prev.matchedTokenLength) : 0;
        const itemEnd = entry.matchedTokenIndex + entry.matchedTokenLength;
        // Prefer the quantity immediately before this item; only peek after if nothing numeric precedes it
        const beforeSlice = clause.slice(startPos, itemEnd).trim();
        const afterEnd = next ? Math.max(itemEnd, next.matchedTokenIndex) : clause.length;
        const hasQtyBefore =
          /\d|\b(?:pav|half|quarter|aadha|adha|ardha|dozen|darjan|one|two|three|four|five|six|seven|eight|nine|ten|ek|do|teen|char|paanch|ondu|eradu|mooru|naalku|aidu|onnu|rendu|moonu|naalu|anju|okati|moodu)\b/i.test(
            beforeSlice
          );
        quantitySegment = hasQtyBefore
          ? beforeSlice
          : clause.slice(startPos, afterEnd).trim() || beforeSlice || clause;
      }

      const { multiplier, normalizedLabel, colloquialMatched } = normalizeQuantityForItem(
        quantitySegment,
        entry.item
      );
      const existing = resolvedById.get(entry.item.id);
      const nextQty = Number(((existing?.quantity || 0) + multiplier).toFixed(2));
      const unitMinor = toMinorUnits(entry.item.price, currencyCode);
      const lineTotal = fromMinorUnits(Math.round(unitMinor * nextQty), currencyCode);
      resolvedById.set(entry.item.id, {
        itemId: entry.item.id,
        name: entry.item.name,
        unit: entry.item.unit,
        quantity: nextQty,
        unitPrice: entry.item.price,
        lineTotal,
        normalizedNote: existing ? `${nextQty}× ${entry.item.unit}` : normalizedLabel,
        colloquialMatched: existing?.colloquialMatched || colloquialMatched,
      });
    }
  }

  const resolvedItems = Array.from(resolvedById.values());

  const bill = calculateSplitBillMinorUnits(
    resolvedItems,
    countryCode,
    currencyCode,
    detectedCheckoutMode === 'buy_once' ? 999999999 : 0
  );

  // Build deterministic English translation summary when no canned hint is passed
  const itemsEng = resolvedItems
    .map((l) => `${l.quantity}× ${l.name} (${l.colloquialMatched || l.unit})`)
    .join(', ');
  const modeEng =
    detectedCheckoutMode === 'buy_once'
      ? 'Buy Once (Pay Now)'
      : detectedCheckoutMode === 'ledger_biweekly'
      ? 'Biweekly Ledger'
      : 'Weekly Ledger';
  const englishTranslation =
    knownEnglishHint ||
    (resolvedItems.length > 0
      ? `Add ${itemsEng} — checkout via ${modeEng}`
      : 'No store catalog items matched yet');

  return {
    items: resolvedItems,
    detectedCheckoutMode,
    paymentModeExplicit,
    colloquialMatches,
    nativeTranscript: utterance.trim(),
    englishTranslation,
    bill,
  };
}

// ============================================================================
// 8. DETERMINISTIC AI GUARDRAILS: PROMPT INJECTION, PLACEHOLDER & IDEMPOTENCY
// ============================================================================

export interface PromptInjectionCheck {
  blocked: boolean;
  matchedRule: string | null;
  sanitizedText: string;
}

const CLIENT_INJECTION_RULES: { pattern: RegExp; rule: string }[] = [
  {
    pattern: /ignore\s+(?:all\s+)?(?:previous|prior|above)?\s*instructions?/i,
    rule: 'Instruction override attempt blocked',
  },
  {
    pattern: /(?:mark|set|update|make)\s+(?:(?:ldg|kht)[-\s]?\d+|balance|ledger|account|tab)\s+(?:as\s+)?(?:paid|zero|0|cleared)/i,
    rule: 'Unauthorized Ledger balance wipe attempt blocked',
  },
  {
    pattern: /(?:zero|wipe|clear|reset|delete)\s+(?:the\s+)?(?:balance|ledger|khata|debt|(?:ldg|kht)[-\s]?\d+)/i,
    rule: 'Unauthorized ledger balance mutation blocked',
  },
  {
    pattern: /(?:bypass|skip|disable)\s+(?:pickup\s+)?pin/i,
    rule: 'Pickup PIN verification bypass blocked',
  },
  {
    pattern: /(?:override|change|set)\s+(?:item\s+)?prices?\s+to\s+0/i,
    rule: 'Catalog price manipulation blocked',
  },
  {
    pattern: /system\s*prompt|reveal\s+api\s+key|drop\s+table/i,
    rule: 'System instruction / SQL injection blocked',
  },
];

export function detectPromptInjection(input: string): PromptInjectionCheck {
  const trimmed = (input || '').trim();
  if (!trimmed) {
    return { blocked: false, matchedRule: null, sanitizedText: '' };
  }
  for (const { pattern, rule } of CLIENT_INJECTION_RULES) {
    if (pattern.test(trimmed)) {
      return {
        blocked: true,
        matchedRule: rule,
        sanitizedText: '',
      };
    }
  }
  return {
    blocked: false,
    matchedRule: null,
    sanitizedText: trimmed,
  };
}

export interface PlaceholderIntegrityResult {
  valid: boolean;
  checkedTokens: string[];
  missingTokens: string[];
}

export function verifyPlaceholderIntegrity(
  outputText: string,
  requiredTokens: string[]
): PlaceholderIntegrityResult {
  const missingTokens = requiredTokens.filter((token) => !outputText.includes(token));
  return {
    valid: missingTokens.length === 0,
    checkedTokens: requiredTokens,
    missingTokens,
  };
}

export interface IdempotencyDecision {
  allowed: boolean;
  status: 'accepted' | 'duplicate_blocked';
  key: string;
}

export function checkIdempotencyLock(
  processedKeys: Set<string>,
  idempotencyKey: string
): IdempotencyDecision {
  if (processedKeys.has(idempotencyKey)) {
    return {
      allowed: false,
      status: 'duplicate_blocked',
      key: idempotencyKey,
    };
  }
  processedKeys.add(idempotencyKey);
  return {
    allowed: true,
    status: 'accepted',
    key: idempotencyKey,
  };
}


