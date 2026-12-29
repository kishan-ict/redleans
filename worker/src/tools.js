// Deterministic Worker-side functions. Gemma 4 extracts facts and clause text;
// every rupee total, notice comparison and counter-message is computed here.

export const TOOL_NAMES = [
  'calculate_financial_exposure',
  'check_clause_asymmetry',
  'generate_negotiation_message',
];

const LANGS = ['en', 'gu', 'hi'];
const MAX_AMOUNT = 1_000_000_000; // ₹100 crore safety ceiling for malformed model args

export function normalizeLanguage(value) {
  return LANGS.includes(value) ? value : 'en';
}

const asObject = (value) => (value && typeof value === 'object' && !Array.isArray(value) ? value : {});

function toAmount(value, max = MAX_AMOUNT) {
  const n = Number(value);
  if (!Number.isFinite(n) || n <= 0) return 0;
  return Math.min(max, Math.round(n));
}

function toCount(value, max = 3650) {
  const n = Number(value);
  if (!Number.isFinite(n) || n <= 0) return 0;
  return Math.min(max, Math.round(n));
}

function toPercent(value) {
  const n = Number(value);
  if (!Number.isFinite(n) || n <= 0) return 0;
  return Math.min(1000, Math.round(n * 100) / 100);
}

function toCleanString(value, max = 600) {
  return typeof value === 'string' ? value.trim().slice(0, max) : '';
}

// Deterministic Indian digit grouping, independent of the runtime's ICU data.
export function formatINR(value) {
  const n = toAmount(value);
  const digits = String(n);
  const lastThree = digits.slice(-3);
  const rest = digits.slice(0, -3);
  return `₹${rest ? `${rest.replace(/\B(?=(\d{2})+(?!\d))/g, ',')},` : ''}${lastThree}`;
}

function formatPercent(value) {
  return String(Math.round(value * 100) / 100);
}

