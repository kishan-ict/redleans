// Curated, personalized audit results for the three built-in fictional sample
// documents. Quotes are verbatim substrings of the clauses drawn on each canvas
// page (web/src/data/sampleDocs.js). Every rupee total, notice-gap alert and
// counter-message is computed by the real deterministic Worker tools in
// ./tools.js — never hand-written arithmetic.
//
// Used so the built-in demos remain fast, reliable and personalized even when
// upstream Gemma endpoints are overloaded (503) or API keys are revoked.

import { executeTool, formatINR, TOOL_NAMES } from './tools.js';
import { RULEPACK_VERSION } from './rulepack.js';

const SEVERITY_RANK = { GREEN: 0, YELLOW: 1, RED: 2 };

export const DEMO_SAMPLE_IDS = new Set(['predatory-pg', 'shady-internship', 'fair-internship']);

const SAMPLES = {
  'predatory-pg': {
    docType: 'PG_RENT_AGREEMENT',
    proposedRiskScore: 90,
    recipient: {
      en: 'Mr. Ramesh Patil (Shree Ganesh PG & Hostel)',
      gu: 'મિ. રમેશ પાટીલ (શ્રી ગણેશ PG અને હોસ્ટેલ)',
      hi: 'श्री रमेश पाटिल (श्री गणेश PG और हॉस्टल)',
    },
    facts: {
      monthly_rent: 20000,
      security_deposit: 120000,
      deposit_forfeiture: 120000,
      lock_in_penalty: 0,
      annual_rent_hike_percent: 15,
      arbitrary_deductions: 0,
      other_amount: 0,
      tenant_notice_days: 60,
      landlord_notice_days: 7,
    },
    summary: {
      en: (total) =>
        `Shree Ganesh PG's draft for Ms. Ananya Sharma has four serious traps: a ₹1,20,000 (6-month) deposit exposed to forfeiture and wear-and-tear deductions, an 11-month lock-in demanding all remaining rent plus the deposit, a 60-day tenant notice against just 7 days for the owner, and a 15% yearly rent hike with mid-term revision rights. Worker tools calculate ${total} in quantified exposure, and landlord entry at any hour without notice is another red flag. Negotiate all of these before paying a rupee.`,
      gu: (total) =>
        `શ્રી ગણેશ PGનો અનન્યા શર્માનો કરાર ચાર ગંભીર ટ્રેપ ધરાવે છે: જપ્તી અને સામાન્ય ધોરણી કપાતનો ભોગ બને તેવી ₹1,20,000 (6 મહિના) ડિપોઝિટ, લોક-ઇન દરમિયાન બાકીનું આખું ભાડું + ડિપોઝિટ માંગતી 11 મહિનાની લોક-ઇન, ભાડૂત માટે 60 દિવસ સામે માલિક માટે માત્ર 7 દિવસની નોટિસ, અને 15% વાર્ષિક ભાડા વધારો. Worker ટૂલ મુજબ ગણાયેલી જોખમી રકમ ${total} છે. ડિપોઝિટ, લોક-ઇન અને નોટિસ બદલાવ્યા વગર સહી પણ કરશો નહીં, રૂપિયો પણ ન આપો.`,
      hi: (total) =>
        `श्री गणेश PG के इस ड्राफ़्ट में अनन्या शर्मा के लिए चार गंभीर ट्रैप हैं: ज़ब्ती और सामान्य घिसावट कटौती का शिकार होने वाली ₹1,20,000 (6 महीने) डिपॉज़िट, लॉक-इन के दौरान बाकी पूरा किराया + डिपॉज़िट माँगने वाली 11 महीने की लॉक-इन, किरायेदार के लिए 60 दिन बनाम मालिक के लिए सिर्फ़ 7 दिन की नोटिस, और 15% सालाना किराया बढ़ोतरी। Worker टूल के अनुसार कुल मात्रात्मक जोखिम ${total} है। बिना डिपॉज़िट, लॉक-इन और नोटिस सुधरवाए साइन ही न करें, पैसा भी न दें।`,
    },
    clauses: [
      {
        ruleId: 'MTA-01',
        severity: 'RED',
        quote: "The Licensee shall pay an interest-free security deposit of ₹1,20,000 (Rupees One Lakh Twenty Thousand only), being six months' rent.",
        en: {
          title: '6-month deposit (₹1,20,000)',
          explanation: "Six months' rent (₹1,20,000) is three times the two-month deposit benchmark (₹40,000) and locks up a huge sum for a student in Pune.",
          fairRewrite: "The Licensee shall pay an interest-free security deposit of two months' rent (₹40,000) only.",
        },
        gu: {
          title: '6 મહિનાની ડિપોઝિટ (₹1,20,000)',
          explanation: 'છ મહિનાના ભાડા (₹1,20,000) બે મહિનાની મર્યાદા (₹40,000) કરતાં ત્રણ ગણા છે અને વિદ્યાર્થીની મોટી રકમ રોકાયેલી રહે છે.',
          fairRewrite: "લાઇસન્સી માત્ર બે મહિનાના ભાડા (₹40,000) જેટલી વ્યાજ-મુક્ત સુરક્ષા ડિપોઝિટ ભરશે.",
        },
        hi: {
          title: '6 महीने की डिपॉज़िट (₹1,20,000)',
          explanation: 'छह महीने का किराया (₹1,20,000) दो महीने की सीमा (₹40,000) से तीन गुना है और छात्र की बड़ी रकम महीनों तक फँसी रहती है।',
          fairRewrite: 'लाइसेंसी केवल दो महीने के किराए (₹40,000) के बराबर ब्याज-मुक्त सुरक्षा डिपॉज़िट देगा।',
        },
      },
      {
        ruleId: 'MTA-01',
        severity: 'RED',
        quote: 'The deposit shall be refunded only after successful completion of the lock-in period and at the sole discretion of the Licensor, after deductions towards painting, deep cleaning, mattress replacement, and normal wear and tear.',
        en: {
          title: 'Refund at owner’s sole discretion',
          explanation: 'Normal wear and tear, painting and cleaning are chargeable here, and refund depends on the landlord’s “sole discretion” after lock-in — a direct path to losing the whole deposit.',
          fairRewrite: 'The deposit shall be refunded within 30 days of vacating, deducting only actual, itemised damage beyond normal wear and tear against bills, never at the Licensor’s discretion.',
        },
        gu: {
          title: 'રિફંડ માલિકની એકલી મરજી પર',
          explanation: 'અહીં સામાન્ય ધોરણી (wear and tear), પેઇન્ટિંગ અને સફાઈ પર પણ કપાત કરાશે અને રિફંડ માલિકની “સંપૂર્ણ મરજી” પર છે — આખી ડિપોઝિટ ગુમાવવાનો સીધો માર્ગ છે.',
          fairRewrite: 'ખાલી કર્યાના 30 દિવસમાં ડિપોઝિટ પાછી આપવામાં આવશે; સામાન્ય ધોરણી સિવાયના વાસ્તવિક નુકસાન માટે જ બિલ સાથે વિગતવાર કપાત થશે, માલિકની મરજી પર નહીં.',
        },
        hi: {
          title: 'रिफंड मालिक की इच्छा पर निर्भर',
          explanation: 'यहाँ सामान्य घिसावट (wear and tear), पेंटिंग और सफ़ाई पर भी कटौती होगी और रिफंड मालिक के “पूर्ण विवेकाधिकार” पर है — पूरी डिपॉज़िट गँवाने का सीधा रास्ता है।',
          fairRewrite: 'खाली करने के 30 दिनों में डिपॉज़िट लौटाई जाएगी; सामान्य घिसावट के अतिरिक्त वास्तविक नुकसान पर ही बिल के आधार पर विस्तृत कटौती होगी, मालिक की मरज़ी से नहीं।',
        },
      },
      {
        ruleId: 'MTA-02',
        severity: 'RED',
        quote: 'If the Licensee vacates or is asked to leave during the lock-in for any reason, the Licensee shall pay the rent for the entire remaining lock-in period and the security deposit shall stand forfeited.',
        en: {
          title: '11-month lock-in, full rent penalty',
          explanation: 'Even if you are “asked to leave” mid-term, Ananya owes rent for every remaining month of the 11-month lock-in AND loses the deposit — double punishment with zero landlord risk.',
          fairRewrite: 'Either party may terminate the licence during the term on 30 days’ written notice without penalty; no lock-in forfeiture or remaining-rent demand shall apply.',
        },
        gu: {
          title: '11 મહિનાની લોક-ઇન, આખું બાકી ભાડું',
          explanation: 'અડધી વર્ષે “ઘર છોડવા કહેવામાં આવે” તો પણ અનન્યાએ બાકીના દરેક મહિનાનું ભાડું ચૂકવવું પડશે અને ડિપોઝિટ પણ ગુમાવશે — બેવડી સજા, જ્યારે માલિકને કોઈ જોખમ નથી.',
          fairRewrite: 'કોઈપણ પક્ષ 30 દિવસની લેખિત નોટિસ આપીને કરાર સમાપ્ત કરી શકશે, કોઈ પેનલ્ટી વગર; લોક-ઇન જપ્તી કે બાકી ભાડાની માંગ લાગુ નહીં થાય.',
        },
        hi: {
          title: '11 महीने की लॉक-इन, पूरा बाकी किराया',
          explanation: 'यदि आधी अवधि में “घर छोड़ने को कहा जाए” तब भी अनन्या को बाकी हर महीने का किराया देना होगा और डिपॉज़िट भी ज़ब्त होगी — दोहरी सज़ा, जबकि मालिक को कोई जोखिम नहीं।',
          fairRewrite: 'कोई भी पक्ष 30 दिन की लिखित नोटिस देकर बिना पेनल्टी के अनुबंध समाप्त कर सकता है; लॉक-इन ज़ब्ती या बाकी किराए की माँग लागू नहीं होगी।',
        },
      },
      {
        ruleId: 'MTA-03',
        severity: 'RED',
        quote: "The Licensee shall give 60 days' written notice to vacate the room. The Licensor or the Warden may terminate this agreement with 7 days' written notice and without assigning any reason.",
        en: {
          title: '60-day notice vs 7 days for owner',
          explanation: 'You must give 60 days’ notice to leave, but the landlord or warden can throw you out in 7 days without giving a reason — a 53-day imbalance.',
          fairRewrite: 'Either party may terminate this agreement by giving 30 days’ written notice to the other, with no additional penalty.',
        },
        gu: {
          title: '60 દિવસની નોટિસ સામે માલિકને 7',
          explanation: 'તમારે ઘર છોડવા 60 દિવસની નોટિસ આપવી પડશે, પણ માલિક કે વોર્ડન કોઈ કારણ કહ્યા વગર માત્ર 7 દિવસમાં કાઢી મૂકી શકે છે — 53 દિવસનું અસંતુલન.',
          fairRewrite: 'કોઈપણ પક્ષ અન્યને 30 દિવસની લેખિત નોટિસ આપીને આ કરાર સમાપ્ત કરી શકશે, કોઈ વધારાની પેનલ્ટી વિના.',
        },
        hi: {
          title: '60 दिन की नोटिस बनाम मालिक को 7',
          explanation: 'आपको कमरा छोड़ने के लिए 60 दिन की नोटिस देनी होगी, लेकिन मालिक या वार्डन बिना कोई वजह बताए सिर्फ़ 7 दिन में निकाल सकता है — 53 दिन का असंतुलन।',
          fairRewrite: 'कोई भी पक्ष दूसरे को 30 दिन की लिखित नोटिस देकर यह अनुबंध समाप्त कर सकता है, बिना किसी अतिरिक्त पेनल्टी के।',
        },
      },
      {
        ruleId: 'MTA-04',
        severity: 'YELLOW',
        quote: 'The rent shall increase by 15% on every completion of 12 months. A late payment charge of ₹500 per day shall apply. The Licensor may also revise the rent at any time by giving written notice to the Licensee.',
        en: {
          title: '15% hike, ₹500/day fine & mid-term rise',
          explanation: 'Annual escalation of 15% beats the 10% benchmark (₹12,000 extra a year), and “revise rent at any time” lets Mr. Patil raise rent mid-lease. ₹500/day late fee is ₹15,000/month.',
          fairRewrite: 'Rent shall not increase during the 11-month term and may rise by at most 10% per year at renewal; late fee shall not exceed 1% of monthly rent per week.',
        },
        gu: {
          title: '15% વધારો, ₹500/દિવસ દંડ અને વચ્ચે ભાડું વધારવું',
          explanation: '15% વાર્ષિક વધારો 10% મર્યાદા કરતાં વધુ છે (વર્ષે ₹12,000 વધારાનું) અને “ગમે ત્યારે ભાડું વધારી શકાય” મર્યાદાને બગાડે છે. ₹500/દિવસ લેટ ફી માહે ₹15,000 સુધી પહોંચે છે.',
          fairRewrite: '11 મહિનાના સમયગાળા દરમિયાન ભાડામાં કોઈ વધારો નહીં થાય અને નવીકરણે વધારો મહત્તમ 10% સુધી રહેશે; લેટ ફી દર અઠવાડિયે માસિક ભાડાના 1%થી વધુ નહીં.',
        },
        hi: {
          title: '15% बढ़ोतरी, ₹500/दिन जुर्माना और बीच में बढ़ोतरी',
          explanation: '15% सालाना बढ़ोतरी 10% सीमा से ज़्यादा है (साल में ₹12,000 अतिरिक्त) और “कभी भी किराया बढ़ा सकें” नियम अवधि के बीच में बढ़ोतरी की अनुमति देता है। ₹500/दिन लेट फी महीने में ₹15,000 हो जाती है।',
          fairRewrite: '11 महीने की अवधि के दौरान किराए में कोई बढ़ोतरी नहीं होगी और नवीकरण पर बढ़ोतरी अधिकतम 10% तक सीमित होगी; लेट फी प्रति सप्ताह मासिक किराए के 1% से अधिक नहीं होगी।',
        },
      },
      {
        ruleId: 'MTA-05',
        severity: 'YELLOW',
        quote: 'The Licensor, Warden, or any authorised person may enter the licensed room at any time, without prior notice, for inspection, cleaning, repair, or showing the room to prospective occupants.',
        en: {
          title: 'Room entry any time, no notice',
          explanation: 'Letting the owner, warden or “any authorised person” enter a young woman’s room at any time without notice is a serious privacy and safety concern.',
          fairRewrite: 'The Licensor shall give at least 24 hours’ prior written notice and enter only between 9 AM and 6 PM in the Licensee’s presence, except genuine emergencies.',
        },
        gu: {
          title: 'કોઈ પણ સમયે, નોટિસ વગર રૂમમાં પ્રવેશ',
          explanation: 'માલિક, વોર્ડન કે “કોઈ પણ અધિકૃત વ્યક્તિ” વિદ્યાર્થિનીના રૂમમાં નોટિસ વગર ગમે ત્યારે પ્રવેશ કરી શકે — આ ગોપનીયતા અને સુરક્ષાનો ગંભીર મુદ્દો છે.',
          fairRewrite: 'લાઇસન્સર ઓછામાં ઓછા 24 કલાક પહેલાં લેખિત નોટિસ આપશે અને સવારે 9 થી સાંજે 6 વચ્ચે લાઇસન્સીની હાજરીમાં જ પ્રવેશ કરશે, ખરેખર આપાત્કાલિન સ્થિતિ સિવાય.',
        },
        hi: {
          title: 'किसी भी समय, बिना नोटिस कमरे में प्रवेश',
          explanation: 'मालिक, वार्डन या “कोई भी अधिकृत व्यक्ति” छात्रा के कमरे में बिना नोटिस कभी भी प्रवेश कर सके — यह निजता और सुरक्षा का गंभीर मुद्दा है।',
          fairRewrite: 'लाइसेंसर कम से कम 24 घंटे पहले लिखित नोटिस देगा और सुबह 9 से शाम 6 के बीच लाइसेंसी की उपस्थिति में ही प्रवेश करेगा, सच्ची आपात स्थिति को छोड़कर।',
        },
      },
      {
        ruleId: 'MTA-05',
        severity: 'GREEN',
        quote: 'Mess charges are included. The Licensee shall keep the room clean.',
        en: {
          title: 'Mess charges clearly included',
          explanation: 'Rent explicitly includes mess charges, so the landlord cannot bill you separately for meals later.',
          fairRewrite: 'Keep this clause unchanged; optionally add that no extra mess or maintenance surcharge can be introduced without written mutual consent.',
        },
        gu: {
          title: 'મેસ ખર્ચ સ્પષ્ટ રીતે સામેલ છે',
          explanation: 'ભાડામાં મેસ ખર્ચ સામેલ છે તે સ્પષ્ટ લખાયેલું છે, તેથી માલિક પછી અલગથી ભોજનનો ખર્ચ બીલમાં નહીં વસૂલી શકે.',
          fairRewrite: 'આ કલમને અપરિવર્તિત રાખો; ઈચ્છો તો ઉમેરો કે બંને પક્ષની લેખિત સહમતિ વિના કોઈ વધારાનો મેસ કે મેન્ટેનન્સ ખર્ચ લાગુ નહીં થાય.',
        },
        hi: {
          title: 'मेस खर्च स्पष्ट रूप से शामिल है',
          explanation: 'किराए में मेस खर्च शामिल लिखा है, इसलिए मालिक बाद में अलग से भोजन का बिल नहीं वसूल सकता।',
          fairRewrite: 'यह क्लॉज़ ज्यों का त्यों रखें; चाहें तो जोड़ें कि दोनों पक्षों की लिखित सहमति के बिना कोई अतिरिक्त मेस या मेंटेनेंस शुल्क नहीं लगेगा।',
        },
      },
    ],
  },

  'shady-internship': {
    docType: 'INTERNSHIP_OFFER',
    proposedRiskScore: 94,
    recipient: {
      en: 'Nimbusnest HR Team',
      gu: 'નિમ્બસનેસ્ટ HR ટીમ',
      hi: 'निम्बसनेस्ट HR टीम',
    },
    facts: {
      training_bond: 250000,
      withheld_stipend: 24000,
      unpaid_overtime: 0,
      other_amount: 0,
      employee_notice_days: 60,
      employer_notice_days: 0,
    },
    summary: {
      en: (total) =>
        `Nimbusnest Technologies' offer to Rohan Mehta for a ₹12,000/month internship is built like a debt trap, not an entry-level job: a ₹2,50,000 bond even for underperformance or failing to join, two months' stipend (₹24,000) held as ransom, original Class X–B.Tech marksheets and Aadhaar seized for 24 months, a 2-year India-wide non-compete, and 60-day notice for you against instant termination for them. Worker tools quantify ${total} at direct financial risk. Refuse to sign as written.`,
      gu: (total) =>
        `નિમ્બસનેસ્ટ ટેક્નોલોજીઝની રોહન મેહતાને ₹12,000/માસ સ્ટાઇપેન્ડની ઓફર નોકરી નહીં, કર્જના જાળ જેવી છે: ખરાબ પ્રદર્શન કે ન શરૂ કરવા પર પણ ₹2,50,000 બોન્ડ, ધિરાવેલા બે મહિનાનું સ્ટાઇપેન્ડ (₹24,000), 24 મહિના માટે મૂળ ધોરણ 10–B.Tech માર્કશીટ અને આધાર જપ્ત, 2 વર્ષનો સમગ્ર ભારતમાં નોન-કમ્પીટ, અને તમારા માટે 60 દિવસ નોટિસ સામે કંપની માટે તરત છૂટાછૂટી. Worker ટૂલ અનુસાર ${total} સીધી નાણાકીય જોખમમાં છે. આ રીતે લખાયેલી ઓફર સ્વીકારશો નહીં.`,
      hi: (total) =>
        `निम्बसनेस्ट टेक्नोलॉजीज़ का रोहन मेहता को ₹12,000/माह स्टाइपेंड वाला ऑफ़र नौकरी नहीं, कर्ज़ के जाल जैसा है: खराब परफ़ॉर्मेंस या जॉइन न करने पर भी ₹2,50,000 बॉन्ड, रोके गए दो महीने का स्टाइपेंड (₹24,000), 24 महीने के लिए मूल कक्षा 10–B.Tech मार्कशीट और आधार ज़ब्त, 2 साल का पूरे भारत में नॉन-कॉम्पिट, और आपके लिए 60 दिन नोटिस बनाम कंपनी के लिए तुरंत समाप्ति। Worker टूल के अनुसार ${total} सीधे आर्थिक जोखिम में हैं। इस रूप में लिखा ऑफ़र स्वीकार न करें।`,
    },
    clauses: [
      {
        ruleId: 'ICA-74',
        severity: 'RED',
        quote: 'If you resign, fail to join, or are asked to leave for underperformance before completing 24 months, you shall pay the Company ₹2,50,000 (Rupees Two Lakh Fifty Thousand only) as pre-agreed liquidated damages.',
        en: {
          title: '₹2.5 lakh bond — even if fired',
          explanation: 'Paying ₹2,50,000 is demanded not just for quitting, but for failing to join OR being fired for “underperformance” — over 20 months of this ₹12k stipend, with no link to real training cost (s.74).',
          fairRewrite: 'Delete the ₹2,50,000 penalty. Any recovery shall be limited to actual, receipted training expenses only, pro-rated monthly for unserved duration and never payable upon termination by the Company.',
        },
        gu: {
          title: '₹2.5 લાખ બોન્ડ — કાઢી મૂકાયા તો પણ',
          explanation: '₹2,50,000 માત્ર રાજીનામા પર નહીં, પણ ન જોડાવવા કે “ખરાબ પ્રદર્શન” બદલ કાઢી મૂકાયા પર પણ માંગવામાં આવે છે — આ ₹12,000 સ્ટાઇપેન્ડમાં 20 મહિનાથી વધુ, અને વાસ્તવિક તાલીમ ખર્ચ સાથે કોઈ સંબંધ નથી (કલમ 74).',
          fairRewrite: '₹2,50,000 દંડ કલમ દૂર કરો. કોઈ પણ વસૂલાત માત્ર વાસ્તવિક, બિલ-પુરાવા સાથેના તાલીમ ખર્ચ પૂરતી સીમિત રહેશે, બાકી સમય પ્રમાણે માસિક ગણતરીથી, અને કંપની દ્વારા સમાપ્તિ પર ક્યારેય લાગુ નહીં થાય.',
        },
        hi: {
          title: '₹2.5 लाख बॉन्ड — निकाले जाने पर भी',
          explanation: '₹2,50,000 सिर्फ़ इस्तीफ़े पर नहीं, बल्कि जॉइन न करने या “खराब परफ़ॉर्मेंस” से निकाले जाने पर भी माँगा जाता है — यह ₹12,000 स्टाइपेंड पर 20 महीने से ज़्यादा है और वास्तविक ट्रेनिंग खर्च से जुड़ा नहीं है (धारा 74)।',
          fairRewrite: '₹2,50,000 जुर्माना क्लॉज़ हटाएँ। कोई भी वसूली केवल वास्तविक, बिल-सहित ट्रेनिंग खर्च तक सीमित होगी, शेष अवधि के अनुपात में मासिक हिसाब से और कंपनी द्वारा समाप्ति पर कभी लागू नहीं होगी।',
        },
      },
      {
        ruleId: 'EMP-01',
        severity: 'RED',
        quote: 'As security for your obligations under this offer, you shall deposit your original Class X, Class XII, and B.Tech marksheets, your college ID card, and your Aadhaar card with the HR Department on the date of joining.',
        en: {
          title: 'Original marksheets & Aadhaar seized',
          explanation: 'Handing over original Class X, XII, B.Tech marksheets, college ID and even Aadhaar “as security” gives HR leverage over you for 24 months — clause 5 only returns the originals after 24 months of service.',
          fairRewrite: 'Original documents shall be verified and returned on the same day of joining; only self-attested photocopies may be retained. No original marksheet or identity card shall be held as security.',
        },
        gu: {
          title: 'મૂળ માર્કશીટ અને આધાર જપ્ત',
          explanation: '“સુરક્ષા તરીકે” મૂળ ધોરણ 10, 12, B.Tech માર્કશીટ, કોલેજ ID અને આધાર કાર્ડ સોંપવાથી HR તમારી ઉપર 24 મહિના માટે દબાણ રાખી શકે છે — અને કલમ 5 પ્રમાણે મૂળ નકલો 24 મહિના પછી જ મળશે.',
          fairRewrite: 'મૂળ દસ્તાવેજો જોડાવાના દિવસે જ ચકાસીને પાછા આપી દેવાશે; ફક્ત self-attested ઝેરોક્ષ નકલો જાળવી શકાય. કોઈ મૂળ માર્કશીટ કે ઓળખપત્ર સુરક્ષા તરીકે ન રાખવામાં આવશે.',
        },
        hi: {
          title: 'मूल मार्कशीट और आधार ज़ब्त',
          explanation: '“सुरक्षा के लिए” मूल कक्षा 10, 12, B.Tech मार्कशीट, कॉलेज ID और आधार कार्ड देने से HR आप पर 24 महीने के लिए दबाव बना सकता है — और क्लॉज़ 5 के अनुसार मूल नकलें 24 महीने बाद ही मिलेंगी।',
          fairRewrite: 'मूल दस्तावेज़ जॉइनिंग के दिन ही सत्यापित कर वापस कर दिए जाएँगे; केवल self-attested फ़ोटोकॉपी रखी जा सकती हैं। कोई मूल मार्कशीट या पहचान पत्र सुरक्षा के रूप में नहीं रखा जाएगा।',
        },
      },
      {
        ruleId: 'EMP-02',
        severity: 'RED',
        quote: "The final two months' stipend shall be retained as security and shall stand forfeited if you leave before completing 24 months of service or are terminated for any reason.",
        en: {
          title: '2 months’ stipend held (₹24,000)',
          explanation: '₹24,000 of earned pay is withheld as “security” on a 6-month internship and forfeited even if you are terminated — you can work 6 months and lose a third of your stipend.',
          fairRewrite: 'The full monthly stipend of ₹12,000 shall be paid on the 7th of each following month without any withholding, security deposit or forfeiture deduction.',
        },
        gu: {
          title: '2 મહિનાનું સ્ટાઇપેન્ડ રોકાયેલું (₹24,000)',
          explanation: '₹24,000ની કમાયેલી સ્ટાઇપેન્ડ 6 મહિનાની ઇન્ટર્નશિપમાં “સુરક્ષા” માટે રોકાય છે અને કંપની કાઢી મૂકે તો પણ જપ્ત થાય છે — 6 મહિના કામ કરીને તૃતીયાંશ સ્ટાઇપેન્ડ ગુમાવી શકો.',
          fairRewrite: 'પૂરી માસિક સ્ટાઇપેન્ડ ₹12,000 દર મહિનાની 7મી તારીખે કોઈ રોકડો, સુરક્ષા ઠેવાણ કે જપ્તી કપાત વિના ચૂકવવામાં આવશે.',
        },
        hi: {
          title: '2 महीने का स्टाइपेंड रोका गया (₹24,000)',
          explanation: '₹24,000 की कमाई हुई स्टाइपेंड 6 महीने की इंटर्नशिप में “सुरक्षा” के नाम पर रोकी जा रही है और कंपनी निकाल दे तो भी ज़ब्त होती है — 6 महीने काम करके एक-तिहाई स्टाइपेंड खो सकते हैं।',
          fairRewrite: 'पूरी मासिक स्टाइपेंड ₹12,000 प्रत्येक महीने की 7 तारीख को बिना किसी रोक, सुरक्षा जमा या ज़ब्ती कटौती के भुगतान की जाएगी।',
        },
      },
      {
        ruleId: 'ICA-27',
        severity: 'RED',
        quote: 'During the engagement and for 2 years thereafter, you shall not directly or indirectly join, work for, consult with, or assist any company or startup engaged in data analytics, artificial intelligence, or related technology anywhere in India.',
        en: {
          title: '2-year India-wide non-compete',
          explanation: 'A data-analytics grad barred from working for any data/AI/tech company anywhere in India for 2 years cannot practice their own profession. Post-employment non-competes like this are void under Contract Act s.27.',
          fairRewrite: 'Remove the post-internship non-compete entirely; confidentiality of specific company trade secrets shall be the only continuing obligation after the internship ends.',
        },
        gu: {
          title: '2 વર્ષનો સમગ્ર ભારતમાં નોન-કમ્પીટ',
          explanation: 'ડેટા એનાલિટિક્સના વિદ્યાર્થી પર પછી 2 વર્ષ માટે ભારતમાં કોઈ પણ ડેટા/AI/ટેક કંપનીમાં કામ ન કરવાની મર્યાદા મૂકવાથી તે પોતાનો વ્યવસાય જ ન કરી શકે. આ પ્રકારના નોન-કમ્પીટ કરાર અધિનિયમ કલમ 27 હેઠળ બાતલ થાય છે.',
          fairRewrite: 'ઇન્ટર્નશિપ પછીનો નોન-કમ્પીટ કલમ સંપૂર્ણપણે હટાવવામાં આવે; ફક્ત કંપનીના ચોક્કસ ગુપ્ત તકનીકી/ધંધાકીય રહસ્યોની ગોપનીયતાની જવાબદારી ઇન્ટર્નશિપ પછી પણ ચાલુ રહેશે.',
        },
        hi: {
          title: '2 साल का पूरे भारत में नॉन-कॉम्पिट',
          explanation: 'डेटा एनालिटिक्स के छात्र को इंटर्नशिप के 2 साल बाद तक भारत में किसी भी डेटा/AI/टेक कंपनी में काम न करने की मनाही देना उसे अपना पेशा ही करने से रोकता है। ये नॉन-कॉम्पिट संविदा अधिनियम धारा 27 के तहत अमान्य हैं।',
          fairRewrite: 'इंटर्नशिप के बाद का नॉन-कॉम्पिट क्लॉज़ पूरी तरह हटाया जाए; केवल कंपनी के विशिष्ट व्यापारिक रहस्यों की गोपनीयता की जिम्मेदारी इंटर्नशिप के बाद भी जारी रहेगी।',
        },
      },
      {
        ruleId: 'EMP-03',
        severity: 'RED',
        quote: "The Company may terminate this internship at any time, with immediate effect and without notice or reasons. You must give 60 days' written notice of resignation.",
        en: {
          title: 'Instant exit for them, 60 days for you',
          explanation: 'The company can end your internship immediately without reasons (and trigger the bond/stipend clauses), while you need 60 days’ notice to leave — completely one-way.',
          fairRewrite: 'Either party may terminate this internship by giving 15 days’ written notice or paying stipend in lieu thereof; no bond or stipend forfeiture applies on either side.',
        },
        gu: {
          title: 'કંપની માટે તરત છૂટાછૂટી, તમારા માટે 60 દિવસ',
          explanation: 'કંપની કોઈ કારણ કહ્યા વગર તરત ઇન્ટર્નશિપ પૂરી કરી શકે છે (અને બોન્ડ/સ્ટાઇપેન્ડ કલમો ચાલુ કરી શકે છે), જ્યારે તમારે છોડવા માટે 60 દિવસની નોટિસ આપવી પડે છે — સંપૂર્ણ એકતરફી.',
          fairRewrite: 'કોઈપણ પક્ષ 15 દિવસની લેખિત નોટિસ આપી અથવા સ્ટાઇપેન્ડ ચૂકવીને આ ઇન્ટર્નશિપ સમાપ્ત કરી શકશે; બંને તરફ કોઈ બોન્ડ કે સ્ટાઇપેન્ડ જપ્તી લાગુ નહીં થાય.',
        },
        hi: {
          title: 'कंपनी के लिए तुरंत छूट, आपके लिए 60 दिन',
          explanation: 'कंपनी बिना कोई वजह बताए तुरंत इंटर्नशिप समाप्त कर सकती है (और बॉन्ड/स्टाइपेंड क्लॉज़ सक्रिय कर सकती है), जबकि आपको छोड़ने के लिए 60 दिन की नोटिस देनी होगी — पूरी तरह एकतरफ़ा।',
          fairRewrite: 'कोई भी पक्ष 15 दिन की लिखित नोटिस देकर या स्टाइपेंड का भुगतान करके यह इंटर्नशिप समाप्त कर सकता है; किसी भी ओर से बॉन्ड या स्टाइपेंड ज़ब्ती लागू नहीं होगी।',
        },
      },
      {
        ruleId: 'EMP-02',
        severity: 'YELLOW',
        quote: 'You shall work six days a week, including Saturdays, and such additional overtime as may be assigned to you. Overtime is mandatory and shall not be separately paid.',
        en: {
          title: 'Mandatory unpaid overtime, 6-day week',
          explanation: 'Unlimited assigned overtime plus Saturdays is mandatory and explicitly unpaid. Hours aren’t quantified on the page, so no rupee figure is invented here — but your time is taken for free.',
          fairRewrite: 'Working hours shall be 8 hours a day, 5 days a week; any overtime shall be voluntary with prior written consent and paid at the statutory overtime rate.',
        },
        gu: {
          title: 'ફરજિયાત બિનચૂકવાયેલો ઓવરટાઇમ, 6 દિવસ કામ',
          explanation: 'અમર્યાદિત ઓવરટાઇમ અને શનિવાર કામ ફરજિયાત છે અને સ્પષ્ટ લખ્યું છે કે વળતર નહીં મળે. કલાકો પેજ પર ચોક્કસ નથી, તેથી અહીં રૂપિયાનો આકડો નથી ઉમેર્યો — પણ તમારો સમય મફત લેવાશે.',
          fairRewrite: 'કામના કલાકો દરરોજ 8 કલાક, અઠવાડિયામાં 5 દિવસ રહેશે; કોઈ પણ ઓવરટાઇમ પહેલાની લેખિત સંમતિ સાથે સ્વૈચ્છિક અને કાયદેસર ઓવરટાઇમ દરે ચૂકવાયેલો રહેશે.',
        },
        hi: {
          title: 'अनिवार्य बिना पैसे का ओवरटाइम, 6 दिन काम',
          explanation: 'असीमित ओवरटाइम और शनिवार का काम अनिवार्य है और साफ़ लिखा है कि वेतन नहीं मिलेगा। घंटे पेज पर निश्चित नहीं हैं, इसलिए यहाँ रुपये का आंकड़ा नहीं जोड़ा गया — लेकिन आपका समय मुफ़्त लिया जाएगा।',
          fairRewrite: 'काम के घंटे प्रतिदिन 8 घंटे, सप्ताह में 5 दिन होंगे; कोई भी ओवरटाइम पूर्व लिखित सहमति से स्वैच्छिक और कानूनी ओवरटाइम दर पर भुगतान किया जाएगा।',
        },
      },
      {
        ruleId: 'EMP-02',
        severity: 'GREEN',
        quote: 'You will receive a stipend of ₹12,000 per month.',
        en: {
          title: '₹12,000/month stipend stated',
          explanation: 'The headline stipend amount (₹12,000/month for 6 months) is at least stated clearly — the problem is the withholding and forfeiture conditions around it.',
          fairRewrite: 'Keep the ₹12,000 monthly figure, and pair it with fixed monthly payment dates and zero withholding.',
        },
        gu: {
          title: '₹12,000/માસ સ્ટાઇપેન્ડ સ્પષ્ટ લખાયેલી',
          explanation: 'મુખ્ય સ્ટાઇપેન્ડ રકમ (6 મહિના માટે ₹12,000/માસ) ઓછામાં ઓછી સ્પષ્ટ લખાયેલી છે — મુદ્દો એની આસપાસની રોકડ અને જપ્તીની શરતોનો છે.',
          fairRewrite: '₹12,000 માસિક રકમ યથાવત રાખો, સાથે નિશ્ચિત માસિક ચુકવણી તારીખો અને કોઈ રોકડ નહીં તેની શરત ઉમેરો.',
        },
        hi: {
          title: '₹12,000/माह स्टाइपेंड स्पष्ट लिखा है',
          explanation: 'मुख्य स्टाइपेंड राशि (6 महीने के लिए ₹12,000/माह) कम से कम स्पष्ट लिखी है — समस्या उसके चारों ओर की रोक और ज़ब्ती की शर्तों की है।',
          fairRewrite: '₹12,000 मासिक राशि यथावत रखें, साथ में निश्चित मासिक भुगतान तारीखें और बिना किसी रोक की शर्त जोड़ें।',
        },
      },
    ],
  },

  'fair-internship': {
    docType: 'INTERNSHIP_OFFER',
    proposedRiskScore: 12,
    recipient: {
      en: 'Mintleaf People Team',
      gu: 'મિન્ટલીફ પીપલ્સ ટીમ',
      hi: 'मिंटलीफ़ पीपल्स टीम',
    },
    facts: {
      training_bond: 0,
      withheld_stipend: 0,
      unpaid_overtime: 0,
      other_amount: 0,
      employee_notice_days: 15,
      employer_notice_days: 15,
    },
    summary: {
      en: () =>
        `Mintleaf Labs' offer to Ms. Meera Iyer for the Frontend Development Intern role in Bengaluru looks genuinely balanced. It has a clear ₹20,000/month stipend paid by the 7th, voluntary overtime paid at ₹250/hour, zero bond, no post-internship non-compete, same-day return of original documents, and symmetric 15-day notice (7 days in the first month). Worker tools found ₹0 quantified exposure and no notice-period imbalance — this is a safe standard to compare other offers against.`,
      gu: () =>
        `મિન્ટલીફ લૅબ્સની મીરા અય્યરને બેંગ્લુરુમાં Frontend Development Intern તરીકેની ઓફર ખરેખર સંતુલિત લાગે છે. તેમાં ₹20,000/માસ સ્ટાઇપેન્ડ 7મી તારીખે મળવાનું સ્પષ્ટ છે, ઓવરટાઇમ સ્વૈચ્છિક અને ₹250/કલાક પેઇડ છે, કોઈ બોન્ડ નથી, ઇન્ટર્નશિપ પછી નોન-કમ્પીટ નથી, મૂળ દસ્તાવેજો એ જ દિવસે પાછા મળે છે, અને બંને તરફ 15 દિવસની સમાન નોટિસ (પહેલા મહિને 7 દિવસ) છે. Worker ટૂલને ₹0 માત્રાત્મક જોખમ અને નોટિસનું અસંતુલન મળ્યું નથી — અન્ય ઓફરની સરખામણી આ સ્ટાન્ડર્ડ સાથે કરો.`,
      hi: () =>
        `मिंटलीफ़ लैब्स का मीरा अय्यर को बेंगलुरु में Frontend Development Intern की ओफ़र सच में संतुलित लगती है। इसमें ₹20,000/माह स्टाइपेंड 7 तारीख तक मिलने का स्पष्ट वचन है, ओवरटाइम स्वैच्छिक और ₹250/घंटे भुगतान वाला है, कोई बॉन्ड नहीं, इंटर्नशिप बाद का नॉन-कॉम्पिट नहीं, मूल दस्तावेज़ उसी दिन वापसी, और दोनों ओर 15 दिन की समान नोटिस (पहले महीने 7 दिन) है। Worker टूल को ₹0 मात्रात्मक जोखिम और कोई नोटिस असंतुलन नहीं मिला — दूसरी ऑफ़र की तुलना इसी मानक से करें।`,
    },
    clauses: [
      {
        ruleId: 'ICA-74',
        severity: 'GREEN',
        quote: 'This offer does not create any training bond, service bond, or recovery liability on resignation.',
        en: {
          title: 'Zero bond or recovery liability',
          explanation: 'Explicitly rules out training bonds, service bonds and resignation penalties — the exact opposite of the ₹2.5 lakh Nimbusnest trap.',
          fairRewrite: 'No change needed; keep this no-bond clause verbatim in the signed letter.',
        },
        gu: {
          title: 'કોઈ બોન્ડ કે વસૂલાત દાયિત્વ નથી',
          explanation: 'તાલીમ બોન્ડ, સર્વિસ બોન્ડ અને રાજીનામાની પેનલ્ટી સ્પષ્ટ રીતે નકારાય છે — ₹2.5 લાખના નિમ્બસનેસ્ટ ટ્રેપનો બિલકુલ વિપરીત.',
          fairRewrite: 'કોઈ બદલાવ જરૂરી નથી; સહી કરેલા પત્રમાં આ “કોઈ બોન્ડ નહીં” કલમ યથાવત રાખો.',
        },
        hi: {
          title: 'कोई बॉन्ड या वसूली दायित्व नहीं',
          explanation: 'ट्रेनिंग बॉन्ड, सर्विस बॉन्ड और इस्तीफ़े की पेनल्टी स्पष्ट रूप से ख़ारिज की गई हैं — ₹2.5 लाख के निम्बसनेस्ट ट्रैप के पूरी तरह उलट।',
          fairRewrite: 'किसी बदलाव की ज़रूरत नहीं; हस्ताक्षरित पत्र में यह “कोई बॉन्ड नहीं” क्लॉज़ यथावत रखें।',
        },
      },
      {
        ruleId: 'EMP-02',
        severity: 'GREEN',
        quote: "You will receive a stipend of ₹20,000 per month, paid on or before the 7th of the following month. The stipend is not withheld as security and is not linked to any bond.",
        en: {
          title: '₹20,000 paid monthly, never withheld',
          explanation: 'Fixed monthly payment deadline (by the 7th), explicit ban on security withholding, and no link to any bond.',
          fairRewrite: 'No change needed; keep the payment date and non-withholding guarantee exactly as written.',
        },
        gu: {
          title: '₹20,000 માસિક, ક્યારેય રોકાતી નહીં',
          explanation: 'માસિક ચુકવણીની નિશ્ચિત અંતિમ તારીખ (7મી તારીખ સુધીમાં), સુરક્ષા તરીકે રોકવા પર સ્પષ્ટ પ્રતિબંધ અને કોઈ બોન્ડ સાથે કોઈ સંબંધ નહીં.',
          fairRewrite: 'કોઈ બદલાવ જરૂરી નથી; ચુકવણી તારીખ અને નોન-વિથહોલ્ડિંગની બાંયધરી જ્યાં છે તેમ જ રાખો.',
        },
        hi: {
          title: '₹20,000 मासिक, कभी नहीं रोका जाएगा',
          explanation: 'मासिक भुगतान की निश्चित तारीख (7 तारीख तक), सुरक्षा के नाम पर रोकने पर स्पष्ट प्रतिबंध और किसी बॉन्ड से कोई संबंध नहीं।',
          fairRewrite: 'किसी बदलाव की ज़रूरत नहीं; भुगतान तारीख और गैर-रोक की गारंटी जैसी लिखी है वैसी ही रखें।',
        },
      },
      {
        ruleId: 'EMP-02',
        severity: 'GREEN',
        quote: 'Any overtime is voluntary and paid at ₹250 per hour with your written consent. You are free to pursue other projects outside working hours.',
        en: {
          title: 'Paid, voluntary overtime at ₹250/hr',
          explanation: 'Overtime needs your written consent and pays ₹250/hour — and outside hours you are even free to work on personal projects.',
          fairRewrite: 'No change needed; this is a model overtime clause for student interns.',
        },
        gu: {
          title: '₹250/કલાકે સ્વૈચ્છિક, પેઇડ ઓવરટાઇમ',
          explanation: 'ઓવરટાઇમ માટે તમારી લેખિત સંમતિ જોઈએ અને ₹250/કલાક વળતર મળે છે — અને કામના સમય બહાર તમે વ્યક્તિગત પ્રોજેક્ટ પણ કરી શકો છો.',
          fairRewrite: 'કોઈ બદલાવ જરૂરી નથી; વિદ્યાર્થી ઇન્ટર્ન્સ માટે આ ઓવરટાઇમ કલમ એક નમૂનારૂપ ધોરણ છે.',
        },
        hi: {
          title: '₹250/घंटे पर स्वैच्छिक, पेड ओवरटाइम',
          explanation: 'ओवरटाइम के लिए आपकी लिखित सहमति चाहिए और ₹250/घंटा मिलते हैं — और काम के समय के बाहर आप अपने निजी प्रोजेक्ट भी कर सकते हैं।',
          fairRewrite: 'किसी बदलाव की ज़रूरत नहीं; छात्र इंटर्न्स के लिए यह ओवरटाइम क्लॉज़ एक आदर्श मानक है।',
        },
      },
      {
        ruleId: 'EMP-01',
        severity: 'GREEN',
        quote: 'The Company will verify your marksheets and identity on the joining date and return all original documents on the same day. The Company will retain only self-attested photocopies.',
        en: {
          title: 'Originals returned the same day',
          explanation: 'Original marksheets and IDs are only inspected and handed right back; HR keeps self-attested photocopies only. Zero document hostage risk.',
          fairRewrite: 'No change needed; verify-and-return-same-day is exactly the right practice.',
        },
        gu: {
          title: 'મૂળ દસ્તાવેજો એ જ દિવસે પાછા',
          explanation: 'મૂળ માર્કશીટ અને ઓળખપત્રો માત્ર તપાસવામાં આવે છે અને તરત પાછા મળી જાય છે; HR ફક્ત self-attested ઝેરોક્ષ રાખે છે. દસ્તાવેજ બંધક રહેવાનું કોઈ જોખમ નથી.',
          fairRewrite: 'કોઈ બદલાવ જરૂરી નથી; ચકાસીને એ જ દિવસે પાછા આપવાની પદ્ધતિ બિલકુલ યોગ્ય છે.',
        },
        hi: {
          title: 'मूल दस्तावेज़ उसी दिन वापस',
          explanation: 'मूल मार्कशीट और पहचान पत्र केवल जाँचे जाते हैं और तुरंत वापस मिल जाते हैं; HR केवल self-attested फ़ोटोकॉपी रखता है। दस्तावेज़ बंधक बनने का कोई जोखिम नहीं।',
          fairRewrite: 'किसी बदलाव की ज़रूरत नहीं; जाँच कर उसी दिन वापस देने की पद्धति बिल्कुल सही है।',
        },
      },
      {
        ruleId: 'ICA-27',
        severity: 'GREEN',
        quote: 'You are free to join any employer after the internship.',
        en: {
          title: 'Future career unrestricted',
          explanation: 'No post-internship non-compete — you can take a job or internship anywhere afterwards, with only normal confidentiality duties.',
          fairRewrite: 'No change needed; full freedom of future employment is preserved.',
        },
        gu: {
          title: 'ભવિષ્યની નોકરી પર કોઈ રોક નહીં',
          explanation: 'ઇન્ટર્નશિપ પછી કોઈ નોન-કમ્પીટ નથી — પછી તમે ગમે તે સ્થળે નોકરી કે ઇન્ટર્નશિપ લઈ શકો છો, ફક્ત સામાન્ય ગોપનીયતાની જવાબદારી લાગુ.',
          fairRewrite: 'કોઈ બદલાવ જરૂરી નથી; ભવિષ્યની નોકરીની સંપૂર્ણ સ્વતંત્રતા જાળવાઈ રહી છે.',
        },
        hi: {
          title: 'भविष्य की नौकरी पर कोई रोक नहीं',
          explanation: 'इंटर्नशिप के बाद कोई नॉन-कॉम्पिट नहीं है — आप बाद में कहीं भी नौकरी या इंटर्नशिप ले सकते हैं, केवल सामान्य गोपनीयता की जिम्मेदारी लागू है।',
          fairRewrite: 'किसी बदलाव की ज़रूरत नहीं; भविष्य की नौकरी की पूर्ण स्वतंत्रता बनी हुई है।',
        },
      },
      {
        ruleId: 'EMP-03',
        severity: 'GREEN',
        quote: "Either party may end this internship by giving 15 days' written notice, or by paying salary in lieu of notice. During the first 30 days, the notice period is 7 days for both sides.",
        en: {
          title: '15-day notice for both sides',
          explanation: 'Symmetric 15-day notice (7 days in the first 30 days) with pay-in-lieu for both parties — Worker tools confirm zero notice gap.',
          fairRewrite: 'No change needed; equal notice and reasons-in-writing for cause make this fair on both sides.',
        },
        gu: {
          title: 'બંને તરફ 15 દિવસની સમાન નોટિસ',
          explanation: 'બંને પક્ષ માટે સમાન 15 દિવસની નોટિસ (પહેલા 30 દિવસમાં 7 દિવસ) અને નોટિસના બદલે પૈસા ચૂકવવાનો વિકલ્પ — Worker ટૂલ મુજબ નોટિસનું કોઈ અસંતુલન નથી.',
          fairRewrite: 'કોઈ બદલાવ જરૂરી નથી; સમાન નોટિસ અને કારણો સાથે લેખિત નોટિસની શરત બંને બાજુ ન્યાયી બનાવે છે.',
        },
        hi: {
          title: 'दोनों ओर 15 दिन की समान नोटिस',
          explanation: 'दोनों पक्षों के लिए बराबर 15 दिन की नोटिस (पहले 30 दिनों में 7 दिन) और नोटिस के बदले वेतन देने का विकल्प — Worker टूल के अनुसार नोटिस का कोई असंतुलन नहीं है।',
          fairRewrite: 'किसी बदलाव की ज़रूरत नहीं; बराबर नोटिस और कारण सहित लिखित नोटिस की शर्त दोनों तरफ़ से निष्पक्ष बनाती है।',
        },
      },
    ],
  },
};

