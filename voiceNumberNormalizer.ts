/**
 * Converts Arabic digits (٠١٢٣٤٥٦٧٨٩) to standard ASCII digits (0123456789)
 * and strips comma and Arabic thousands separators between digits.
 */
export function convertArabicDigitsToEnglish(text: string): string {
  if (!text) return '';
  const arabicDigits = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];
  let result = text;
  for (let i = 0; i < 10; i++) {
    result = result.replace(new RegExp(arabicDigits[i], 'g'), i.toString());
  }
  // Strip thousands separators (commas and Arabic thousands separators) between digits
  result = result.replace(/(\d+)[,٬](\d+)/g, '$1$2').replace(/(\d+)[,٬](\d+)/g, '$1$2');
  return result;
}

/**
 * Normalizes Egyptian Arabic spoken numbers and Speech-to-Text artifacts in voice inputs
 * to clean standard digits before passing to SmartEntryParser.
 * 
 * Specifically designed for Voice Transcription repairs:
 * - STT artifacts: "ثلت 100000", "تلت 100000" => 300000
 * - Spoken hundred thousands: "تلتمية ألف", "تلت مية ألف", "ثلاثمية ألف", "خمسمية ألف", "ميتين ألف"
 * - Spoken millions & compounds: "مليون وميتين ألف", "2.5 مليون", "مليون ونص"
 */