const FINANCIAL_COPY = {
  en: {
    depositForfeited: 'Deposit forfeited under clause',
    depositForfeitedBasis: (amount, deposit) =>
      `The clause allows forfeiture of ${formatINR(amount)} of the ${formatINR(deposit)} deposit.`,
    excessDeposit: 'Deposit above the 2-month benchmark',
    excessDepositBasis: (deposit, twoMonths, excess) =>
      `A ${formatINR(deposit)} deposit exceeds two months' rent (${formatINR(twoMonths)}); ${formatINR(excess)} sits above the benchmark.`,
    lockIn: 'Lock-in exit penalty',
    lockInBasis: 'Penalty stated for leaving during the lock-in period.',
    rentHike: 'Extra rent from a hike above 10%',
    rentHikeBasis: (pct, rent) =>
      `First-year extra rent from a ${formatPercent(pct)}% increase instead of the 10% benchmark on ${formatINR(rent)}/month.`,
    deductions: 'Arbitrary or vague deductions',
    deductionsBasis: 'Deductions the clause leaves open-ended or allows without itemised proof.',
    trainingBond: 'Training-bond recovery demanded',
    trainingBondBasis:
      'Amount the bond asks you to pay; Section 74 of the Indian Contract Act limits recovery to reasonable compensation for actual loss.',
    withheldStipend: 'Stipend withheld',
    withheldStipendBasis: 'Stipend the clause lets the employer withhold.',
    unpaidOvertime: 'Unpaid mandatory overtime',
    unpaidOvertimeBasis: 'Value of mandatory overtime that the clause leaves unpaid.',
    other: 'Other quantified exposure',
    otherBasis: 'Other amount stated in the flagged clauses.',
  },
  gu: {
    depositForfeited: 'કલમ હેઠળ જપ્ત થતી ડિપોઝિટ',
    depositForfeitedBasis: (amount, deposit) =>
      `કલમ ${formatINR(deposit)} ડિપોઝિટમાંથી ${formatINR(amount)} જપ્ત કરવાની રજા આપે છે.`,
    excessDeposit: '2 મહિનાની મર્યાદા ઉપરની ડિપોઝિટ',
    excessDepositBasis: (deposit, twoMonths, excess) =>
      `ડિપોઝિટ ${formatINR(deposit)} બે મહિનાના ભાડા (${formatINR(twoMonths)}) કરતાં વધુ છે; ${formatINR(excess)} મર્યાદાથી ઉપર જોખમમાં છે.`,
    lockIn: 'લોક-ઇન છોડવાની પેનલ્ટી',
    lockInBasis: 'લોક-ઇન સમયગાળા દરમિયાન છોડવા માટે કલમમાં જણાવેલી પેનલ્ટી.',
    rentHike: '10%થી વધુ વધારાનો ભાડો',
    rentHikeBasis: (pct, rent) =>
      `દર મહિને ${formatINR(rent)} પર 10% મર્યાદાના બદલે ${formatPercent(pct)}% વધારાના કારણે પ્રથમ વર્ષનું અતિરિક્ત ભાડું.`,
    deductions: 'મનસ્વી અથવા અસ્પષ્ટ કપાત',
    deductionsBasis: 'કલમ જે કપાતને ખુલ્લી રાખે છે અથવા વિગતવાર પુરાવા વિના કરવાની રજા આપે છે.',
    trainingBond: 'ટ્રેનિંગ બોન્ડની વસૂલાતની માંગ',
    trainingBondBasis:
      'બોન્ડ અનુસાર તમારે ચૂકવવાની રકમ; ભારતીય કરાર અધિનિયમની કલમ 74 વસૂલાતને વાસ્તવિક નુકસાનના વાજબી વળતર પૂરતી મર્યાદિત કરે છે.',
    withheldStipend: 'રોકેલી સ્ટાઇપેન્ડ',
    withheldStipendBasis: 'કલમ અનુસાર એમ્પ્લોયર રોકી શકે તે સ્ટાઇપેન્ડ.',
    unpaidOvertime: 'બિનચૂકવાયેલો ફરજિયાત ઓવરટાઇમ',
    unpaidOvertimeBasis: 'કલમ જે ફરજિયાત ઓવરટાઇમ માટે વળતર આપતી નથી તેનું મૂલ્ય.',
    other: 'અન્ય ગણાયેલી જોખમી રકમ',
    otherBasis: 'ફ્લેગ કરેલી કલમોમાં જણાવેલી અન્ય રકમ.',
  },
  hi: {
    depositForfeited: 'क्लॉज़ के तहत ज़ब्त होती डिपॉज़िट',
    depositForfeitedBasis: (amount, deposit) =>
      `क्लॉज़ ${formatINR(deposit)} डिपॉज़िट में से ${formatINR(amount)} ज़ब्त करने की अनुमति देता है।`,
    excessDeposit: '2 महीने की सीमा से ऊपर की डिपॉज़िट',
    excessDepositBasis: (deposit, twoMonths, excess) =>
      `डिपॉज़िट ${formatINR(deposit)} दो महीने के किराए (${formatINR(twoMonths)}) से ज़्यादा है; ${formatINR(excess)} सीमा से ऊपर जोखिम में है।`,
    lockIn: 'लॉक-इन छोड़ने की पेनल्टी',
    lockInBasis: 'लॉक-इन अवधि में परिसर छोड़ने पर क्लॉज़ में तय पेनल्टी।',
    rentHike: '10% से ज़्यादा बढ़ोतरी का अतिरिक्त किराया',
    rentHikeBasis: (pct, rent) =>
      `${formatINR(rent)}/माह पर 10% सीमा के बजाय ${formatPercent(pct)}% बढ़ोतरी से पहले साल का अतिरिक्त किराया।`,
    deductions: 'मनमानी या अस्पष्ट कटौती',
    deductionsBasis: 'क्लॉज़ जो कटौती को खुला रखता है या बिना विस्तृत प्रमाण की छूट देता है।',
    trainingBond: 'ट्रेनिंग बॉन्ड की वसूली की मांग',
    trainingBondBasis:
      'बॉन्ड के अनुसार आपको चुकानी होगी यह राशि; भारतीय संविदा अधिनियम की धारा 74 के तहत वसूली वास्तविक नुकसान के उचित मुआवज़े तक सीमित होती है।',
    withheldStipend: 'रोकी गई स्टाइपेंड',
    withheldStipendBasis: 'क्लॉज़ के तहत नियोक्ता जो स्टाइपेंड रोक सकता है।',
    unpaidOvertime: 'बिना भुगतान वाला अनिवार्य ओवरटाइम',
    unpaidOvertimeBasis: 'क्लॉज़ जिस अनिवार्य ओवरटाइम का भुगतान नहीं करता, उसका मूल्य।',
    other: 'अन्य रोकी गई राशि',
    otherBasis: 'फ़्लैग किए गए क्लॉज़ में बताई गई अन्य राशि।',
  },
};