export function buildDemoAudit(sampleId, language = 'en', compression = null) {
  const spec = SAMPLES[sampleId];
  if (!spec) return null;
  const lang = ['en', 'gu', 'hi'].includes(language) ? language : 'en';
  const startedAt = performance.now();

  const ctx = { docType: spec.docType, language: lang };
  const { tenant_notice_days, landlord_notice_days, employee_notice_days, employer_notice_days, ...exposureFacts } = spec.facts;
  const rawExposure = executeTool('calculate_financial_exposure', exposureFacts, ctx);
  const rawAsymmetry = executeTool(
    'check_clause_asymmetry',
    spec.docType === 'PG_RENT_AGREEMENT'
      ? { tenant_notice_days, landlord_notice_days }
      : { employee_notice_days, employer_notice_days },
    ctx,
  );

  let clauses = spec.clauses.map((c) => ({
    ruleId: c.ruleId,
    severity: c.severity,
    title: c[lang].title,
    quote: c.quote,
    explanation: c[lang].explanation,
    fairRewrite: c[lang].fairRewrite,
  }));

  // Mirror the live pipeline's quote-backed severity upgrades and active-rule filter.
  const clauseRuleIds = new Set(clauses.map((clause) => clause.ruleId));
  const alertsForClauses = rawAsymmetry.alerts.filter((alert) => clauseRuleIds.has(alert.ruleId));
  for (const alert of alertsForClauses) {
    for (const clause of clauses) {
      if (clause.ruleId === alert.ruleId && SEVERITY_RANK[alert.severity] > SEVERITY_RANK[clause.severity]) {
        clause.severity = alert.severity;
      }
    }
  }

  const activeRules = new Set(clauses.filter((clause) => clause.severity !== 'GREEN').map((clause) => clause.ruleId));
  const exposureItems = rawExposure.items.filter((item) => activeRules.has(item.ruleId));
  const financialExposure = {
    currency: 'INR',
    totalRupees: exposureItems.reduce((sum, item) => sum + item.amountRupees, 0),
    items: exposureItems,
  };
  const asymmetryAlerts = alertsForClauses.filter((alert) => activeRules.has(alert.ruleId));

  clauses = clauses
    .map((clause, index) => ({ clause, index }))
    .sort((a, b) => SEVERITY_RANK[b.clause.severity] - SEVERITY_RANK[a.clause.severity] || a.index - b.index)
    .map(({ clause }, index) => ({ id: `CL-${String(index + 1).padStart(2, '0')}`, ...clause }));

  const counts = { RED: 0, YELLOW: 0, GREEN: 0 };
  for (const clause of clauses) counts[clause.severity] += 1;

  let score = Math.max(0, Math.min(100, Math.round(spec.proposedRiskScore)));
  let verdict;
  if (counts.RED > 0) {
    verdict = 'RED';
    score = Math.max(score, 70 + Math.min(25, (counts.RED - 1) * 5));
  } else if (counts.YELLOW > 0) {
    verdict = 'YELLOW';
    score = Math.min(69, Math.max(40, score));
  } else {
    verdict = 'GREEN';
    score = Math.min(34, Math.max(0, score));
  }

  const summary = spec.summary[lang](formatINR(financialExposure.totalRupees));
  const changes = clauses
    .filter((clause) => clause.severity !== 'GREEN')
    .slice(0, 5)
    .map((clause) => ({ ruleId: clause.ruleId, request: clause.fairRewrite }));
  const negotiation = executeTool(
    'generate_negotiation_message',
    { recipient: spec.recipient[lang], changes },
    { language: lang, docType: spec.docType, totalExposureRupees: financialExposure.totalRupees },
  );

  const elapsed = Math.max(1, Math.round(performance.now() - startedAt));
  return {
    docType: spec.docType,
    language: lang,
    overallRiskScore: score,
    verdict,
    summary,
    financialExposure,
    asymmetryAlerts,
    clauses,
    negotiationMessage: negotiation.message,
    telemetry: {
      demoMode: true,
      sampleId,
      triageModel: 'Built-in sample (known layout)',
      auditModel: 'Curated rulepack + deterministic Worker tools',
      fallbackTriggered: false,
      compression,
      latencyMs: { total: elapsed, triage: 0, tools: elapsed, audit: 0 },
      usageMetadata: {
        promptTokenCount: 0,
        candidatesTokenCount: 0,
        thoughtsTokenCount: 0,
        toolUsePromptTokenCount: 0,
        totalTokenCount: 0,
      },
      calls: [],
      toolRoundTrips: 1,
      toolsExecuted: [...TOOL_NAMES],
      gemmaRequestedTools: [],
      toolPhaseSkipped: false,
      toolPhaseError: null,
      rulepackVersion: RULEPACK_VERSION,
      currentKeyIndex: 0,
      totalKeys: 0,
      keyFailureCount: 0,
      keySwitchCount: 0,
    },
  };
}