export function normalizeArabicVoiceNumbers(text: string): string {
  if (!text) return '';

  // 1. Convert Arabic digits (٠-٩) to English digits (0-9) and strip thousands separators
  let result = convertArabicDigitsToEnglish(text);

  // Helper function to attach preposition cleanly
  const replaceWithPrefix = (
    str: string,
    pattern: RegExp,
    val: number | string
  ) => {
    return str.replace(pattern, (_match, p1, prep) => {
      const prefix = prep ? (prep.trim().startsWith('ب') ? 'ب ' : prep.trim() + ' ') : '';
      return (p1 || '') + prefix + val;
    });
  };

  const wordBoundaryLookahead = '(?=$|\\s|[^\\u0600-\\u06FF0-9a-zA-Z_])';

  // 2. Fix Speech-to-Text (ASR) artifacts where hundred thousands were transcribed as fractions/words before numbers
  // Examples:
  // - "ثلاث 140000" / "تلت 140000" => 340000 (ASR hears "تلتمية واربعين ألف" as "ثلاث 140000")
  // - "خمس 160000" => 560000 (ASR hears "خمسمية وستين ألف" as "خمس 160000")
  // - "ثلت 100000" / "تلت 100000" / "ثلاث 100000" => 300000
  const sttPrefixMaps: { pattern: string; hundredDigit: number }[] = [
    { pattern: '(?:تسع|تسعت|تسعة|تسعمية|تسعمائة|تسعماية)', hundredDigit: 9 },
    { pattern: '(?:تمن|تمنت|تمانية|ثمان|ثمانية|تمنمية|تمانمية|ثمانمائة)', hundredDigit: 8 },
    { pattern: '(?:سبع|سبعت|سبعة|سبعمية|سبعمائة|سبعماية)', hundredDigit: 7 },
    { pattern: '(?:ست|ستت|ستة|ستمية|ستمائة|ستماية)', hundredDigit: 6 },
    { pattern: '(?:خمس|خمست|خمسة|خمسمية|خمسمائة|خمسماية)', hundredDigit: 5 },
    { pattern: '(?:اربع|أربع|ربعت|اربعة|أربعة|ربعمية|أربعمية|اربعمية|أربعمائة|اربعمائة)', hundredDigit: 4 },
    { pattern: '(?:ثلت|تلت|ثلث|تلتة|تلات|ثلاث|ثلاثة|تلتمية|ثلاثمية|ثلاثمائة|تلاتماية|تلتماية)', hundredDigit: 3 },
    { pattern: '(?:ميتين|متين|ميت|مئتين|مئتان|مائتين|مائتان|اتنين|اثنين|إثنين)', hundredDigit: 2 },
  ];

  for (const stt of sttPrefixMaps) {
    // 2a. Replace "word + 1XX000" e.g. "ثلاث 140000" => 340000, "خمس 160000" => 560000
    const compoundReg = new RegExp(`(^|\\s)(بـ?|ب\\s*)?${stt.pattern}\\s+(1\\d{5})${wordBoundaryLookahead}`, 'gi');
    result = result.replace(compoundReg, (_match, p1, prep, numStr) => {
      const prefix = prep ? (prep.trim().startsWith('ب') ? 'ب ' : prep.trim() + ' ') : '';
      const correctedNum = stt.hundredDigit.toString() + numStr.substring(1);
      return (p1 || '') + prefix + correctedNum;
    });

    // 2b. Replace "word + 100000 / 10000 / 100 ألف / 1000000" e.g. "ثلت 100000" => 300000
    const flatReg = new RegExp(`(^|\\s)(بـ?|ب\\s*)?${stt.pattern}\\s+(?:100000|10000|100\\s*ألف|100\\s*الف|1000000)${wordBoundaryLookahead}`, 'gi');
    result = replaceWithPrefix(result, flatReg, (stt.hundredDigit * 100000).toString());
  }

  // Dictionary maps for building compound expressions
  const hundredsRegexMap: { pattern: string; val: number }[] = [
    { pattern: '(?:تسعمية|تسع\\s*مية|تسعمائة|تسع\\s*مائة|تسعميت|تسعماية)', val: 900000 },
    { pattern: '(?:تمنمية|تمانمية|تمانية\\s*مية|تمن\\s*مية|ثمانمائة|ثمان\\s*مائة|تمنميت|تمانماية|تمنماية)', val: 800000 },
    { pattern: '(?:سبعمية|سبع\\s*مية|سبعمائة|سبع\\s*مائة|سبعميت|سبعماية)', val: 700000 },
    { pattern: '(?:ستمية|ست\\s*مية|ستمائة|ست\\s*مائة|ستميت|ستماية)', val: 600000 },
    { pattern: '(?:خمسمية|خمس\\s*مية|خمسمائة|خمس\\s*مائة|خمسميت|خمسماية|خمس\\s*ماية)', val: 500000 },
    { pattern: '(?:ربعمية|أربعمية|اربعمية|أربع\\s*مية|اربع\\s*مية|أربعمائة|اربعمائة|أربع\\s*مائة|اربع\\s*مائة|ربعميت|أربعميت|اربعميت|أربعماية|اربعماية)', val: 400000 },
    { pattern: '(?:تلتمية|تلت\\s*مية|تلاتمية|تلات\\s*مية|ثلاثمية|ثلاث\\s*مية|ثلاثمائة|ثلاث\\s*مائة|ثلثمائة|ثلث\\s*مائة|تلتميت|تلاتماية|تلتماية)', val: 300000 },
    { pattern: '(?:ميتين|متين|مئتين|مئتان|مائتين|مائتان)', val: 200000 },
    { pattern: '(?:مية|ماية|مائة|مئة)', val: 100000 },
  ];

  const tensMap: { pattern: string; val: number }[] = [
    { pattern: '(?:تسعين|تسعون)', val: 90000 },
    { pattern: '(?:تمانين|ثمانين|تمانون|ثمانون)', val: 80000 },
    { pattern: '(?:سبعين|سبعون)', val: 70000 },
    { pattern: '(?:ستين|ستون)', val: 60000 },
    { pattern: '(?:خمسين|خمسون)', val: 50000 },
    { pattern: '(?:اربعين|أربعين|اربعون|أربعون)', val: 40000 },
    { pattern: '(?:تلاتين|ثلاثين|تلاتون|ثلاثون)', val: 30000 },
    { pattern: '(?:عشرين|عشرون)', val: 20000 },
    { pattern: '(?:عشرة|عشر)', val: 10000 },
  ];

  const unitsMap: { pattern: string; val: number }[] = [
    { pattern: '(?:تسعة|تسع)', val: 9000 },
    { pattern: '(?:تمانية|ثمانية|تمن|ثمان)', val: 8000 },
    { pattern: '(?:سبعة|سبع)', val: 7000 },
    { pattern: '(?:ستة|ست)', val: 6000 },
    { pattern: '(?:خمسة|خمس)', val: 5000 },
    { pattern: '(?:اربعة|أربعة|اربع|أربع)', val: 4000 },
    { pattern: '(?:تلاتة|ثلاثة|تلات|ثلاث)', val: 3000 },
    { pattern: '(?:اتنين|اثنين|إثنين)', val: 2000 },
    { pattern: '(?:واحد|وحدة)', val: 1000 },
  ];

  const thousandSuffix = '(?:ألف|الف|آلاف|الاف|ألاف|الاف)';

  const millionUnits: { pattern: string; val: number }[] = [
    { pattern: '(?:عشرة|عشر)\\s*مليون', val: 10000000 },
    { pattern: '(?:تسعة|تسع)\\s*مليون', val: 9000000 },
    { pattern: '(?:تمانية|ثمانية|تمن|ثمان)\\s*مليون', val: 8000000 },
    { pattern: '(?:سبعة|سبع)\\s*مليون', val: 7000000 },
    { pattern: '(?:ستة|ست)\\s*مليون', val: 6000000 },
    { pattern: '(?:خمسة|خمس)\\s*مليون', val: 5000000 },
    { pattern: '(?:اربعة|أربعة|اربع|أربع)\\s*مليون', val: 4000000 },
    { pattern: '(?:تلاتة|ثلاثة|تلات|ثلاث)\\s*مليون', val: 3000000 },
    { pattern: '(?:مليونين|مليونان|اتنين\\s*مليون|اثنين\\s*مليون|إثنين\\s*مليون)', val: 2000000 },
    { pattern: '(?:واحد\\s*مليون|مليون)', val: 1000000 },
  ];

  // 3. Direct Digits with Millions + Fractions (e.g. "2.5 مليون", "2 مليون وخمسمية ألف")
  for (const h of hundredsRegexMap) {
    result = result.replace(new RegExp(`(^|\\s)(\\d+(?:\\.\\d+)?)\\s*مليون\\s*و\\s*${h.pattern}\\s*${thousandSuffix}${wordBoundaryLookahead}`, 'gi'), (_match, p1, numStr) => {
      const base = parseFloat(numStr) * 1000000;
      return (p1 || '') + (base + h.val);
    });
  }

  // Direct Digits with Thousands / Millions words (e.g. "1.5 مليون", "200 ألف", "20 الف")
  result = result.replace(new RegExp(`(^|\\s)(\\d+(?:\\.\\d+)?)\\s*(?:مليون|ملايين|مليونين)${wordBoundaryLookahead}`, 'gi'), (_match, p1, numStr) => {
    const val = parseFloat(numStr) * 1000000;
    return (p1 || '') + val;
  });

  result = result.replace(new RegExp(`(^|\\s)(\\d+(?:\\.\\d+)?)\\s*(?:ألف|الف|آلاف|الاف|ألاف|الاف|ك|k)${wordBoundaryLookahead}`, 'gi'), (_match, p1, numStr) => {
    const val = parseFloat(numStr) * 1000;
    return (p1 || '') + val;
  });

  // 4. Word Million + Hundreds (e.g. "مليون وميتين ألف", "مليون وتلتمية ألف")
  for (const m of millionUnits) {
    for (const h of hundredsRegexMap) {
      const total = m.val + h.val;
      const reg = new RegExp(`(^|\\s)(بـ?|ب\\s*)?${m.pattern}\\s*و\\s*${h.pattern}\\s*${thousandSuffix}${wordBoundaryLookahead}`, 'gi');
      result = replaceWithPrefix(result, reg, total);
    }
    // Half million (و نص / و نصف)
    result = replaceWithPrefix(result, new RegExp(`(^|\\s)(بـ?|ب\\s*)?${m.pattern}\\s*و\\s*(?:نصف|نص)${wordBoundaryLookahead}`, 'gi'), m.val + 500000);
    // Quarter million (و ربع)
    result = replaceWithPrefix(result, new RegExp(`(^|\\s)(بـ?|ب\\s*)?${m.pattern}\\s*و\\s*ربع${wordBoundaryLookahead}`, 'gi'), m.val + 250000);
  }

  // 5. Compound Hundreds + Units + Tens + Thousands (e.g. أربعمية وخمسة وعشرين ألف => 425000)
  for (const h of hundredsRegexMap) {
    for (const u of unitsMap) {
      for (const t of tensMap) {
        const total = h.val + t.val + u.val;
        const reg = new RegExp(`(^|\\s)(بـ?|ب\\s*)?${h.pattern}\\s*و\\s*${u.pattern}\\s*و\\s*${t.pattern}\\s*${thousandSuffix}${wordBoundaryLookahead}`, 'gi');
        result = replaceWithPrefix(result, reg, total);
      }
    }
  }

  // 6. Compound Hundreds + Tens + Thousands (e.g. تلتمية وخمسين ألف => 350000, تلتمية وعشرين ألف => 320000, خمسمية وستين ألف => 560000, تلتمية واربعين ألف => 340000)
  for (const h of hundredsRegexMap) {
    for (const t of tensMap) {
      const total = h.val + t.val;
      const reg = new RegExp(`(^|\\s)(بـ?|ب\\s*)?${h.pattern}\\s*و\\s*${t.pattern}\\s*${thousandSuffix}${wordBoundaryLookahead}`, 'gi');
      result = replaceWithPrefix(result, reg, total);
    }
  }

  // 7. Compound Hundreds + Units + Thousands (e.g. مية وخمس آلاف => 105000, ميتين وتلات آلاف => 203000)
  for (const h of hundredsRegexMap) {
    for (const u of unitsMap) {
      const total = h.val + u.val;
      const reg = new RegExp(`(^|\\s)(بـ?|ب\\s*)?${h.pattern}\\s*و\\s*${u.pattern}\\s*${thousandSuffix}${wordBoundaryLookahead}`, 'gi');
      result = replaceWithPrefix(result, reg, total);
    }
  }

  // 8. Single Hundreds of Thousands (e.g. تلتمية ألف => 300000, خمسمية ألف => 500000, بتلتمية ألف => ب 300000)
  for (const h of hundredsRegexMap) {
    const reg = new RegExp(`(^|\\s)(بـ?|ب\\s*)?${h.pattern}\\s*${thousandSuffix}${wordBoundaryLookahead}`, 'gi');
    result = replaceWithPrefix(result, reg, h.val);
  }

  // 9. Units + Tens + Thousands (e.g. خمسة وتلاتين ألف => 35000, واحد وعشرين ألف => 21000)
  for (const u of unitsMap) {
    for (const t of tensMap) {
      const total = t.val + u.val;
      const reg = new RegExp(`(^|\\s)(بـ?|ب\\s*)?${u.pattern}\\s*و\\s*${t.pattern}\\s*${thousandSuffix}${wordBoundaryLookahead}`, 'gi');
      result = replaceWithPrefix(result, reg, total);
    }
  }

  // 10. Teens + Thousands (11,000 to 19,000)
  const teensMap: { pattern: string; val: number }[] = [
    { pattern: '(?:تسعتاشر|تسعة\\s*عشر|تسع\\s*عشر)', val: 19000 },
    { pattern: '(?:تمنتاشر|ثمانية\\s*عشر|ثماني\\s*عشر|تمن\\s*عشر)', val: 18000 },
    { pattern: '(?:سبعتاشر|سبعة\\s*عشر|سبع\\s*عشر)', val: 17000 },
    { pattern: '(?:ستاشر|ستّاشر|ستة\\s*عشر|ست\\s*عشر)', val: 16000 },
    { pattern: '(?:خمستاشر|خمسة\\s*عشر|خمس\\s*عشر)', val: 15000 },
    { pattern: '(?:اربعتاشر|أربعة\\s*عشر|اربعة\\s*عشر|أربع\\s*عشر|اربع\\s*عشر)', val: 14000 },
    { pattern: '(?:تلاتاشر|ثلاثة\\s*عشر|ثلاث\\s*عشر)', val: 13000 },
    { pattern: '(?:اتناشر|اثنا\\s*عشر|إثنا\\s*عشر|اثني\\s*عشر|إثني\\s*عشر)', val: 12000 },
    { pattern: '(?:حداشر|أحد\\s*عشر|احد\\s*عشر|إحدى\\s*عشر|احدى\\s*عشر)', val: 11000 },
  ];

  for (const item of teensMap) {
    const reg = new RegExp(`(^|\\s)(بـ?|ب\\s*)?${item.pattern}\\s*${thousandSuffix}${wordBoundaryLookahead}`, 'gi');
    result = replaceWithPrefix(result, reg, item.val);
  }

  // 11. Pure Tens + Thousands (20,000 to 90,000)
  for (const item of tensMap) {
    const reg = new RegExp(`(^|\\s)(بـ?|ب\\s*)?${item.pattern}\\s*${thousandSuffix}${wordBoundaryLookahead}`, 'gi');
    result = replaceWithPrefix(result, reg, item.val);
  }

  // 12. Standalone Millions (words)
  for (const m of millionUnits) {
    const reg = new RegExp(`(^|\\s)(بـ?|ب\\s*)?${m.pattern}${wordBoundaryLookahead}`, 'gi');
    result = replaceWithPrefix(result, reg, m.val);
  }

  // 13. Single Digits + Thousands words (1,000 to 10,000)
  result = replaceWithPrefix(result, new RegExp(`(^|\\s)(بـ?|ب\\s*)?(?:عشرة|عشر)\\s*(?:آلاف|اف|ألاف|الاف|ألف|الف)${wordBoundaryLookahead}`, 'gi'), '10000');
  result = replaceWithPrefix(result, new RegExp(`(^|\\s)(بـ?|ب\\s*)?(?:تسعة|تسع)\\s*(?:آلاف|اف|ألاف|الاف|ألف|الف)${wordBoundaryLookahead}`, 'gi'), '9000');
  result = replaceWithPrefix(result, new RegExp(`(^|\\s)(بـ?|ب\\s*)?(?:تمانية|ثمانية|تمن|ثمان)\\s*(?:آلاف|اف|ألاف|الاف|ألف|الف)${wordBoundaryLookahead}`, 'gi'), '8000');
  result = replaceWithPrefix(result, new RegExp(`(^|\\s)(بـ?|ب\\s*)?(?:سبعة|سبع)\\s*(?:آلاف|اف|ألاف|الاف|ألف|الف)${wordBoundaryLookahead}`, 'gi'), '7000');
  result = replaceWithPrefix(result, new RegExp(`(^|\\s)(بـ?|ب\\s*)?(?:ستة|ست)\\s*(?:آلاف|اف|ألاف|الاف|ألف|الف)${wordBoundaryLookahead}`, 'gi'), '6000');
  result = replaceWithPrefix(result, new RegExp(`(^|\\s)(بـ?|ب\\s*)?(?:خمسة|خمس)\\s*(?:آلاف|اف|ألاف|الاف|ألف|الف)${wordBoundaryLookahead}`, 'gi'), '5000');
  result = replaceWithPrefix(result, new RegExp(`(^|\\s)(بـ?|ب\\s*)?(?:أربعة|اربعة|أربع|اربع)\\s*(?:آلاف|اف|ألاف|الاف|ألف|الف)${wordBoundaryLookahead}`, 'gi'), '4000');
  result = replaceWithPrefix(result, new RegExp(`(^|\\s)(بـ?|ب\\s*)?(?:ثلاثة|تلاتة|ثلاث|تلات)\\s*(?:آلاف|اف|ألاف|الاف|ألف|الف)${wordBoundaryLookahead}`, 'gi'), '3000');
  result = replaceWithPrefix(result, new RegExp(`(^|\\s)(بـ?|ب\\s*)?(?:ألفين|الفين)${wordBoundaryLookahead}`, 'gi'), '2000');
  result = replaceWithPrefix(result, /(^|\s)(بـ?|ب\s*)?(?:ألف|الف)(?=\s*(?:جنيه|ج\.?م|مصري|$|\s))/gi, '1000');

  // 14. Standalone Hundreds (less than 1000, e.g. "بمية جنيه", "ميتين جنيه", "خمسمية جنيه")
  for (const h of hundredsRegexMap) {
    const rawVal = h.val / 1000; // e.g. 100, 200, 300, 400, 500, 600, 700, 800, 900
    const regWithPrep = new RegExp(`(^|\\s)(بـ?|ب\\s*)${h.pattern}${wordBoundaryLookahead}`, 'gi');
    result = replaceWithPrefix(result, regWithPrep, rawVal);

    const regWithCurrency = new RegExp(`(^|\\s)${h.pattern}(?=\\s*(?:جنيه|ج\\.?[م|متر]|مصري))`, 'gi');
    result = result.replace(regWithCurrency, (_match, p1) => (p1 || '') + rawVal);
  }

  // Clean up extra spaces
  return result.replace(/\s+/g, ' ').trim();
}