/**
 * Deterministically quantify money at stake from facts extracted by Gemma.
 * This function never reads or infers clauses; it only applies arithmetic.
 */
export function calculateFinancialExposure(rawArgs = {}, ctx = {}) {
  const args = asObject(rawArgs);
  const language = normalizeLanguage(ctx.language ?? args.language);
  const docType = ctx.docType ?? args.doc_type;
  const copy = FINANCIAL_COPY[language];
  const items = [];

  const push = (ruleId, label, basis, amountRupees) => {
    if (amountRupees > 0) items.push({ ruleId, label, basis, amountRupees });
  };

  if (docType === 'PG_RENT_AGREEMENT') {
    const deposit = toAmount(args.security_deposit);
    const rent = toAmount(args.monthly_rent, 100_000_000);
    const forfeitureStated = toAmount(args.deposit_forfeiture);
    const forfeiture = deposit > 0 ? Math.min(deposit, forfeitureStated) : forfeitureStated;
    const twoMonthsRent = rent * 2;

    if (forfeiture > 0) {
      push(
        'MTA-01',
        copy.depositForfeited,
        copy.depositForfeitedBasis(forfeiture, deposit > 0 ? deposit : forfeiture),
        forfeiture,
      );
    } else if (rent > 0 && deposit > twoMonthsRent) {
      push('MTA-01', copy.excessDeposit, copy.excessDepositBasis(deposit, twoMonthsRent, deposit - twoMonthsRent), deposit - twoMonthsRent);
    }

    push('MTA-02', copy.lockIn, copy.lockInBasis, toAmount(args.lock_in_penalty));

    const hike = toPercent(args.annual_rent_hike_percent);
    if (hike > 10 && rent > 0) {
      const excessFirstYear = Math.round((rent * 12 * (hike - 10)) / 100);
      push('MTA-04', copy.rentHike, copy.rentHikeBasis(hike, rent), excessFirstYear);
    }

    push('MTA-05', copy.deductions, copy.deductionsBasis, toAmount(args.arbitrary_deductions));
    push('MTA-05', copy.other, copy.otherBasis, toAmount(args.other_amount));
  } else if (docType === 'INTERNSHIP_OFFER') {
    push('ICA-74', copy.trainingBond, copy.trainingBondBasis, toAmount(args.training_bond));
    push('EMP-02', copy.withheldStipend, copy.withheldStipendBasis, toAmount(args.withheld_stipend));
    push('EMP-02', copy.unpaidOvertime, copy.unpaidOvertimeBasis, toAmount(args.unpaid_overtime));
    push('EMP-02', copy.other, copy.otherBasis, toAmount(args.other_amount));
  }

  return {
    docType,
    currency: 'INR',
    totalRupees: items.reduce((sum, item) => sum + item.amountRupees, 0),
    items,
  };
}

const ASYMMETRY_COPY = {
  en: {
    title: 'Notice-period imbalance',
    tenant: (high, low, gap) =>
      `The tenant must give ${high} notice to leave, but the landlord can end the agreement with ${low} notice — a ${gap}-day imbalance.`,
    employee: (high, low, gap) =>
      `The intern/employee must give ${high} notice to resign, but the employer can end the engagement with ${low} notice — a ${gap}-day imbalance.`,
    days: (n) => (n === 0 ? "0 days' (immediate)" : `${n} days'`),
  },
  gu: {
    title: 'નોટિસ સમયગાળાનું અસંતુલન',
    tenant: (high, low, gap) =>
      `ભાડૂતે જવા માટે ${high} નોટિસ આપવી પડે છે, જ્યારે મકાનમાલિક ${low} નોટિસથી કરાર સમાપ્ત કરી શકે છે — ${gap} દિવસનું અસંતુલન.`,
    employee: (high, low, gap) =>
      `ઇન્ટર્ન/કર્મચારીએ રાજીનામા માટે ${high} નોટિસ આપવી પડે છે, જ્યારે એમ્પ્લોયર ${low} નોટિસથી સેવા સમાપ્ત કરી શકે છે — ${gap} દિવસનું અસંતુલન.`,
    days: (n) => (n === 0 ? '0 દિવસની (તાત્કાલિક)' : `${n} દિવસની`),
  },
  hi: {
    title: 'नोटिस अवधि का असंतुलन',
    tenant: (high, low, gap) =>
      `किरायेदार को खाली करने के लिए ${high} नोटिस देना होगा, जबकि मकान मालिक ${low} नोटिस पर समझौता खत्म कर सकता है — ${gap} दिन का असंतुलन।`,
    employee: (high, low, gap) =>
      `इंटर्न/कर्मचारी को इस्तीफ़े के लिए ${high} नोटिस देना होगा, जबकि नियोक्ता ${low} नोटिस पर सेवा खत्म कर सकता है — ${gap} दिन का असंतुलन।`,
    days: (n) => (n === 0 ? '0 दिन का (तुरंत)' : `${n} दिन का`),
  },
};

