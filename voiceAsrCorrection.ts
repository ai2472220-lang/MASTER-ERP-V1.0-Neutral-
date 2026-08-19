import { convertArabicDigitsToEnglish } from './voiceNumberNormalizer';

/**
 * Arabic Voice ASR (Automatic Speech Recognition) Correction Layer
 * 
 * Corrects Web Speech API Speech-to-Text artifacts specifically for Egyptian Arabic
 * financial transactions before passing to Arabic Voice Number Normalizer.
 * 
 * Primary Problem Solved:
 * When a user speaks a compound hundred-thousands number (e.g. "بتلتمية واربعين ألف"),
 * Speech-to-Text engines often mis-transcribe the hundreds word as a standalone digit word 
 * and merge the rest into a six-digit number starting with 1 (e.g. "بثلاث 140000" or "ثلاث 140000").
 * 
 * Examples:
 * - "بثلاث 140000" -> "ب 340000"
 * - "بثلاث 150000" -> "ب 350000"
 * - "بثلاث 120000" -> "ب 320000"
 * - "بأربع 140000" -> "ب 440000"
 * - "بخمس 160000" -> "ب 560000"
 * - "ثلت 100000"   -> "300000"
 */

interface AsrPrefixRule {
  pattern: string;
  hundredDigit: number;
}

const ASR_HUNDREDS_PREFIX_RULES: AsrPrefixRule[] = [
  { pattern: '(?:تسعة|تسع|تسعت|تسعمية|تسعمائة|تسعماية)', hundredDigit: 9 },
  { pattern: '(?:تمانية|ثمانية|تمن|ثمان|تمنت|تمنمية|تمانمية|ثمانمائة)', hundredDigit: 8 },
  { pattern: '(?:سبعة|سبع|سبعت|سبعمية|سبعمائة|سبعماية)', hundredDigit: 7 },
  { pattern: '(?:ستة|ست|ستت|ستمية|ستمائة|ستماية)', hundredDigit: 6 },
  { pattern: '(?:خمسة|خمس|خمست|خمسمية|خمسمائة|خمسماية)', hundredDigit: 5 },
  { pattern: '(?:أربعة|اربعة|أربع|اربع|ربعت|ربعمية|أربعمية|اربعمية|أربعمائة|اربعمائة)', hundredDigit: 4 },
  { pattern: '(?:ثلاثة|تلاتة|ثلاث|تلات|ثلت|تلت|ثلث|تلتة|تلتمية|ثلاثمية|ثلاثمائة|تلاتماية|تلتماية)', hundredDigit: 3 },
  { pattern: '(?:ميتين|متين|ميت|مئتين|مئتان|مائتين|مائتان|اتنين|اثنين|إثنين)', hundredDigit: 2 },
];

export function correctVoiceASRTranscript(rawTranscript: string): string {
  if (!rawTranscript || typeof rawTranscript !== 'string') return '';

  // 1. Normalize Arabic digits (٠-٩) and commas to ASCII digits first
  let result = convertArabicDigitsToEnglish(rawTranscript);

  const wordBoundaryLookahead = '(?=$|\\s|[^\\u0600-\\u06FF0-9a-zA-Z_])';

  // 2. Correct ASR pattern: [Preposition?] + [Hundred word] + [1XX000]
  // e.g. "بثلاث 140000" -> "ب 340000", "بخمس 160000" -> "ب 560000", "ثلاث 140000" -> "340000"
  for (const rule of ASR_HUNDREDS_PREFIX_RULES) {
    // 2a. Word + 1XX,000 (e.g. 140000, 150000, 120000, 125000, etc.)
    const compoundPattern = new RegExp(
      `(^|\\s)(بـ?|ب\\s*)?${rule.pattern}\\s+(1\\d{5})${wordBoundaryLookahead}`,
      'gi'
    );

    result = result.replace(compoundPattern, (_match, p1, prep, numStr) => {
      const prefix = prep ? (prep.trim().startsWith('ب') ? 'ب ' : prep.trim() + ' ') : '';
      const correctedNum = rule.hundredDigit.toString() + numStr.substring(1);
      return (p1 || '') + prefix + correctedNum;
    });

    // 2b. Word + 100000 / 10000 / 100 ألف (e.g. "ثلت 100000" -> "300000", "بثلاث 100000" -> "ب 300000")
    const flatPattern = new RegExp(
      `(^|\\s)(بـ?|ب\\s*)?${rule.pattern}\\s+(?:100000|10000|100\\s*ألف|100\\s*الف|1000000)${wordBoundaryLookahead}`,
      'gi'
    );

    result = result.replace(flatPattern, (_match, p1, prep) => {
      const prefix = prep ? (prep.trim().startsWith('ب') ? 'ب ' : prep.trim() + ' ') : '';
      const correctedNum = (rule.hundredDigit * 100000).toString();
      return (p1 || '') + prefix + correctedNum;
    });
  }

  // Clean up any duplicate spacing
  return result.replace(/\s+/g, ' ').trim();
}