export function noticeAsymmetrySeverity(higherDays, lowerDays) {
  const gap = higherDays - lowerDays;
  if (gap <= 0) return null;
  if (lowerDays === 0) return 'RED';
  if (higherDays >= lowerDays * 2 && gap >= 15) return 'RED';
  if (gap >= 45) return 'RED';
  return 'YELLOW';
}

/** Compare only notice periods that are explicitly stated in the document. */
export function checkClauseAsymmetry(rawArgs = {}, ctx = {}) {
  const args = asObject(rawArgs);
  const language = normalizeLanguage(ctx.language ?? args.language);
  const docType = ctx.docType ?? args.doc_type;
  const copy = ASYMMETRY_COPY[language];
  const alerts = [];

  const addAlert = ({ ruleId, higherParty, lowerParty, higherDays, lowerDays, kind }) => {
    const severity = noticeAsymmetrySeverity(higherDays, lowerDays);
    if (!severity) return;
    const gapDays = higherDays - lowerDays;
    alerts.push({
      ruleId,
      code: 'NOTICE_ASYMMETRY',
      severity,
      title: copy.title,
      higherParty,
      lowerParty,
      higherDays,
      lowerDays,
      gapDays,
      ratio: lowerDays > 0 ? Math.round((higherDays / lowerDays) * 10) / 10 : null,
      message: copy[kind](copy.days(higherDays), copy.days(lowerDays), gapDays),
    });
  };

  if (docType === 'PG_RENT_AGREEMENT') {
    const tenant = toCount(args.tenant_notice_days);
    const landlord = toCount(args.landlord_notice_days);
    if (tenant > landlord && tenant > 0) {
      addAlert({
        ruleId: 'MTA-03',
        higherParty: 'tenant',
        lowerParty: 'landlord',
        higherDays: tenant,
        lowerDays: landlord,
        kind: 'tenant',
      });
    }
  } else if (docType === 'INTERNSHIP_OFFER') {
    const employee = toCount(args.employee_notice_days);
    const employer = toCount(args.employer_notice_days);
    if (employee > employer && employee > 0) {
      addAlert({
        ruleId: 'EMP-03',
        higherParty: 'employee',
        lowerParty: 'employer',
        higherDays: employee,
        lowerDays: employer,
        kind: 'employee',
      });
    }
  }

  return { docType, alerts };
}

const MESSAGE_COPY = {
  en: {
    pg: {
      agreement: 'PG/hostel rent agreement',
      recipient: 'landlord / PG owner',
      intro: 'I am reviewing the PG/hostel rent agreement before signing and would like to sort out a few terms:',
      exposure: (amount) =>
        `On my reading, these terms put up to ${amount} at risk. I am interested in signing a fair and balanced agreement — could we revise these clauses and share an updated draft?`,
      ask: 'I am interested in signing a fair and balanced agreement — could we revise these clauses and share an updated draft?',
      balanced: 'I have reviewed the PG/hostel rent agreement and the terms look balanced to me. Could you please share the final signed copy for my records?',
    },
    internship: {
      agreement: 'internship/fresher offer letter',
      recipient: 'HR team',
      intro: 'I am reviewing the internship/fresher offer letter before accepting and would like to clarify a few terms:',
      exposure: (amount) =>
        `On my reading, these terms put up to ${amount} at risk. I am excited about the opportunity and would like to join on fair and balanced terms — could we revise these clauses and share an updated offer letter?`,
      ask: 'I am excited about the opportunity and would like to join on fair and balanced terms — could we revise these clauses and share an updated offer letter?',
      balanced: 'I have reviewed the internship/fresher offer letter and its terms look balanced to me. I am ready to accept — could you please share the final signed document for my records?',
    },
    hello: (recipient) => `Hello ${recipient},`,
    thanks: 'Thank you.',
  },
  gu: {
    pg: {
      agreement: 'PG/હોસ્ટેલ ભાડા કરાર',
      recipient: 'મકાનમાલિક / PG સંચાલક',
      intro: 'સહી કરતાં પહેલાં મેં PG/હોસ્ટેલ ભાડા કરાર વાંચ્યો છે અને થોડી શરતો પર વાત કરવી છે:',
      exposure: (amount) =>
        `મારા વાંચન પ્રમાણે આ શરતોથી ${amount} સુધીની રકમ જોખમમાં આવે છે. હું એક ન્યાયી અને સંતુલિત કરાર કરવા તૈયાર છું — શું આપ આ કલમો સુધારીને નવો ડ્રાફ્ટ મોકલી શકશો?`,
      ask: 'હું એક ન્યાયી અને સંતુલિત કરાર કરવા તૈયાર છું — શું આપ આ કલમો સુધારીને નવો ડ્રાફ્ટ મોકલી શકશો?',
      balanced: 'મેં PG/હોસ્ટેલ ભાડા કરાર વાંચ્યો છે અને તેની શરતો સંતુલિત લાગે છે. મારા રેકોર્ડ માટે કૃપા કરીને અંતિમ સહી કરેલી નકલ મોકલશો.',
    },
    internship: {
      agreement: 'ઇન્ટર્નશિપ/ફ્રેશર ઓફર લેટર',
      recipient: 'HR ટીમ',
      intro: 'ઓફર સ્વીકારતાં પહેલાં મેં ઇન્ટર્નશિપ/ફ્રેશર ઓફર લેટર વાંચ્યો છે અને થોડી શરતો સ્પષ્ટ કરવી છે:',
      exposure: (amount) =>
        `મારા વાંચન પ્રમાણે આ શરતોથી ${amount} સુધીની રકમ જોખમમાં આવે છે. હું આ તક માટે ઉત્સુક છું અને ન્યાયી, સંતુલિત શરતો પર જોડાવા માંગુ છું — શું આપ આ કલમો સુધારીને સુધારેલો ઓફર લેટર મોકલી શકશો?`,
      ask: 'હું આ તક માટે ઉત્સુક છું અને ન્યાયી, સંતુલિત શરતો પર જોડાવા માંગુ છું — શું આપ આ કલમો સુધારીને સુધારેલો ઓફર લેટર મોકલી શકશો?',
      balanced: 'મેં ઇન્ટર્નશિપ/ફ્રેશર ઓફર લેટર વાંચ્યો છે અને તેની શરતો સંતુલિત લાગે છે. હું ઓફર સ્વીકારવા તૈયાર છું — કૃપા કરીને મારા રેકોર્ડ માટે અંતિમ સહી કરેલો દસ્તાવેજ મોકલશો.',
    },
    hello: (recipient) => `નમસ્તે ${recipient},`,
    thanks: 'આભાર.',
  },
  hi: {
    pg: {
      agreement: 'PG/हॉस्टल किराया समझौता',
      recipient: 'मकान मालिक / PG संचालक',
      intro: 'हस्ताक्षर करने से पहले मैंने PG/हॉस्टल किराया समझौता पढ़ा है और कुछ शर्तों पर बात करनी है:',
      exposure: (amount) =>
        `मेरी समझ से इन शर्तों से ${amount} तक की राशि जोखिम में आती है। मैं एक निष्पक्ष और संतुलित समझौता करने के लिए तैयार हूँ — क्या आप इन क्लॉज़ को ठीक करके नया ड्राफ़्ट भेज सकते हैं?`,
      ask: 'मैं एक निष्पक्ष और संतुलित समझौता करने के लिए तैयार हूँ — क्या आप इन क्लॉज़ को ठीक करके नया ड्राफ़्ट भेज सकते हैं?',
      balanced: 'मैंने PG/हॉस्टल किराया समझौता पढ़ा है और इसकी शर्तें संतुलित लगती हैं। कृपया मेरे रिकॉर्ड के लिए अंतिम हस्ताक्षरित प्रति भेजें।',
    },
    internship: {
      agreement: 'इंटर्नशिप/फ़्रेशर ऑफ़र लेटर',
      recipient: 'HR टीम',
      intro: 'ऑफ़र स्वीकार करने से पहले मैंने इंटर्नशिप/फ़्रेशर ऑफ़र लेटर पढ़ा है और कुछ शर्तों पर बात करनी है:',
      exposure: (amount) =>
        `मेरी समझ से इन शर्तों से ${amount} तक की राशि जोखिम में आती है। मैं इस अवसर के लिए उत्साहित हूँ और निष्पक्ष, संतुलित शर्तों पर साथ जुड़ने में मेरी रुचि है — क्या आप इन क्लॉज़ को ठीक करके सुधारा हुआ ऑफ़र लेटर भेज सकते हैं?`,
      ask: 'मैं इस अवसर के लिए उत्साहित हूँ और निष्पक्ष, संतुलित शर्तों पर साथ जुड़ने में मेरी रुचि है — क्या आप इन क्लॉज़ को ठीक करके सुधारा हुआ ऑफ़र लेटर भेज सकते हैं?',
      balanced: 'मैंने इंटर्नशिप/फ़्रेशर ऑफ़र लेटर पढ़ा है और इसकी शर्तें संतुलित लगती हैं। मैं ऑफ़र स्वीकार करने के लिए तैयार हूँ — कृपया मेरे रिकॉर्ड के लिए अंतिम हस्ताक्षरित दस्तावेज़ भेजें।',
    },
    hello: (recipient) => `नमस्ते ${recipient},`,
    thanks: 'धन्यवाद।',
  },
};

function resolveRecipient(rawRecipient, language, docType) {
  const kind = docType === 'INTERNSHIP_OFFER' ? 'internship' : 'pg';
  const fallback = MESSAGE_COPY[language][kind].recipient;
  const candidate = toCleanString(rawRecipient, 80);
  if (!candidate) return fallback;

  // Replace generic English role names from the model with natural localized ones.
  const generic = docType === 'INTERNSHIP_OFFER'
    ? /^(hr|hr team|employer|company|recruiter|manager)$/i
    : /^(landlord|owner|pg owner|landlord\s*\/\s*pg owner|hostel owner)$/i;
  return generic.test(candidate) ? fallback : candidate;
}

/**
 * Build a polite, ready-to-send counter-message from verified clauses only.
 * The Worker calls this again after validation so the returned message always
 * uses deterministic, localized text and the final rupee total.
 */
export function generateNegotiationMessage(rawArgs = {}, ctx = {}) {
  const args = asObject(rawArgs);
  const language = normalizeLanguage(ctx.language ?? args.language);
  const docType = ctx.docType ?? args.doc_type;
  const kind = docType === 'INTERNSHIP_OFFER' ? 'internship' : 'pg';
  const copy = MESSAGE_COPY[language];
  const section = copy[kind];
  const recipient = resolveRecipient(args.recipient, language, docType);
  const total = toAmount(ctx.totalExposureRupees ?? args.total_exposure_rupees);

  const rawChanges = Array.isArray(args.changes) ? args.changes : [];
  const changes = [];
  const seenRuleIds = new Set();
  for (const entry of rawChanges) {
    if (changes.length >= 5) break;
    const change = typeof entry === 'string' ? { ruleId: '', request: entry } : asObject(entry);
    const ruleId = toCleanString(change.ruleId ?? change.rule_id, 16);
    const request = toCleanString(change.request ?? change.fairRewrite ?? change.text, 500);
    if (!request) continue;
    const key = `${ruleId}|${request}`;
    if (seenRuleIds.has(key)) continue;
    seenRuleIds.add(key);
    changes.push({ ruleId, request });
  }

  const lines = [copy.hello(recipient), ''];
  if (changes.length === 0) {
    lines.push(section.balanced);
  } else {
    lines.push(section.intro);
    changes.forEach((change, index) => {
      const prefix = change.ruleId ? `[${change.ruleId}] ` : '';
      lines.push(`${index + 1}. ${prefix}${change.request}`);
    });
    lines.push('');
    lines.push(total > 0 ? section.exposure(formatINR(total)) : section.ask);
  }
  lines.push('', copy.thanks);

  return {
    message: lines.join('\n'),
    language,
    docType,
    recipient,
    channel: 'whatsapp_or_email',
    changeCount: changes.length,
    includesExposure: total > 0,
  };
}

const numberProp = (description) => ({ type: 'number', description });

export const TOOL_DECLARATIONS = [
  {
    name: 'calculate_financial_exposure',
    description:
      'Deterministically compute the rupee amount at stake from facts extracted from the document. Call this with all explicit amounts and percentages; use 0 or omit any field not stated. Never do rupee arithmetic yourself.',
    parametersJsonSchema: {
      type: 'object',
      properties: {
        language: { type: 'string', enum: LANGS, description: 'Output language for labels.' },
        doc_type: { type: 'string', enum: ['PG_RENT_AGREEMENT', 'INTERNSHIP_OFFER'] },
        security_deposit: numberProp('Total security deposit stated, in rupees.'),
        monthly_rent: numberProp('Monthly rent stated, in rupees.'),
        deposit_forfeiture: numberProp('Amount the clause says may be forfeited from the deposit, in rupees. Do not double count it as lock_in_penalty.'),
        lock_in_penalty: numberProp('Penalty amount stated for breaking the lock-in, in rupees; 0 if none or already counted as forfeiture.'),
        annual_rent_hike_percent: numberProp('Recurring annual rent increase percentage stated; 0 if none.'),
        arbitrary_deductions: numberProp('Quantified open-ended deductions (cleaning, painting, etc.) stated, in rupees.'),
        training_bond: numberProp('Training-bond amount demanded if the candidate leaves early, in rupees.'),
        withheld_stipend: numberProp('Stipend amount the employer may withhold or forfeit, in rupees.'),
        unpaid_overtime: numberProp('Rupee value of mandatory unpaid overtime if stated, in rupees.'),
        other_amount: numberProp('Any other quantified exposure stated in a flagged clause, in rupees.'),
      },
      required: ['language', 'doc_type'],
    },
  },
  {
    name: 'check_clause_asymmetry',
    description:
      'Deterministically compare the tenant vs landlord notice days in a PG rent agreement, or employee vs employer notice days in an internship offer. Only pass day counts explicitly stated in the document; omit others. Call this before deciding RED/YELLOW severity for a notice clause.',
    parametersJsonSchema: {
      type: 'object',
      properties: {
        language: { type: 'string', enum: LANGS },
        doc_type: { type: 'string', enum: ['PG_RENT_AGREEMENT', 'INTERNSHIP_OFFER'] },
        tenant_notice_days: numberProp('Days the tenant must give to vacate, if stated.'),
        landlord_notice_days: numberProp('Days the landlord must give to end the agreement, if stated.'),
        lock_in_months: numberProp('Lock-in period in months, if stated.'),
        lock_in_penalty: numberProp('Lock-in penalty amount in rupees, if stated.'),
        annual_rent_hike_percent: numberProp('Annual rent hike percentage, if stated.'),
        employee_notice_days: numberProp('Days the intern/employee must give to resign, if stated.'),
        employer_notice_days: numberProp('Days the employer must give to terminate, if stated.'),
      },
      required: ['language', 'doc_type'],
    },
  },
  {
    name: 'generate_negotiation_message',
    description:
      'Generate a polite WhatsApp/email counter-message in the chosen language from verified clauses. Pass each request as a short fair rewrite. The Worker will regenerate the final copy from validated clauses and deterministic totals.',
    parametersJsonSchema: {
      type: 'object',
      properties: {
        language: { type: 'string', enum: LANGS },
        doc_type: { type: 'string', enum: ['PG_RENT_AGREEMENT', 'INTERNSHIP_OFFER'] },
        recipient: { type: 'string', description: 'Who the message is addressed to, e.g. landlord / PG owner or HR team.' },
        total_exposure_rupees: numberProp('Total rupee exposure computed by calculate_financial_exposure.'),
        changes: {
          type: 'array',
          maxItems: 5,
          description: 'Only RED and YELLOW clauses, each with its fair rewrite as the request.',
          items: {
            type: 'object',
            properties: {
              ruleId: { type: 'string' },
              request: { type: 'string', description: 'The fair rewrite to ask for.' },
            },
            required: ['ruleId', 'request'],
          },
        },
      },
      required: ['language', 'doc_type', 'changes'],
    },
  },
];

/** Run a named Worker tool with authoritative document/language context. */
export function executeTool(name, args = {}, ctx = {}) {
  switch (name) {
    case 'calculate_financial_exposure':
      return calculateFinancialExposure(args, ctx);
    case 'check_clause_asymmetry':
      return checkClauseAsymmetry(args, ctx);
    case 'generate_negotiation_message':
      return generateNegotiationMessage(args, ctx);
    default:
      throw new Error(`Unknown tool: ${name}`);
  }
}
