import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  ArrowLeft,
  ArrowRight,
  Camera,
  Check,
  CircleAlert,
  FileText,
  ImageUp,
  Info,
  LoaderCircle,
  LockKeyhole,
  RefreshCw,
  ScanText,
  ShieldCheck,
  Sparkles,
  Upload,
  X,
} from 'lucide-react';
import PiiBlurCanvas from './components/PiiBlurCanvas.jsx';
import Scorecard from './components/Scorecard.jsx';
import GemmaInspector from './components/GemmaInspector.jsx';
import { SAMPLE_DOCS, generateSampleDoc } from './data/sampleDocs.js';
import { blobToBase64 } from './utils/imagePrep.js';

const LANGUAGES = [
  { id: 'en', short: 'EN', label: 'English' },
  { id: 'gu', short: 'ગુજ', label: 'ગુજરાતી' },
  { id: 'hi', short: 'हि', label: 'हिन्दी' },
];

const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_FILE_BYTES = 25 * 1024 * 1024;
const API_BASE = String(import.meta.env.VITE_API_URL || '').trim().replace(/\/+$/, '');
const CHOOSE_ANOTHER_CODES = new Set([
  'INVALID_DOCUMENT',
  'UNVERIFIABLE_DOCUMENT',
  'INVALID_IMAGE',
  'UNSUPPORTED_IMAGE',
  'IMAGE_TOO_LARGE',
]);

const COPY = {
  en: {
    app: {
      brandTag: 'fine-print auditor (PG Rent fine-print auditor Internship)',
      brandHome: 'Redleans home — start a new document',
      languageAria: 'Interface and report language',
      inspectorButton: 'Inspector',
      hero: {
        kicker: 'FOR INDIAN STUDENTS, RENTERS FOR INDIAN STUDENTS, RENTERS & FRESHERS FRESHERS v2',
        titleTop: 'Read the',
        titleHighlight: 'fine print.',
        titleBottom: 'Before you sign.',
        body: 'Drop a PG/hostel rent agreement or an internship offer letter. Redleans masks your personal details on-device, then Gemma 4 flags the traps, prices the risk in rupees and drafts your counter-message.',
        chips: ['No login', 'No database', 'PII blur on-device'],
        stampTop: 'POWERED BY',
        stampBottom: 'ZERO LOGIN',
      },
      steps: [
        {
          n: '01',
          title: 'Hide your PII',
          text: 'Blur or black out your name, phone, Aadhaar and address on a local canvas. The mask is baked into the JPEG before upload.',
        },
        {
          n: '02',
          title: 'Gemma 4 reads it',
          text: 'A quick triage rejects non-documents, then a thinking audit flags traps using only the supplied rulepack. Every flag needs an exact quote from the page — no quote, no flag.',
        },
        {
          n: '03',
          title: 'Know your leverage',
          text: 'Get a deterministic rupee exposure, notice-period gap alerts, RED/YELLOW/GREEN cards with fair rewrites, and a ready-to-send counter-message.',
        },
      ],
      upload: {
        kicker: 'START HERE',
        privateTag: 'Private on-device',
        dropTitle: 'Drop a document photo here',
        dropHint: 'or choose a file / snap it with your camera',
        choose: 'Choose image',
        camera: 'Take photo',
        formats: 'JPEG, PNG or WebP · resized to max 1280px wide · JPEG 0.82',
        dropActive: 'Release to load the document',
        privacy: 'Nothing leaves your device until you tap Audit. PII blur happens locally first.',
        localErrors: {
          badType: 'Use a JPEG, PNG or WebP image. On iPhone, screenshot HEIC photos or set the camera to “Most Compatible”.',
          tooBig: 'That photo is over 25 MB. Pick a smaller one or screenshot it.',
          sampleFailed: 'The sample could not be drawn. Try again or upload a photo.',
        },
        samplesKicker: 'THREE FICTIONAL DEMOS',
        samplesTitle: 'No document handy? Try a sample',
        samplesBody: 'Each demo is drawn in your browser as a real JPEG, then goes through the same PII editor, compressor and audit as your own photo.',
        sampleButton: 'Load sample',
        sampleLoading: 'Drawing…',
        sampleNote: 'Samples are clearly marked DEMO and contain fictional names only.',
      },
      editor: {
        back: 'Choose another file',
        kicker: 'STEP 1 · HIDE YOUR PII',
        title: 'Blur or black out personal details',
        body: 'Cover phone numbers, full address, Aadhaar/PAN, roll numbers, signatures or bank details. Redleans only needs the clauses.',
        tipsTitle: 'Worth covering',
        tips: ['Phone number & email', 'Aadhaar / PAN / ID numbers', 'Full home address', 'Signature (optional)'],
        steps: ['Hide PII', 'Audit', 'Scorecard'],
        stepperAria: 'Audit progress',
        scanTitle: 'Ready to audit?',
        scanBody: 'The edited JPEG is sent to your Redleans Worker, where Gemma 4 reads it and deterministic tools do the money math. Nothing is stored.',
        languageTitle: 'Report language',
        languageNote: 'Clause quotes stay in the document’s original language.',
        scanButton: 'Audit this document v2',
        scanningButton: 'Reading the fine print…',
        auditAgainButton: 'Audit again v2',
        cancelButton: 'Cancel scan',
        preparingNote: 'Preparing the image preview…',
        statusTitle: 'What Gemma is doing',
        status: [
          'Reading the page and sorting the document…',
          'Running the 11-rule fine-print check…',
          'Crunching money & notice gaps with Worker tools…',
          'Checking every quote, then scoring…',
        ],
        elapsed: (seconds) => `${seconds}s elapsed`,
        sourceLabels: { upload: 'From upload', camera: 'From camera', sample: 'Demo sample' },
      },
      result: {
        kicker: 'STEP 3 · YOUR REPORT',
        title: 'Your fine-print report',
        newDoc: 'New document',
        openInspector: 'Gemma Inspector',
        inspectorHint: 'See models, latency, token counts, Worker tool calls, key rotation logs and raw JSON.',
      },
      errors: {
        badge: 'AUDIT INTERRUPTED',
        invalidBadge: 'UNSUPPORTED DOCUMENT',
        unverifiableBadge: 'COULD NOT VERIFY',
        defaultTitle: 'That audit did not finish',
        defaultBody: 'Something interrupted the scan. Check your connection and try again.',
        retry: 'Try again',
        dismiss: 'Dismiss',
        inspector: 'Open Inspector',
        invalidTitle: 'This does not look like a rent agreement or internship offer',
        invalidBody:
          'Gemma could not find a readable PG/hostel rent agreement or internship/fresher offer letter on this page. Use a flat, well-lit, upright photo that shows the clauses — or try one of the demo samples.',
        detailLabel: 'Gemma’s note',
        unverifiableTitle: 'Could not verify exact quotes',
        unverifiableBody:
          'Gemma’s clauses did not pass the Quote-or-Drop check, so Redleans will not guess. Retake the photo sharper and straighter, or try a demo sample.',
        byCode: {
          INVALID_IMAGE: 'The image was missing or damaged. Pick the photo again.',
          UNSUPPORTED_IMAGE: 'Use a JPEG, PNG or WebP image. HEIC photos should be screenshotted or converted first.',
          IMAGE_TOO_LARGE: 'That image is too large. Pick a smaller photo or screenshot it.',
          INVALID_LANGUAGE: 'Choose English, Gujarati or Hindi and try again.',
          INVALID_REQUEST: 'The request could not be read. Reload the page and try again.',
          SERVER_NOT_CONFIGURED: 'The Worker is missing its Gemma API key. Add GEMINI_API_KEY as a Worker secret and restart it.',
          GEMMA_RATE_LIMITED: 'Gemma is getting too many requests right now. Wait a few seconds and try again.',
          GEMMA_AUTH_FAILED: 'The Worker could not authenticate with Gemma. Check that GEMINI_API_KEY is a valid key.',
          GEMMA_MODEL_UNAVAILABLE:
            'A Gemma 4 model was not available to this API key. Check model access for gemma-4-26b-a4b-it and gemma-4-31b-it.',
          GEMMA_REQUEST_REJECTED: 'Gemma rejected the request. Check that your API key can use both Gemma 4 models.',
          GEMMA_BUSY: 'Gemma is busy right now. Give it a moment and try again.',
          GEMMA_UNREACHABLE: 'Service temporarily unavailable. Please try again. Make sure it is running (npm run dev in worker/) and try again.',
          AUDIT_FAILED: 'Gemma returned an incomplete audit. Try a sharper, upright photo.',
          INTERNAL_ERROR: 'The Worker hit an unexpected error. Try again, and check the Worker logs if it keeps happening.',
          NETWORK_ERROR: 'Service temporarily unavailable. Please try again. Check your connection and that the Worker is running.',
          SCAN_LOCAL_ERROR: 'Unable to process the uploaded image. Please try a different file.in this browser. Reload the page and try again.',
          BAD_RESPONSE: 'The Worker sent an unexpected response. Check the Worker logs and try again.',
        },
      },
      how: {
        kicker: 'HOW IT WORKS',
        title: 'Three steps. No account, no database.',
        note: 'Gemma 4 26B A4B triages the page; Gemma 4 31B does the thinking audit against a compact 11-rule pack for PG rent agreements (5 rules) and internship offers (6 rules). Worker tools compute every rupee figure and notice gap — the model never does the money math.',
      },
      footer: {
        made: 'Read before you sign.',
        disclaimer:
          'Educational screening only — Redleans is not a lawyer and this is not legal advice. Rules are practical benchmarks, not a prediction of what a court will decide. For a real dispute or a large amount of money, consult a qualified advocate.',
        private: 'Zero login · Zero database · In-memory only',
        gemma: 'Gemma 4 only · official @google/genai SDK',
      },
    },
    canvas: {
      modeLabel: 'Mask mode',
      blur: 'Blur',
      blackout: 'Black out',
      sizeLabel: 'Brush',
      undo: 'Undo',
      reset: 'Reset',
      canvasAria: 'Document preview. Drag over personal details to blur or black them out.',
      loading: 'Preparing your image on-device…',
      loadError: 'Could not open this image',
      loadErrorHint: 'Try a JPEG, PNG or WebP photo under 25 MB. HEIC photos should be screenshotted or converted first.',
      hint: 'DRAG OVER PII TO MASK',
      sourceLabel: 'Source',
      outputLabel: 'Edited JPEG',
      savedLabel: 'Saved',
      privacyNote:
        'Everything on this canvas happens on your device. Blur/blackout is flattened into the JPEG before anything is uploaded.',
    },
    docTypes: {
      PG_RENT_AGREEMENT: 'PG rent agreement',
      INTERNSHIP_OFFER: 'Internship offer',
      INVALID_DOCUMENT: 'Unsupported document',
    },
    languages: { en: 'English', gu: 'ગુજરાતી', hi: 'हिन्दी' },
    scorecard: {
      resultTag: 'FINE-PRINT REPORT',
      scoreLabel: 'RISK SCORE v2',
      verdicts: {
        RED: { label: 'HIGH RISK', headline: 'Serious traps found. Do not sign as-is.' },
        YELLOW: { label: 'NEGOTIATE FIRST', headline: 'Some one-sided terms need a rewrite.' },
        GREEN: { label: 'LOOKS BALANCED', headline: 'No major traps spotted in the fine print.' },
      },
      mismatch: {
        body: (reportLang, uiLang) =>
          `This report was generated in ${reportLang}, so its summary and fair rewrites stay in that language. Scan again to get it in ${uiLang}.`,
      },
      exposure: {
        title: 'Money at stake',
        totalLabel: 'Deterministic Worker total',
        caption:
          'Calculated by Worker tool calculate_financial_exposure from the quoted clauses. It is an indicative exposure, not a legal damages estimate.',
        empty: 'No quantified rupee exposure was found in the flagged clauses.',
      },
      alerts: { title: 'Notice-period imbalance', gapUnit: 'days gap' },
      copyBlock: {
        title: 'Your counter-message',
        subtitle:
          'Built from the verified clauses and the Worker-calculated total. Tweak it so it sounds like you, then send it.',
        button: 'Copy reply',
        copiedLabel: 'Copied!',
        failedLabel: 'Copy failed',
        copiedNote: 'Ready to paste. Send it on WhatsApp or email.',
        failedNote: 'Clipboard is blocked here. Open the preview below and copy it manually.',
        preview: 'Preview the message',
      },
      groups: {
        RED: {
          label: 'RED FLAGS',
          heading: 'Traps to refuse or rewrite',
          hint: 'Clear traps. Ask for these to be removed or rewritten before you sign.',
        },
        YELLOW: {
          label: 'YELLOW FLAGS',
          heading: 'Terms worth negotiating',
          hint: 'One-sided or vague. Push back and get the rewrite in writing.',
        },
        GREEN: {
          label: 'GREEN FLAGS',
          heading: 'Balanced or standard terms',
          hint: 'Fair terms already in your favour. Keep them as they are.',
        },
      },
      clause: {
        quote: 'EXACT QUOTE FROM YOUR DOCUMENT',
        why: 'Why it matters',
        fair: 'Fair replacement to ask for',
      },
      disclaimer:
        'Educational screening only — Redleans is not a lawyer and this is not legal advice. Rules are practical benchmarks, not a prediction of what a court will decide. For a real dispute or a large amount of money, consult a qualified advocate.',
    },
    inspector: {
      title: 'Gemma Inspector',
      subtitle: 'Live telemetry from this audit — no secrets, no image data.',
      close: 'Close inspector',
      scanningTitle: 'Audit in progress',
      scanningText: 'The Inspector fills in as soon as the Worker replies.',
      emptyTitle: 'Nothing audited yet',
      emptyText: 'Run an audit to see the Gemma 4 models, latency, token counts, Worker tool calls and raw JSON response.',
      errorBadge: 'AUDIT ERROR',
      notAvailable: 'Not available for this run',
      triageModel: 'Triage model',
      auditModel: 'Audit model',
      fallback: 'Gemma fallback',
      fallbackYes: 'Used fallback',
      fallbackNo: 'Primary only',
      compression: 'On-device compression',
      latency: 'Latency',
      latencyTotal: 'Total',
      latency🔍 Triage: 'Triage',
      latencyTools: 'Tools',
      latency📊 Audit: 'Audit',
      tokens: 'Token usage',
      tokenInput: 'Input',
      tokenOutput: 'Output',
      tokenThoughts: 'Thinking',
      tokenTotal: 'Total',
      tools: 'Deterministic Worker tools',
      toolRoundTrips: 'round-trips',
      gemmaRequested: 'Tools Gemma asked for',
      toolPhaseSkipped: 'Gemma’s tool turn was skipped; the Worker computed all three tools during finalization.',
      calls: 'Model calls',
      callsEmpty: 'No calls recorded.',
      rawTitle: 'Raw API JSON',
      rawCopy: 'Copy JSON',
      rawCopied: 'Copied',
      rawEmpty: 'The raw response appears here after an audit.',
    },
  },
  gu: {
    app: {
      brandTag: 'ફાઇન-પ્રિન્ટ ઓડિટર',
      brandHome: 'Redleans હોમ — નવો દસ્તાવેજ શરૂ કરો',
      languageAria: 'ઇન્ટરફેસ અને રિપોર્ટની ભાષા',
      inspectorButton: 'ઇન્સ્પેક્ટર',
      hero: {
        kicker: 'ભારતીય વિદ્યાર્થીઓ, ભાડૂઆતો અને ફ્રેશર્સ માટે',
        titleTop: 'સહી કરતાં પહેલાં',
        titleHighlight: 'ફાઇન પ્રિન્ટ',
        titleBottom: 'વાંચી લો.',
        body: 'PG/હોસ્ટેલ ભાડા કરાર કે ઇન્ટર્નશિપ ઓફર લેટર નાખો. Redleans તમારી અંગત વિગતો ડિવાઇસ પર જ ઢાંકે છે, પછી Gemma 4 ટ્રેપ પકડે છે, રૂપિયામાં જોખમ ગણે છે અને તમારો જવાબી સંદેશ તૈયાર કરે છે.',
        chips: ['લોગિન નહીં', 'ડેટાબેઝ નહીં', 'PII બ્લર ડિવાઇસ પર'],
        stampTop: 'POWERED BY',
        stampBottom: 'ZERO LOGIN',
      },
      steps: [
        {
          n: '01',
          title: 'તમારી PII છુપાવો',
          text: 'લોકલ કેનવાસ પર નામ, ફોન, આધાર અને સરનામું બ્લર કે કાળું કરો. અપલોડ પહેલાં માસ્ક JPEGમાં ભળી જાય છે.',
        },
        {
          n: '02',
          title: 'Gemma 4 વાંચે છે',
          text: 'ઝડપી ટ્રાયેજ બિન-દસ્તાવેજ કાઢી નાખે છે, પછી વિચારણાત્મક ઓડિટ ફક્ત આપેલા નિયમસેટથી ટ્રેપ ફ્લેગ કરે છે. દરેક ફ્લેગ માટે પાના પરથી અક્ષરશઃ ટાંકો જરૂરી — ટાંકો નહીં, ફ્લેગ નહીં.',
        },
        {
          n: '03',
          title: 'તમારી તાકાત જાણો',
          text: 'નિશ્ચિત રૂપિયા જોખમ, નોટિસના અંતરની ચેતવણી, ન્યાયી સુધારા સાથે RED/YELLOW/GREEN કાર્ડ અને તૈયાર જવાબી સંદેશ મેળવો.',
        },
      ],
      upload: {
        kicker: 'અહીંથી શરૂ કરો',
        privateTag: 'ડિવાઇસ પર જ ખાનગી',
        dropTitle: 'દસ્તાવેજનો ફોટો અહીં મૂકો',
        dropHint: 'અથવા ફાઇલ પસંદ કરો / કૅમેરાથી ખેંચો',
        choose: 'ઇમેજ પસંદ કરો',
        camera: 'ફોટો લો',
        formats: 'JPEG, PNG કે WebP · વધુમાં વધુ 1280px પહોળાઈ · JPEG 0.82',
        dropActive: 'દસ્તાવેજ લોડ કરવા છોડી દો',
        privacy: 'Audit દબાવો ત્યાં સુધી કંઈ ડિવાઇસ છોડતું નથી. PII બ્લર પહેલાં જ સ્થાનિક રીતે થાય છે.',
        localErrors: {
          badType: 'JPEG, PNG કે WebP ઇમેજ વાપરો. iPhoneમાં HEIC ફોટોનો સ્ક્રીનશોટ લો કે કૅમેરા “Most Compatible” પર રાખો.',
          tooBig: 'આ ફોટો 25 MBથી મોટો છે. નાનો ફોટો પસંદ કરો કે સ્ક્રીનશોટ લો.',
          sampleFailed: 'સેમ્પલ દોરાયું નથી. ફરી પ્રયત્ન કરો કે ફોટો અપલોડ કરો.',
        },
        samplesKicker: 'ત્રણ કાલ્પનિક ડેમો',
        samplesTitle: 'દસ્તાવેજ હાથમાં નથી? સેમ્પલ અજમાવો',
        samplesBody: 'દરેક ડેમો તમારા બ્રાઉઝરમાં સાચા JPEG તરીકે દોરાય છે અને તમારા ફોટા જેવા જ PII એડિટર, કમ્પ્રેસર અને ઓડિટમાંથી પસાર થાય છે.',
        sampleButton: 'સેમ્પલ લોડ કરો',
        sampleLoading: 'દોરાય છે…',
        sampleNote: 'સેમ્પલ પર સ્પષ્ટ DEMO લખેલું છે અને તેમાં ફક્ત કાલ્પનિક નામ છે.',
      },
      editor: {
        back: 'બીજી ફાઇલ પસંદ કરો',
        kicker: 'પગલું 1 · તમારી PII છુપાવો',
        title: 'અંગત વિગતો બ્લર કે કાળી કરો',
        body: 'ફોન નંબર, પૂરું સરનામું, આધાર/PAN, રોલ નંબર, સહી કે બેંક વિગતો ઢાંકો. Redleansને ફક્ત કલમોની જરૂર છે.',
        tipsTitle: 'ઢાંકવા લાયક',
        tips: ['ફોન નંબર અને ઈમેલ', 'આધાર / PAN / ID નંબર', 'પૂરું ઘરનું સરનામું', 'સહી (વૈકલ્પિક)'],
        steps: ['PII છુપાવો', 'ઓડિટ', 'સ્કોરકાર્ડ'],
        stepperAria: 'ઓડિટની પ્રગતિ',
        scanTitle: 'ઓડિટ માટે તૈયાર?',
        scanBody: 'સંપાદિત JPEG તમારા Redleans Workerને મોકલાય છે, જ્યાં Gemma 4 વાંચે છે અને નિશ્ચિત ટૂલ્સ પૈસાની ગણતરી કરે છે. કંઈ સંગ્રહાતું નથી.',
        languageTitle: 'રિપોર્ટની ભાષા',
        languageNote: 'કલમોના ટાંકા દસ્તાવેજની મૂળ ભાષામાં જ રહે છે.',
        scanButton: 'આ દસ્તાવેજ ઓડિટ કરો',
        scanningButton: 'ફાઇન પ્રિન્ટ વંચાય છે…',
        auditAgainButton: 'ફરી ઓડિટ કરો',
        cancelButton: 'સ્કેન રદ કરો',
        preparingNote: 'ઇમેજ પ્રિવ્યૂ તૈયાર થાય છે…',
        statusTitle: 'Gemma શું કરે છે',
        status: [
          'પાનું વંચાય છે અને દસ્તાવેજનો પ્રકાર ઓળખાય છે…',
          '11 નિયમોની ફાઇન-પ્રિન્ટ ચકાસણી ચાલે છે…',
          'Worker ટૂલ્સથી પૈસા અને નોટિસનું અંતર ગણાય છે…',
          'દરેક ટાંકો ચકાસાય છે અને સ્કોર નક્કી થાય છે…',
        ],
        elapsed: (seconds) => `${seconds} સેકન્ડ થયા`,
        sourceLabels: { upload: 'અપલોડમાંથી', camera: 'કૅમેરામાંથી', sample: 'ડેમો સેમ્પલ' },
      },
      result: {
        kicker: 'પગલું 3 · તમારો રિપોર્ટ',
        title: 'તમારો ફાઇન-પ્રિન્ટ રિપોર્ટ',
        newDoc: 'નવો દસ્તાવેજ',
        openInspector: 'Gemma ઇન્સ્પેક્ટર',
        inspectorHint: 'મોડેલ, લેટન્સી, ટોકન, Worker ટૂલ કૉલ અને કાચું JSON જુઓ.',
      },
      errors: {
        badge: 'ઓડિટ પૂરું થયું નથી',
        invalidBadge: 'અમાન્ય દસ્તાવેજ',
        unverifiableBadge: 'ચકાસણી શક્ય નથી',
        defaultTitle: 'આ ઓડિટ પૂરું થઈ શક્યું નથી',
        defaultBody: 'સ્કેન વચ્ચે કંઈક અટક્યું. કનેક્શન ચકાસો અને ફરી પ્રયત્ન કરો.',
        retry: 'ફરી પ્રયત્ન કરો',
        dismiss: 'બંધ કરો',
        inspector: 'ઇન્સ્પેક્ટર જુઓ',
        invalidTitle: 'આ ભાડા કરાર કે ઇન્ટર્નશિપ ઓફર જેવું લાગતું નથી',
        invalidBody:
          'આ પાના પર વાંચી શકાય એવો PG/હોસ્ટેલ ભાડા કરાર કે ઇન્ટર્નશિપ/ફ્રેશર ઓફર લેટર Gemmaને મળ્યો નથી. કલમો દેખાય એવો સપાટ, સારા પ્રકાશવાળો, સીધો ફોટો લો — અથવા ડેમો સેમ્પલ અજમાવો.',
        detailLabel: 'Gemmaની નોંધ',
        unverifiableTitle: 'અક્ષરશઃ ટાંકા ચકાસી શકાયા નથી',
        unverifiableBody:
          'Gemmaની કલમો Quote-or-Drop ચકાસણીમાં પાસ થઈ નથી, તેથી Redleans અનુમાન કરશે નહીં. ફોટો વધુ સ્પષ્ટ અને સીધો લો, અથવા ડેમો સેમ્પલ અજમાવો.',
        byCode: {
          INVALID_IMAGE: 'ઇમેજ ખૂટતી હતી કે બગડેલી હતી. ફોટો ફરી પસંદ કરો.',
          UNSUPPORTED_IMAGE: 'JPEG, PNG કે WebP ઇમેજ વાપરો. HEIC ફોટોનો સ્ક્રીનશોટ લો કે કન્વર્ટ કરો.',
          IMAGE_TOO_LARGE: 'ઇમેજ ઘણી મોટી છે. નાનો ફોટો પસંદ કરો કે સ્ક્રીનશોટ લો.',
          INVALID_LANGUAGE: 'અંગ્રેજી, ગુજરાતી કે હિન્દી પસંદ કરીને ફરી પ્રયત્ન કરો.',
          INVALID_REQUEST: 'વિનંતી વાંચી શકાઈ નથી. પેજ રિલોડ કરીને ફરી પ્રયત્ન કરો.',
          SERVER_NOT_CONFIGURED: 'Workerમાં Gemma API કી નથી. GEMINI_API_KEYને Worker સિક્રેટ તરીકે ઉમેરીને ફરી શરૂ કરો.',
          GEMMA_RATE_LIMITED: 'Gemma પર અત્યારે ઘણી વિનંતીઓ છે. થોડી સેકન્ડ રાહ જોઈને ફરી પ્રયત્ન કરો.',
          GEMMA_AUTH_FAILED: 'Worker Gemma સાથે પ્રમાણિત થઈ શક્યું નથી. GEMINI_API_KEY માન્ય છે કે નહીં ચકાસો.',
          GEMMA_MODEL_UNAVAILABLE:
            'આ API કી માટે Gemma 4 મોડેલ ઉપલબ્ધ નથી. gemma-4-26b-a4b-it અને gemma-4-31b-itની પહોંચ ચકાસો.',
          GEMMA_REQUEST_REJECTED: 'Gemmaએ વિનંતી નકારી. તમારી API કી બંને Gemma 4 મોડેલ વાપરી શકે છે કે નહીં ચકાસો.',
          GEMMA_BUSY: 'Gemma અત્યારે વ્યસ્ત છે. થોડી વાર પછી ફરી પ્રયત્ન કરો.',
          GEMMA_UNREACHABLE:
            'Redleans Worker સુધી પહોંચી શકાયું નથી. તે ચાલુ છે કે નહીં ચકાસો (worker/માં npm run dev) અને ફરી પ્રયત્ન કરો.',
          AUDIT_FAILED: 'Gemmaએ અધૂરું ઓડિટ આપ્યું. વધુ સ્પષ્ટ, સીધો ફોટો અજમાવો.',
          INTERNAL_ERROR: 'Workerમાં અણધારી ભૂલ થઈ. ફરી પ્રયત્ન કરો; વારંવાર થાય તો Worker લોગ ચકાસો.',
          NETWORK_ERROR: 'Redleans Worker સુધી પહોંચી શકાયું નથી. કનેક્શન અને Worker ચાલુ છે કે નહીં ચકાસો.',
          SCAN_LOCAL_ERROR: 'આ બ્રાઉઝરમાં ઇમેજ તૈયાર થઈ શકી નથી. પેજ રિલોડ કરીને ફરી પ્રયત્ન કરો.',
          BAD_RESPONSE: 'Workerે અણધારો જવાબ મોકલ્યો. Worker લોગ ચકાસીને ફરી પ્રયત્ન કરો.',
        },
      },
      how: {
        kicker: 'કેવી રીતે કામ કરે છે',
        title: 'ત્રણ પગલાં. ખાતું નહીં, ડેટાબેઝ નહીં.',
        note: 'Gemma 4 26B A4B પાનાનું ટ્રાયેજ કરે છે; Gemma 4 31B PG ભાડા કરાર (5 નિયમો) અને ઇન્ટર્નશિપ ઓફર (6 નિયમો) માટેના સંક્ષિપ્ત 11-નિયમ પેકથી વિચારણાત્મક ઓડિટ કરે છે. Worker ટૂલ્સ દરેક રૂપિયા રકમ અને નોટિસનું અંતર ગણે છે — મોડેલ પોતે પૈસાની ગણતરી કરતું નથી.',
      },
      footer: {
        made: 'સહી પહેલાં વાંચો.',
        disclaimer:
          'ફક્ત શૈક્ષણિક ચકાસણી, કાયદાકીય સલાહ નથી. Redleans વકીલ નથી; નિયમો વ્યવહારુ માપદંડ છે અને કોર્ટ/રાજ્યના નિયમો અલગ હોઈ શકે. ગંભીર વિવાદ કે મોટી રકમ માટે લાયક વકીલની સલાહ લો.',
        private: 'લોગિન નહીં · ડેટાબેઝ નહીં · ફક્ત મેમરીમાં',
        gemma: 'ફક્ત Gemma 4 · સત્તાવાર @google/genai SDK',
      },
    },
    canvas: {
      modeLabel: 'માસ્ક મોડ',
      blur: 'બ્લર',
      blackout: 'કાળું કરો',
      sizeLabel: 'બ્રશ',
      undo: 'પાછું ખેંચો',
      reset: 'રીસેટ',
      canvasAria: 'દસ્તાવેજનું પ્રિવ્યૂ. અંગત વિગતો પર ખેંચીને તેને બ્લર કે કાળી કરો.',
      loading: 'તમારી ઇમેજ ડિવાઇસ પર તૈયાર થાય છે…',
      loadError: 'આ ઇમેજ ખૂલી શકી નથી',
      loadErrorHint: '25 MBથી નાનો JPEG, PNG કે WebP ફોટો અજમાવો. HEIC ફોટોનો સ્ક્રીનશોટ લો કે કન્વર્ટ કરો.',
      hint: 'PII પર ખેંચીને ઢાંકો',
      sourceLabel: 'મૂળ',
      outputLabel: 'સંપાદિત JPEG',
      savedLabel: 'બચત',
      privacyNote:
        'આ કેનવાસ પરનું બધું તમારા ડિવાઇસ પર જ થાય છે. અપલોડ પહેલાં બ્લર/કાળું કરવું JPEGમાં કાયમી થઈ જાય છે.',
    },
    docTypes: {
      PG_RENT_AGREEMENT: 'PG ભાડા કરાર',
      INTERNSHIP_OFFER: 'ઇન્ટર્નશિપ ઓફર',
      INVALID_DOCUMENT: 'અસમર્થિત દસ્તાવેજ',
    },
    languages: { en: 'English', gu: 'ગુજરાતી', hi: 'हिन्दी' },
    scorecard: {
      resultTag: 'ફાઇન-પ્રિન્ટ રિપોર્ટ',
      scoreLabel: 'જોખમ સ્કોર',
      verdicts: {
        RED: { label: 'ઊંચું જોખમ', headline: 'ગંભીર ટ્રેપ મળ્યા છે. આ જ સ્વરૂપે સહી ન કરો.' },
        YELLOW: { label: 'પહેલાં વાટાઘાટ કરો', headline: 'કેટલીક એકતરફી શરતો બદલવી પડશે.' },
        GREEN: { label: 'સંતુલિત લાગે છે', headline: 'ફાઇન પ્રિન્ટમાં મોટા ટ્રેપ દેખાયા નથી.' },
      },
      mismatch: {
        body: (reportLang, uiLang) =>
          `આ રિપોર્ટ ${reportLang}માં બન્યો છે, તેથી સારાંશ અને સુધારેલી કલમો એ જ ભાષામાં રહેશે. ${uiLang}માં જોવા માટે ફરીથી સ્કેન કરો.`,
      },
      exposure: {
        title: 'જોખમમાં રહેલી રકમ',
        totalLabel: 'Workerની નિશ્ચિત ગણતરી',
        caption:
          'ટાંકેલી કલમોના આધારે Worker ટૂલ calculate_financial_exposure દ્વારા ગણતરી. આ સૂચક જોખમ છે, કાયદેસર નુકસાનનો અંદાજ નથી.',
        empty: 'ફ્લેગ કરેલી કલમોમાં કોઈ ચોક્કસ રૂપિયા રકમ મળી નથી.',
      },
      alerts: { title: 'નોટિસ સમયગાળાનું અસંતુલન', gapUnit: 'દિવસનું અંતર' },
      copyBlock: {
        title: 'તમારો જવાબી સંદેશ',
        subtitle:
          'ચકાસાયેલી કલમો અને Workerની ગણતરી કરેલી કુલ રકમમાંથી તૈયાર. પોતાની ભાષામાં થોડો ફેરફાર કરીને મોકલો.',
        button: 'જવાબ કોપી કરો',
        copiedLabel: 'કોપી થયું!',
        failedLabel: 'કોપી નિષ્ફળ',
        copiedNote: 'તૈયાર છે. WhatsApp કે ઈમેલ પર મોકલો.',
        failedNote: 'અહીં ક્લિપબોર્ડ બ્લોક છે. નીચે પ્રિવ્યૂ ખોલીને જાતે કોપી કરો.',
        preview: 'સંદેશનું પ્રિવ્યૂ',
      },
      groups: {
        RED: {
          label: 'રેડ ફ્લેગ',
          heading: 'ના પાડવા કે બદલવા જેવા ટ્રેપ',
          hint: 'સ્પષ્ટ ટ્રેપ. સહી પહેલાં આ કલમો કાઢવી કે બદલાવવી જ પડે.',
        },
        YELLOW: {
          label: 'યેલો ફ્લેગ',
          heading: 'વાટાઘાટ કરવા યોગ્ય શરતો',
          hint: 'એકતરફી કે અસ્પષ્ટ. લેખિતમાં સુધારો મંગાવો.',
        },
        GREEN: {
          label: 'ગ્રીન ફ્લેગ',
          heading: 'સંતુલિત કે સામાન્ય શરતો',
          hint: 'તમારા પક્ષે ન્યાયી શરતો. એમ જ રાખો.',
        },
      },
      clause: {
        quote: 'તમારા દસ્તાવેજમાંથી અક્ષરશઃ ટાંકો',
        why: 'શા માટે મહત્વનું',
        fair: 'માંગવા જેવી ન્યાયી કલમ',
      },
      disclaimer:
        'ફક્ત શૈક્ષણિક ચકાસણી — Redleans વકીલ નથી અને આ કાયદાકીય સલાહ નથી. નિયમો વ્યવહારુ માપદંડ છે, કોર્ટ શું નક્કી કરશે તેની આગાહી નથી. ગંભીર વિવાદ કે મોટી રકમ માટે લાયક વકીલની સલાહ લો.',
    },
    inspector: {
      title: 'Gemma ઇન્સ્પેક્ટર',
      subtitle: 'આ ઓડિટનું લાઇવ ટેલિમેટ્રી — કોઈ સિક્રેટ કે ઇમેજ ડેટા નહીં.',
      close: 'ઇન્સ્પેક્ટર બંધ કરો',
      scanningTitle: 'ઓડિટ ચાલુ છે',
      scanningText: 'Worker જવાબ આપશે એટલે ઇન્સ્પેક્ટર ભરાઈ જશે.',
      emptyTitle: 'હજુ કંઈ ઓડિટ થયું નથી',
      emptyText: 'Gemma 4 મોડેલ, લેટન્સી, ટોકન, Worker ટૂલ કૉલ અને કાચું JSON જોવા ઓડિટ ચલાવો.',
      errorBadge: 'ઓડિટ ભૂલ',
      notAvailable: 'આ રન માટે ઉપલબ્ધ નથી',
      triageModel: 'ટ્રાયેજ મોડેલ',
      auditModel: 'ઓડિટ મોડેલ',
      fallback: 'Gemma ફોલબેક',
      fallbackYes: 'ફોલબેક વપરાયું',
      fallbackNo: 'ફક્ત પ્રાઇમરી',
      compression: 'ડિવાઇસ પર કમ્પ્રેશન',
      latency: 'લેટન્સી',
      latencyTotal: 'કુલ',
      latency🔍 Triage: 'ટ્રાયેજ',
      latencyTools: 'ટૂલ્સ',
      latency📊 Audit: 'ઓડિટ',
      tokens: 'ટોકન વપરાશ',
      tokenInput: 'ઇનપુટ',
      tokenOutput: 'આઉટપુટ',
      tokenThoughts: 'વિચારણા',
      tokenTotal: 'કુલ',
      tools: 'નિશ્ચિત Worker ટૂલ્સ',
      toolRoundTrips: 'રાઉન્ડ-ટ્રિપ',
      gemmaRequested: 'Gemmaએ માંગેલા ટૂલ્સ',
      toolPhaseSkipped: 'Gemmaનો ટૂલ તબક્કો છોડાયો; Workerએ અંતિમ ગણતરીમાં ત્રણેય ટૂલ ચલાવ્યા.',
      calls: 'મોડેલ કૉલ',
      callsEmpty: 'કોઈ કૉલ નોંધાયો નથી.',
      rawTitle: 'કાચું API JSON',
      rawCopy: 'JSON કોપી કરો',
      rawCopied: 'કોપી થયું',
      rawEmpty: 'ઓડિટ પછી કાચો જવાબ અહીં દેખાશે.',
    },
  },
  hi: {
    app: {
      brandTag: 'फ़ाइन-प्रिंट ऑडिटर',
      brandHome: 'Redleans होम — नया दस्तावेज़ शुरू करें',
      languageAria: 'इंटरफ़ेस और रिपोर्ट की भाषा',
      inspectorButton: 'इंस्पेक्टर',
      hero: {
        kicker: 'भारतीय छात्रों, किरायेदारों और फ़्रेशर्स के लिए',
        titleTop: 'हस्ताक्षर से पहले',
        titleHighlight: 'बारीक शर्तें',
        titleBottom: 'पढ़ लीजिए।',
        body: 'PG/हॉस्टल किराया समझौता या इंटर्नशिप ऑफ़र लेटर डालें। Redleans आपकी निजी जानकारी डिवाइस पर ही छिपाता है, फिर Gemma 4 ट्रैप पहचानता है, रुपयों में जोखिम जोड़ता है और आपका जवाबी संदेश तैयार करता है।',
        chips: ['कोई लॉगिन नहीं', 'कोई डेटाबेस नहीं', 'PII ब्लर डिवाइस पर'],
        stampTop: 'POWERED BY',
        stampBottom: 'ZERO LOGIN',
      },
      steps: [
        {
          n: '01',
          title: 'अपनी PII छिपाएँ',
          text: 'लोकल कैनवास पर नाम, फ़ोन, आधार और पता ब्लर या काला करें। अपलोड से पहले मास्क JPEG में पक्का हो जाता है।',
        },
        {
          n: '02',
          title: 'Gemma 4 इसे पढ़ता है',
          text: 'तेज़ ट्रायाज गैर-दस्तावेज़ हटाता है, फिर सोच-समझकर ऑडिट केवल दिए गए नियम-सेट से ट्रैप फ़्लैग करता है। हर फ़्लैग के लिए पन्ने से हूबहू उद्धरण ज़रूरी — उद्धरण नहीं, फ़्लैग नहीं।',
        },
        {
          n: '03',
          title: 'अपनी ताक़त पहचानें',
          text: 'निश्चित रुपये का जोखिम, नोटिस अवधि के अंतर की चेतावनी, निष्पक्ष सुधारों वाले RED/YELLOW/GREEN कार्ड और भेजने को तैयार जवाबी संदेश पाएँ।',
        },
      ],
      upload: {
        kicker: 'यहाँ से शुरू करें',
        privateTag: 'डिवाइस पर ही निजी',
        dropTitle: 'दस्तावेज़ की फ़ोटो यहाँ डालें',
        dropHint: 'या फ़ाइल चुनें / कैमरे से खींचें',
        choose: 'इमेज चुनें',
        camera: 'फ़ोटो लें',
        formats: 'JPEG, PNG या WebP · ज़्यादा से ज़्यादा 1280px चौड़ाई · JPEG 0.82',
        dropActive: 'दस्तावेज़ लोड करने के लिए छोड़ दें',
        privacy: 'Audit दबाने तक कुछ भी डिवाइस नहीं छोड़ता। PII ब्लर पहले ही लोकल होता है।',
        localErrors: {
          badType: 'JPEG, PNG या WebP इमेज इस्तेमाल करें। iPhone में HEIC फ़ोटो का स्क्रीनशॉट लें या कैमरा “Most Compatible” पर रखें।',
          tooBig: 'यह फ़ोटो 25 MB से बड़ी है। छोटी फ़ोटो चुनें या स्क्रीनशॉट लें।',
          sampleFailed: 'सैंपल नहीं बन सका। फिर कोशिश करें या फ़ोटो अपलोड करें।',
        },
        samplesKicker: 'तीन काल्पनिक डेमो',
        samplesTitle: 'दस्तावेज़ पास नहीं? सैंपल आज़माएँ',
        samplesBody: 'हर डेमो आपके ब्राउज़र में असली JPEG की तरह बनता है और आपकी फ़ोटो जैसे ही PII एडिटर, कम्प्रेशर और ऑडिट से गुज़रता है।',
        sampleButton: 'सैंपल लोड करें',
        sampleLoading: 'बन रहा है…',
        sampleNote: 'सैंपल पर साफ़ DEMO लिखा है और उनमें केवल काल्पनिक नाम हैं।',
      },
      editor: {
        back: 'दूसरी फ़ाइल चुनें',
        kicker: 'चरण 1 · अपनी PII छिपाएँ',
        title: 'निजी जानकारी ब्लर या काली करें',
        body: 'फ़ोन नंबर, पूरा पता, आधार/PAN, रोल नंबर, हस्ताक्षर या बैंक विवरण ढकें। Redleans को केवल क्लॉज़ चाहिए।',
        tipsTitle: 'ढकने लायक',
        tips: ['फ़ोन नंबर और ईमेल', 'आधार / PAN / ID नंबर', 'पूरा घर का पता', 'हस्ताक्षर (वैकल्पिक)'],
        steps: ['PII छिपाएँ', 'ऑडिट', 'स्कोरकार्ड'],
        stepperAria: 'ऑडिट की प्रगति',
        scanTitle: 'ऑडिट के लिए तैयार?',
        scanBody: 'संपादित JPEG आपके Redleans Worker को भेजी जाती है, जहाँ Gemma 4 उसे पढ़ता है और निश्चित टूल पैसे की गणना करते हैं। कुछ भी संग्रहीत नहीं होता।',
        languageTitle: 'रिपोर्ट की भाषा',
        languageNote: 'क्लॉज़ के उद्धरण दस्तावेज़ की मूल भाषा में ही रहते हैं।',
        scanButton: 'इस दस्तावेज़ का ऑडिट करें',
        scanningButton: 'बारीक शर्तें पढ़ी जा रही हैं…',
        auditAgainButton: 'फिर ऑडिट करें',
        cancelButton: 'स्कैन रद्द करें',
        preparingNote: 'इमेज प्रीव्यू तैयार हो रहा है…',
        statusTitle: 'Gemma क्या कर रहा है',
        status: [
          'पन्ना पढ़ा और दस्तावेज़ का प्रकार पहचाना जा रहा है…',
          '11 नियमों की फ़ाइन-प्रिंट जाँच चल रही है…',
          'Worker टूल्स से पैसे और नोटिस का अंतर जोड़ा जा रहा है…',
          'हर उद्धरण जाँचा और स्कोर तय किया जा रहा है…',
        ],
        elapsed: (seconds) => `${seconds} सेकंड बीते`,
        sourceLabels: { upload: 'अपलोड से', camera: 'कैमरे से', sample: 'डेमो सैंपल' },
      },
      result: {
        kicker: 'चरण 3 · आपकी रिपोर्ट',
        title: 'आपकी फ़ाइन-प्रिंट रिपोर्ट',
        newDoc: 'नया दस्तावेज़',
        openInspector: 'Gemma इंस्पेक्टर',
        inspectorHint: 'मॉडल, लेटेंसी, टोकन, Worker टूल कॉल और कच्चा JSON देखें।',
      },
      errors: {
        badge: 'ऑडिट पूरा नहीं हुआ',
        invalidBadge: 'अमान्य दस्तावेज़',
        unverifiableBadge: 'सत्यापन संभव नहीं',
        defaultTitle: 'यह ऑडिट पूरा नहीं हो सका',
        defaultBody: 'स्कैन के बीच कुछ रुक गया। कनेक्शन जाँचें और फिर कोशिश करें।',
        retry: 'फिर कोशिश करें',
        dismiss: 'बंद करें',
        inspector: 'इंस्पेक्टर देखें',
        invalidTitle: 'यह किराया समझौता या इंटर्नशिप ऑफ़र जैसा नहीं दिखता',
        invalidBody:
          'इस पेज पर Gemma को कोई पढ़ने लायक PG/हॉस्टल किराया समझौता या इंटर्नशिप/फ़्रेशर ऑफ़र लेटर नहीं मिला। क्लॉज़ दिखते हुए सपाट, अच्छी रोशनी वाली, सीधी फ़ोटो लें — या डेमो सैंपल आज़माएँ।',
        detailLabel: 'Gemma का नोट',
        unverifiableTitle: 'हूबहू उद्धरण सत्यापित नहीं हो सके',
        unverifiableBody:
          'Gemma के क्लॉज़ Quote-or-Drop जाँच में पास नहीं हुए, इसलिए Redleans अनुमान नहीं लगाएगा। फ़ोटो और साफ़ और सीधी लें, या डेमो सैंपल आज़माएँ।',
        byCode: {
          INVALID_IMAGE: 'इमेज गायब या खराब थी। फ़ोटो फिर से चुनें।',
          UNSUPPORTED_IMAGE: 'JPEG, PNG या WebP इमेज इस्तेमाल करें। HEIC फ़ोटो का स्क्रीनशॉट लें या उसे कन्वर्ट करें।',
          IMAGE_TOO_LARGE: 'इमेज बहुत बड़ी है। छोटी फ़ोटो चुनें या स्क्रीनशॉट लें।',
          INVALID_LANGUAGE: 'अंग्रेज़ी, गुजराती या हिंदी चुनकर फिर कोशिश करें।',
          INVALID_REQUEST: 'अनुरोध पढ़ा नहीं जा सका। पेज रीलोड करके फिर कोशिश करें।',
          SERVER_NOT_CONFIGURED: 'Worker में Gemma API कुंजी नहीं है। GEMINI_API_KEY को Worker सीक्रेट के रूप में जोड़कर फिर शुरू करें।',
          GEMMA_RATE_LIMITED: 'Gemma पर अभी बहुत अनुरोध हैं। कुछ सेकंड रुककर फिर कोशिश करें।',
          GEMMA_AUTH_FAILED: 'Worker Gemma से प्रमाणित नहीं हो सका। जाँचें कि GEMINI_API_KEY मान्य है।',
          GEMMA_MODEL_UNAVAILABLE:
            'इस API कुंजी के लिए Gemma 4 मॉडल उपलब्ध नहीं है। gemma-4-26b-a4b-it और gemma-4-31b-it की पहुँच जाँचें।',
          GEMMA_REQUEST_REJECTED: 'Gemma ने अनुरोध अस्वीकार किया। जाँचें कि आपकी API कुंजी दोनों Gemma 4 मॉडल इस्तेमाल कर सकती है।',
          GEMMA_BUSY: 'Gemma अभी व्यस्त है। थोड़ी देर बाद फिर कोशिश करें।',
          GEMMA_UNREACHABLE:
            'Redleans Worker तक नहीं पहुँचा जा सका। जाँचें कि वह चल रहा है (worker/ में npm run dev) और फिर कोशिश करें।',
          AUDIT_FAILED: 'Gemma ने अधूरा ऑडिट दिया। ज़्यादा साफ़, सीधी फ़ोटो आज़माएँ।',
          INTERNAL_ERROR: 'Worker में अनपेक्षित त्रुटि हुई। फिर कोशिश करें; बार-बार हो तो Worker लॉग जाँचें।',
          NETWORK_ERROR: 'Redleans Worker तक नहीं पहुँचा जा सका। कनेक्शन और Worker चालू है या नहीं, जाँचें।',
          SCAN_LOCAL_ERROR: 'इस ब्राउज़र में इमेज तैयार नहीं हो सकी। पेज रीलोड करके फिर कोशिश करें।',
          BAD_RESPONSE: 'Worker ने अनपेक्षित जवाब भेजा। Worker लॉग जाँचकर फिर कोशिश करें।',
        },
      },
      how: {
        kicker: 'यह कैसे काम करता है',
        title: 'तीन चरण। कोई खाता नहीं, कोई डेटाबेस नहीं।',
        note: 'Gemma 4 26B A4B पन्ने का ट्रायाज करता है; Gemma 4 31B PG किराया समझौतों (5 नियम) और इंटर्नशिप ऑफ़र (6 नियम) के लिए संक्षिप्त 11-नियम पैक से सोच-समझकर ऑडिट करता है। Worker टूल्स हर रुपये की रकम और नोटिस का अंतर जोड़ते हैं — मॉडल खुद पैसे की गणना नहीं करता।',
      },
      footer: {
        made: 'हस्ताक्षर से पहले पढ़ें।',
        disclaimer:
          'केवल शैक्षिक जाँच, कानूनी सलाह नहीं। Redleans वकील नहीं है; नियम व्यावहारिक मानदंड हैं और अदालतें/राज्य नियम अलग हो सकते हैं। गंभीर विवाद या बड़ी रकम के लिए योग्य वकील से सलाह लें।',
        private: 'कोई लॉगिन नहीं · कोई डेटाबेस नहीं · केवल मेमोरी में',
        gemma: 'केवल Gemma 4 · आधिकारिक @google/genai SDK',
      },
    },
    canvas: {
      modeLabel: 'मास्क मोड',
      blur: 'ब्लर',
      blackout: 'काला करें',
      sizeLabel: 'ब्रश',
      undo: 'अनडू',
      reset: 'रीसेट',
      canvasAria: 'दस्तावेज़ का प्रीव्यू। निजी जानकारी पर खींचकर उसे ब्लर या काला करें।',
      loading: 'आपकी इमेज डिवाइस पर तैयार हो रही है…',
      loadError: 'यह इमेज नहीं खुल सकी',
      loadErrorHint: '25 MB से छोटा JPEG, PNG या WebP फ़ोटो आज़माएँ। HEIC फ़ोटो का स्क्रीनशॉट लें या उसे कन्वर्ट करें।',
      hint: 'PII पर खींचकर ढकें',
      sourceLabel: 'मूल',
      outputLabel: 'संपादित JPEG',
      savedLabel: 'बचत',
      privacyNote:
        'इस कैनवास पर सब कुछ आपके डिवाइस पर ही होता है। अपलोड से पहले ब्लर/काला करना JPEG में पक्का हो जाता है।',
    },
    docTypes: {
      PG_RENT_AGREEMENT: 'PG किराया समझौता',
      INTERNSHIP_OFFER: 'इंटर्नशिप ऑफ़र',
      INVALID_DOCUMENT: 'असमर्थित दस्तावेज़',
    },
    languages: { en: 'English', gu: 'ગુજરાતી', hi: 'हिन्दी' },
    scorecard: {
      resultTag: 'फ़ाइन-प्रिंट रिपोर्ट',
      scoreLabel: 'रिस्क स्कोर',
      verdicts: {
        RED: { label: 'ज़्यादा जोखिम', headline: 'गंभीर ट्रैप मिले हैं। ऐसे ही हस्ताक्षर न करें।' },
        YELLOW: { label: 'पहले बातचीत करें', headline: 'कुछ एकतरफ़ा शर्तें बदलवानी होंगी।' },
        GREEN: { label: 'संतुलित लगता है', headline: 'फ़ाइन प्रिंट में बड़े ट्रैप नहीं दिखे।' },
      },
      mismatch: {
        body: (reportLang, uiLang) =>
          `यह रिपोर्ट ${reportLang} में बनी है, इसलिए सारांश और सुधारित क्लॉज़ उसी भाषा में रहेंगे। ${uiLang} में पढ़ने के लिए फिर से स्कैन करें।`,
      },
      exposure: {
        title: 'जोखिम में रकम',
        totalLabel: 'Worker की निश्चित गणना',
        caption:
          'टाँके गए क्लॉज़ के आधार पर Worker टूल calculate_financial_exposure द्वारा गणना। यह संकेतात्मक जोखिम है, कानूनी नुकसान का अनुमान नहीं।',
        empty: 'फ़्लैग किए गए क्लॉज़ में कोई तय रुपये की रकम नहीं मिली।',
      },
      alerts: { title: 'नोटिस अवधि का असंतुलन', gapUnit: 'दिन का अंतर' },
      copyBlock: {
        title: 'आपका जवाबी संदेश',
        subtitle:
          'सत्यापित क्लॉज़ और Worker की गणना से बना है। अपनी भाषा में थोड़ा बदलकर भेजें।',
        button: 'जवाब कॉपी करें',
        copiedLabel: 'कॉपी हो गया!',
        failedLabel: 'कॉपी नहीं हुआ',
        copiedNote: 'तैयार है। WhatsApp या ईमेल पर भेजें।',
        failedNote: 'यहाँ क्लिपबोर्ड ब्लॉक है। नीचे प्रीव्यू खोलकर खुद कॉपी करें।',
        preview: 'संदेश का प्रीव्यू',
      },
      groups: {
        RED: {
          label: 'रेड फ़्लैग',
          heading: 'मना करने या बदलवाने वाले ट्रैप',
          hint: 'साफ़ ट्रैप। हस्ताक्षर से पहले इन्हें हटवाएँ या बदलवाएँ।',
        },
        YELLOW: {
          label: 'येलो फ़्लैग',
          heading: 'बातचीत करने लायक शर्तें',
          hint: 'एकतरफ़ा या अस्पष्ट। लिखित में सुधार माँगें।',
        },
        GREEN: {
          label: 'ग्रीन फ़्लैग',
          heading: 'संतुलित या सामान्य शर्तें',
          hint: 'आपके पक्ष में निष्पक्ष शर्तें। इन्हें वैसे ही रखें।',
        },
      },
      clause: {
        quote: 'आपके दस्तावेज़ से हूबहू उद्धरण',
        why: 'यह क्यों मायने रखता है',
        fair: 'माँगने लायक निष्पक्ष विकल्प',
      },
      disclaimer:
        'केवल शैक्षिक जाँच — Redleans वकील नहीं है और यह कानूनी सलाह नहीं है। नियम व्यावहारिक मानदंड हैं, अदालत क्या तय करेगी इसका अनुमान नहीं। गंभीर विवाद या बड़ी रकम के लिए योग्य वकील से सलाह लें।',
    },
    inspector: {
      title: 'Gemma इंस्पेक्टर',
      subtitle: 'इस ऑडिट की लाइव टेलीमेट्री — कोई सीक्रेट या इमेज डेटा नहीं।',
      close: 'इंस्पेक्टर बंद करें',
      scanningTitle: 'ऑडिट चल रहा है',
      scanningText: 'Worker का जवाब आते ही इंस्पेक्टर भर जाएगा।',
      emptyTitle: 'अभी कोई ऑडिट नहीं हुआ',
      emptyText: 'Gemma 4 मॉडल, लेटेंसी, टोकन, Worker टूल कॉल और कच्चा JSON देखने के लिए ऑडिट चलाएँ।',
      errorBadge: 'ऑडिट त्रुटि',
      notAvailable: 'इस रन के लिए उपलब्ध नहीं',
      triageModel: 'ट्रायाज मॉडल',
      auditModel: 'ऑडिट मॉडल',
      fallback: 'Gemma फ़ॉलबैक',
      fallbackYes: 'फ़ॉलबैक इस्तेमाल हुआ',
      fallbackNo: 'केवल प्राइमरी',
      compression: 'डिवाइस पर कम्प्रेशन',
      latency: 'लेटेंसी',
      latencyTotal: 'कुल',
      latency🔍 Triage: 'ट्रायाज',
      latencyTools: 'टूल्स',
      latency📊 Audit: 'ऑडिट',
      tokens: 'टोकन खपत',
      tokenInput: 'इनपुट',
      tokenOutput: 'आउटपुट',
      tokenThoughts: 'सोच',
      tokenTotal: 'कुल',
      tools: 'निश्चित Worker टूल्स',
      toolRoundTrips: 'राउंड-ट्रिप',
      gemmaRequested: 'Gemma ने जो टूल माँगे',
      toolPhaseSkipped: 'Gemma का टूल चरण छूट गया; Worker ने फ़ाइनल गणना में तीनों टूल चलाए।',
      calls: 'मॉडल कॉल',
      callsEmpty: 'कोई कॉल दर्ज नहीं।',
      rawTitle: 'कच्चा API JSON',
      rawCopy: 'JSON कॉपी करें',
      rawCopied: 'कॉपी हुआ',
      rawEmpty: 'ऑडिट के बाद कच्चा जवाब यहाँ दिखेगा।',
    },
  },
};

function LanguageSwitch({ language, onChange, ariaLabel, compact = false }) {
  return (
    <div
      role="group"
      aria-label={ariaLabel}
      className={`inline-flex shrink-0 overflow-hidden rounded-xl border-2 border-ink border-solid bg-cream ${compact ? '' : 'w-full'}`}
    >
      {LANGUAGES.map((item, index) => {
        const active = item.id === language;
        return (
          <button
            key={item.id}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(item.id)}
            className={`min-h-11 font-mono font-bold transition-colors ${
              compact ? 'min-w-11 px-2 text-[11px] sm:text-xs' : 'min-w-11 flex-1 px-2 text-[11.5px] sm:text-xs'
            } ${index > 0 ? 'border-l-2 border-ink' : ''} ${
              active ? 'bg-ink text-cream' : 'bg-cream text-ink hover:bg-highlighter'
            }`}
          >
            {compact ? item.short : item.label}
          </button>
        );
      })}
    </div>
  );
}

function Hero({ copy }) {
  const hero = copy.app.hero;
  return (
    <section className="relative pt-7 sm:pt-11 lg:pt-14">
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-center">
        <div className="min-w-0">
          <p className="inline-flex max-w-full items-center gap-2 rounded-full border-2 border-ink border-solid bg-cobalt px-3 py-1.5 font-mono text-[9.5px] font-bold uppercase tracking-[0.11em] text-cream shadow-hard-sm sm:text-[10px]">
            <Sparkles size={13} className="shrink-0" aria-hidden="true" />
            <span className="min-w-0">{hero.kicker}</span>
          </p>
          <h1 className="mt-5 break-words font-display text-[40px] font-bold leading-[0.98] tracking-[-0.045em] min-[390px]:text-[46px] sm:text-6xl lg:text-7xl">
            <span className="block">{hero.titleTop}</span>
            <span className="mt-2 inline-block max-w-full -rotate-1 rounded-xl border-2 border-ink border-solid bg-highlighter px-2.5 pb-1 shadow-hard sm:mt-3 sm:px-4">
              {hero.titleHighlight}
            </span>
            <span className="mt-2 block">{hero.titleBottom}</span>
          </h1>
          <p className="mt-5 max-w-[62ch] text-[15.5px] leading-relaxed text-ink/80 sm:mt-6 sm:text-lg">{hero.body}</p>
          <ul className="mt-4 flex flex-wrap gap-2">
            {hero.chips.map((chip) => (
              <li
                key={chip}
                className="inline-flex items-center gap-1.5 rounded-full border-2 border-ink border-solid bg-cream px-2.5 py-1.5 font-mono text-[10px] font-bold uppercase tracking-wide shadow-hard-sm"
              >
                <Check size={12} strokeWidth={3.5} aria-hidden="true" />
                {chip}
              </li>
            ))}
          </ul>
        </div>

        <div className="hidden shrink-0 lg:block" aria-hidden="true">
          <div className="relative mx-auto h-[214px] w-[214px] rotate-6 rounded-[28px] border-[3px] border-ink bg-cream p-4 shadow-hard-lg">
            <div className="flex h-full flex-col items-center justify-center gap-1.5 rounded-[18px] border-2 border-dashed border-ink/55 text-center">
              <span className="font-mono text-[9.5px] font-bold uppercase tracking-[0.2em] text-ink/60">
                {hero.stampTop}
              </span>
              <span className="font-display text-[38px] font-bold leading-none tracking-[-0.04em]">GEMMA 4</span>
              <span className="rounded-md border-2 border-ink border-solid bg-crimson px-2 py-0.5 font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-ink">
                {hero.stampBottom}
              </span>
              <span className="mt-1 font-mono text-[9px] font-bold uppercase tracking-[0.14em] text-ink/55">
                26B A4B · 31B
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function UploadStage({ copy, language, fileError, onFile, onSample, sampleLoading }) {
  const upload = copy.app.upload;
  const [dragActive, setDragActive] = useState(false);
  const galleryInputRef = useRef(null);
  const cameraInputRef = useRef(null);

  const handleInput = (event, nextSource) => {
    const picked = event.target.files?.[0];
    event.target.value = '';
    if (picked) onFile(picked, nextSource);
  };

  const handleDragEnter = (event) => {
    event.preventDefault();
    setDragActive(true);
  };

  const handleDragOver = (event) => {
    event.preventDefault();
    if (event.dataTransfer) event.dataTransfer.dropEffect = 'copy';
    setDragActive(true);
  };

  const handleDragLeave = (event) => {
    if (event.currentTarget.contains(event.relatedTarget)) return;
    setDragActive(false);
  };

  const handleDrop = (event) => {
    event.preventDefault();
    setDragActive(false);
    const dropped = event.dataTransfer?.files?.[0];
    if (dropped) onFile(dropped, 'upload');
  };

  return (
    <section aria-label={upload.kicker}>
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1.08fr)_minmax(0,0.92fr)]">
        <div className="brutal-card min-w-0 p-4 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="font-mono text-[10.5px] font-bold uppercase tracking-[0.16em] text-ink/55">{upload.kicker}</p>
            <span className="inline-flex items-center gap-1.5 rounded-full border-2 border-ink border-solid bg-mint px-2.5 py-1 font-mono text-[9.5px] font-bold uppercase tracking-wide">
              <ShieldCheck size={13} aria-hidden="true" />
              {upload.privateTag}
            </span>
          </div>

          <div
            onDragEnter={handleDragEnter}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
            className={`mt-4 flex flex-col items-center justify-center rounded-2xl border-2 border-dashed px-4 py-7 text-center transition-colors sm:px-6 sm:py-10 ${
              dragActive ? 'border-ink bg-highlighter/60' : 'border-ink/45 bg-paper'
            }`}
          >
            <span
              className={`grid h-16 w-16 place-items-center rounded-2xl border-2 border-ink border-solid shadow-hard-sm transition-transform ${
                dragActive ? 'rotate-6 bg-crimson' : 'bg-highlighter'
              }`}
              aria-hidden="true"
            >
              <Upload size={28} />
            </span>
            <h2 className="mt-4 max-w-[20ch] font-display text-2xl font-bold leading-tight tracking-tight sm:text-[28px]">
              {dragActive ? upload.dropActive : upload.dropTitle}
            </h2>
            <p className="mt-1.5 text-sm text-ink/65">{upload.dropHint}</p>

            <div className="mt-5 flex w-full flex-col gap-2.5 min-[420px]:flex-row min-[420px]:justify-center">
              <button
                type="button"
                onClick={() => galleryInputRef.current?.click()}
                className="brutal-button justify-center bg-highlighter px-5 py-3 text-[15px]"
              >
                <ImageUp size={18} aria-hidden="true" />
                {upload.choose}
              </button>
              <button
                type="button"
                onClick={() => cameraInputRef.current?.click()}
                className="brutal-button justify-center bg-cream px-5 py-3 text-[15px]"
              >
                <Camera size={18} aria-hidden="true" />
                {upload.camera}
              </button>
            </div>

            <p className="mt-4 font-mono text-[10.5px] font-medium leading-relaxed text-ink/55">{upload.formats}</p>

            <input
              ref={galleryInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="sr-only"
              tabIndex={-1}
              aria-hidden="true"
              onChange={(event) => handleInput(event, 'upload')}
            />
            <input
              ref={cameraInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              capture="environment"
              className="sr-only"
              tabIndex={-1}
              aria-hidden="true"
              onChange={(event) => handleInput(event, 'camera')}
            />
          </div>

          {fileError && (
            <div
              role="alert"
              className="mt-3.5 flex items-start gap-2.5 rounded-xl border-2 border-ink border-solid bg-crimson px-3 py-2.5 text-[13px] font-medium leading-relaxed shadow-hard-sm"
            >
              <CircleAlert size={17} className="mt-0.5 shrink-0" aria-hidden="true" />
              <span className="min-w-0">{upload.localErrors[fileError]}</span>
            </div>
          )}

          <p className="mt-3.5 flex items-start gap-2 text-xs leading-relaxed text-ink/65">
            <LockKeyhole size={14} className="mt-0.5 shrink-0" aria-hidden="true" />
            <span>{upload.privacy}</span>
          </p>
        </div>

        <div className="brutal-card flex min-w-0 flex-col p-4 sm:p-6">
          <p className="font-mono text-[10.5px] font-bold uppercase tracking-[0.16em] text-cobalt">{upload.samplesKicker}</p>
          <h2 className="mt-1 font-display text-2xl font-bold leading-tight tracking-tight">{upload.samplesTitle}</h2>
          <p className="mt-1.5 text-sm leading-relaxed text-ink/70">{upload.samplesBody}</p>

          <ul className="mt-4 space-y-3">
            {SAMPLE_DOCS.map((sample) => {
              const loading = sampleLoading === sample.id;
              const busy = Boolean(sampleLoading);
              return (
                <li key={sample.id}>
                  <button
                    type="button"
                    onClick={() => onSample(sample.id)}
                    disabled={busy}
                    className="group flex w-full items-start gap-3 rounded-2xl border-2 border-ink border-solid bg-paper p-3 text-left shadow-hard-sm transition-transform hover:-translate-y-0.5 active:translate-x-[2px] active:translate-y-[2px] active:shadow-none disabled:cursor-wait disabled:opacity-70 disabled:active:translate-x-0 disabled:active:translate-y-0 disabled:active:shadow-hard-sm"
                  >
                    <span
                      aria-hidden="true"
                      className="mt-0.5 grid h-11 w-11 shrink-0 place-items-center rounded-xl border-2 border-ink border-solid text-cream"
                      style={{ backgroundColor: sample.swatch }}
                    >
                      {loading ? <LoaderCircle size={20} className="animate-spin" /> : <FileText size={20} />}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="inline-block rounded-md border border-ink/40 bg-cream px-1.5 py-0.5 font-mono text-[9.5px] font-bold uppercase tracking-wide">
                        {sample.tag[language]}
                      </span>
                      <span className="mt-1.5 block font-display text-[15px] font-bold leading-snug">
                        {sample.title[language]}
                      </span>
                      <span className="mt-0.5 block text-xs leading-relaxed text-ink/65">{sample.blurb[language]}</span>
                      <span className="mt-2 inline-flex items-center gap-1 font-mono text-[10.5px] font-bold uppercase tracking-wide underline decoration-2 underline-offset-2">
                        {loading ? upload.sampleLoading : upload.sampleButton}
                        {!loading && (
                          <ArrowRight size={13} className="transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
                        )}
                      </span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>

          <p className="mt-3 text-[11px] leading-relaxed text-ink/55">{upload.sampleNote}</p>
        </div>
      </div>
    </section>
  );
}

function HowItWorks({ copy }) {
  const how = copy.app.how;
  return (
    <section className="mt-10 sm:mt-14" aria-labelledby="how-title">
      <p className="font-mono text-[10.5px] font-bold uppercase tracking-[0.16em] text-cobalt">{how.kicker}</p>
      <h2 id="how-title" className="mt-1 max-w-[22ch] font-display text-3xl font-bold leading-tight tracking-tight sm:text-4xl">
        {how.title}
      </h2>
      <ol className="mt-5 grid gap-4 md:grid-cols-3 lg:gap-5">
        {copy.app.steps.map((step, index) => (
          <li
            key={step.n}
            className={`brutal-card flex min-w-0 flex-col p-5 ${
              index === 0 ? 'lg:-rotate-1' : index === 2 ? 'lg:rotate-1' : ''
            }`}
          >
            <span className="inline-flex w-fit items-center rounded-lg border-2 border-ink border-solid bg-highlighter px-2 py-1 font-mono text-[11px] font-bold shadow-hard-sm">
              / {step.n} /
            </span>
            <h3 className="mt-4 font-display text-xl font-bold leading-tight tracking-tight">{step.title}</h3>
            <p className="mt-2 text-sm leading-relaxed text-ink/70">{step.text}</p>
          </li>
        ))}
      </ol>
      <p className="mt-4 rounded-2xl border-2 border-dashed border-ink/35 bg-cream/60 px-4 py-3 text-xs leading-relaxed text-ink/70">
        {how.note}
      </p>
    </section>
  );
}

function Footer({ copy }) {
  const footer = copy.app.footer;
  return (
    <footer className="border-t-2 border-ink bg-cream">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-3 px-4 py-5 sm:px-6 md:flex-row md:items-start md:justify-between md:gap-6">
        <div className="max-w-[68ch] space-y-1.5 text-xs leading-relaxed text-ink/70">
          <p className="font-display text-sm font-bold text-ink">Redleans · {footer.made}</p>
          <p>{footer.disclaimer}</p>
        </div>
        <ul className="shrink-0 space-y-1 font-mono text-[10px] font-bold uppercase leading-relaxed tracking-wide text-ink/65 md:text-right">
          <li>{footer.private}</li>
          <li>{footer.gemma}</li>
        </ul>
      </div>
    </footer>
  );
}

function readStoredLanguage() {
  try {
    const value = window.localStorage.getItem('redleans-language');
    if (['en', 'gu', 'hi'].includes(value)) return value;
  } catch {
    // Storage can be blocked in private mode; fall back to English.
  }
  return 'en';
}

export default function App() {
  const [language, setLanguage] = useState(readStoredLanguage);
  const copy = COPY[language] || COPY.en;

  const [file, setFile] = useState(null);
  const [source, setSource] = useState('upload');
  const [editorPhase, setEditorPhase] = useState('idle');
  const [fileError, setFileError] = useState('');
  const [sampleLoading, setSampleLoading] = useState('');
  const [scanStatus, setScanStatus] = useState('idle');
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);
  const [inspectorOpen, setInspectorOpen] = useState(false);
  const [inspectorPayload, setInspectorPayload] = useState(null);
  const [statusIndex, setStatusIndex] = useState(0);
  const [elapsedSec, setElapsedSec] = useState(0);

  const [retryCount, setRetryCount] = useState(0);
  const [maxRetries, setMaxRetries] = useState(5);
  const editorRef = useRef(null);
  const [showAuditConfirmation, setShowAuditConfirmation] = useState(false);
  const [currentKeyIndex, setCurrentKeyIndex] = useState(0);
  const [totalKeys, setTotalKeys] = useState(3);
  const [keyFailureCount, setKeyFailureCount] = useState(0);
  const [keySwitchCount, setKeySwitchCount] = useState(0);
  const resultRef = useRef(null);
  const workspaceRef = useRef(null);
  const scanIdRef = useRef(0);
  const abortRef = useRef(null);

  const scanning = scanStatus === 'scanning';
  const editor = copy.app.editor;

  useEffect(() => {
    document.documentElement.lang = language;
    try {
      window.localStorage.setItem('redleans-language', language);
    } catch {
      // Ignore storage failures; language still applies for this session.
    }
  }, [language]);

  // Cycle the progress copy and count elapsed seconds while an audit runs.
  useEffect(() => {
    if (!scanning) return undefined;
    const statusCount = editor.status.length;
    const statusTimer = window.setInterval(() => setStatusIndex((index) => (index + 1) % statusCount), 2600);
    const clockTimer = window.setInterval(() => setElapsedSec((seconds) => seconds + 1), 1000);
    return () => {
      window.clearInterval(statusTimer);
      window.clearInterval(clockTimer);
    };
  }, [scanning, editor.status.length]);

  // Bring the finished report into view, matching the hero's reduced-motion respect.
  useEffect(() => {
    if (!result) return undefined;
    const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const timer = window.setTimeout(() => {
      resultRef.current?.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
    }, 80);
    return () => window.clearTimeout(timer);
  }, [result]);

  // Abort any in-flight audit when the app unmounts.
  useEffect(
    () => () => {
      scanIdRef.current += 1;
      abortRef.current?.abort();
    },
    [],
  );

  const handleReadyChange = useCallback((nextPhase) => setEditorPhase(nextPhase), []);
  const handleLanguageChange = useCallback((nextLanguage) => setLanguage(nextLanguage), []);
  const openInspector = useCallback(() => setInspectorOpen(true), []);
  const closeInspector = useCallback(() => setInspectorOpen(false), []);

  const handleFile = useCallback((nextFile, nextSource) => {
    if (!nextFile) return;
    if (!ALLOWED_TYPES.includes(nextFile.type)) {
      setFileError('badType');
      return;
    }
    if (nextFile.size > MAX_FILE_BYTES) {
      setFileError('tooBig');
      return;
    }
    scanIdRef.current += 1;
    abortRef.current?.abort();
    abortRef.current = null;
    setFileError('');
    setError(null);
    setResult(null);
    setScanStatus('idle');
    setInspectorPayload(null);
    setEditorPhase('loading');
    setFile(nextFile);
    setSource(nextSource);
  }, []);

  const handleSample = useCallback(
    async (sampleId) => {
      if (sampleLoading) return;
      setSampleLoading(sampleId);
      setFileError('');
      try {
        const generated = await generateSampleDoc(sampleId);
        handleFile(generated, 'sample');
      } catch {
        setFileError('sampleFailed');
      } finally {
        setSampleLoading('');
      }
    },
    [sampleLoading, handleFile],
  );

  const handleScan = useCallback(async () => {
    if (!file || editorPhase !== 'ready' || scanStatus === 'scanning') return;
    // Show confirmation if re-auditing after a completed scan
    if (result && !showAuditConfirmation) {
      setShowAuditConfirmation(true);
      return;
    }

    scanIdRef.current += 1;
    const scanId = scanIdRef.current;
    abortRef.current?.abort();
    const controller = new AbortController();
    try {
      if (!editorRef.current) throw new Error('The editor is not ready.');
      const prepared = await editorRef.current.exportPrepared();
      const base64 = await blobToBase64(prepared.blob);
      if (scanId !== scanIdRef.current) return;

      // Main audit call
      let response;
      try {
        response = await fetch(`${API_BASE}/api/audit`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify({
            imageBase64: base64,
            mimeType: 'image/jpeg',
            language,
            source,
            compression: {
              originalBytes: prepared.originalBytes,
              compressedBytes: prepared.compressedBytes,
              savedPercent: prepared.savedPercent,
              width: prepared.width,
              height: prepared.height,
            },
          }),
          signal: controller.signal,
        });
      } catch (fetchError) {
        if (fetchError?.name === 'AbortError') throw fetchError;
        if (scanId !== scanIdRef.current) return;
        // Network error - show error, allow retry within window
        window.clearInterval(timerInterval);
        setTimerRunning(false);
        setAuditTimer(180 - totalElapsed);
        setScanStatus('error');
        setError({ code: 'NETWORK_ERROR', detail: 'Service temporarily unavailable. Please try again.' });
        return;
      }

      if (scanId !== scanIdRef.current) return;
      let payload = null;
      try {
        payload = await response.json();
      } catch {
        payload = null;
      }
      if (scanId !== scanIdRef.current) return;

      // If successful, stop timer and show result
      if (response.ok && !payload?.error) {
        window.clearInterval(timerInterval);
        setTimerRunning(false);
        setAuditTimer(0);
        setScanStatus('done');
        setResult(payload);
        setInspectorPayload(payload);
        // Update key state from telemetry
        if (payload.telemetry) {
          setCurrentKeyIndex(payload.telemetry.currentKeyIndex || 0);
          setTotalKeys(payload.telemetry.totalKeys || 3);
          setKeyFailureCount(payload.telemetry.keyFailureCount || 0);
          setKeySwitchCount(payload.telemetry.keySwitchCount || 0);
        }
        return;
      }

      // If error response, handle retry logic
      if (!response.ok || payload?.error) {
        // Cache the error for potential retry
        setCachedAudit({ error: payload?.error, status: response.status });

        // Increment retry count
        setRetryCount((prev) => prev + 1);
        const currentRetry = retryCount;

        // If we haven't exceeded max retries and time remains, wait and retry
        if (currentRetry < 5 && totalElapsed < TOTAL_WINDOW) {
          // Wait RETRY_DELAY seconds before retry
          await new Promise((r) => {
            retryTimeout = window.setTimeout(r, RETRY_DELAY * 1000);
          });
          // Clear the retry timeout
          window.clearTimeout(retryTimeout);
          retryTimeout = null;
          // Don't return - fall through to retry the audit
          // But we need to reset some state and try again
          // For simplicity, just set error state and let user retry
          // Actually, let's truly retry by continuing the function
          // Reset error state
          setError(null);
          // Reset timer display
          setAuditTimer(180 - totalElapsed);
          // Continue to retry - but we need to re-call the fetch
          // Since we're in a useCallback, let's just set state and the
          // component will need to re-initiate the scan
          // For now, set status and allow another attempt
          setScanStatus('error');
          setError({ code: payload?.error?.code || 'BAD_RESPONSE', detail: payload?.error?.message || 'Worker returned an unexpected response.' });
          // Don't stop the timer - keep counting
          return;
        }

        // Max retries exceeded or time expired
        window.clearInterval(timerInterval);
        setTimerRunning(false);
        setAuditTimer(0);
        setScanStatus('error');
        setError({ code: 'AUDIT_FAILED', detail: 'Max retries exceeded or window expired. Try again.' });
        return;
      }

      // If we get here, something unexpected happened
      window.clearInterval(timerInterval);
      setTimerRunning(false);
      setAuditTimer(0);
      setScanStatus('error');
      setError({ code: 'BAD_RESPONSE', detail: 'The service returned an unexpected response. Please try again.' });
      return;
    } catch (scanError) {
      if (scanId !== scanIdRef.current) return;
      if (scanError?.name === 'AbortError') {
        window.clearInterval(timerInterval);
        setTimerRunning(false);
        setAuditTimer(180 - totalElapsed);
        setScanStatus('idle');
        return;
      }
      // Network or other error
      window.clearInterval(timerInterval);
      setTimerRunning(false);
      setAuditTimer(180 - totalElapsed);
      setScanStatus('error');
      setError({ code: 'SCAN_LOCAL_ERROR', detail: scanError?.message || 'Unable to process the uploaded image. Please try a different file.' });
      return;
    } finally {
      if (abortRef.current === controller) abortRef.current = null;
    }
  }, [file, editorPhase, scanStatus, language, source]);
  const handleCancelScan = useCallback(() => {
    abortRef.current?.abort();
    abortRef.current = null;
  }, []);

  const handleDismissError = useCallback(() => {
    setError(null);
    setScanStatus('idle');
  }, []);

  const handleNewDocument = useCallback(() => {
    scanIdRef.current += 1;
    abortRef.current?.abort();
    abortRef.current = null;
    setFile(null);
    setSource('upload');
    setFileError('');
    setEditorPhase('idle');
    setScanStatus('idle');
    setResult(null);
    setError(null);
    setInspectorPayload(null);
    setInspectorOpen(false);
    window.requestAnimationFrame(() => {
      workspaceRef.current?.scrollIntoView({ block: 'start' });
    });
  }, []);

  const errorCopy = useMemo(() => {
    if (!error) return null;
    const errors = copy.app.errors;
    if (error.code === 'INVALID_DOCUMENT') {
      return {
        badge: errors.invalidBadge,
        title: errors.invalidTitle,
        body: errors.invalidBody,
        detail: error.detail || '',
        detailLabel: errors.detailLabel,
        chooseAnother: true,
      };
    }
    if (error.code === 'UNVERIFIABLE_DOCUMENT') {
      return {
        badge: errors.unverifiableBadge,
        title: errors.unverifiableTitle,
        body: errors.unverifiableBody,
        detail: '',
        detailLabel: '',
        chooseAnother: true,
      };
    }
    return {
      badge: errors.badge,
      title: errors.defaultTitle,
      body: errors.byCode[error.code] || errors.defaultBody,
      detail: '',
      detailLabel: '',
      chooseAnother: CHOOSE_ANOTHER_CODES.has(error.code),
    };
  }, [error, copy]);

  const activeStep = result ? 2 : scanning ? 1 : 0;

  return (
    <div className="flex min-h-dvh flex-col overflow-x-clip">
      <header className="sticky top-0 z-30 border-b-2 border-ink bg-paper/95 backdrop-blur-sm">
        <div className="mx-auto flex w-full max-w-6xl items-center justify-between gap-2 px-3 py-2.5 sm:px-6">
          <button
            type="button"
            onClick={handleNewDocument}
            aria-label={copy.app.brandHome}
            className="group flex min-h-11 min-w-0 items-center gap-2.5 rounded-xl pr-1 text-left"
          >
            <span
              aria-hidden="true"
              className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border-2 border-ink border-solid bg-crimson font-display text-lg font-bold shadow-hard-sm transition-transform group-hover:-rotate-6"
            >
              R
            </span>
            <span className="min-w-0">
              <span className="block font-display text-xl font-bold leading-none tracking-tight">Redleans</span>
              <span className="mt-0.5 hidden font-mono text-[9px] font-bold uppercase tracking-[0.14em] text-ink/55 sm:block">
                {copy.app.brandTag}
              </span>
            </span>
          </button>

          <div className="flex shrink-0 items-center gap-2">
            <LanguageSwitch
              language={language}
              onChange={handleLanguageChange}
              ariaLabel={copy.app.languageAria}
              compact
            />
            <button
              type="button"
              onClick={openInspector}
              aria-label={copy.inspector.title}
              className="brutal-button bg-cream px-3 sm:px-3.5"
            >
              <Activity size={17} aria-hidden="true" />
              <span className="hidden md:inline">{copy.app.inspectorButton}</span>
              <span className="hidden rounded-md border border-ink bg-highlighter px-1.5 py-0.5 font-mono text-[9.5px] md:inline">
                JSON
              </span>
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 pb-16 sm:px-6">
        {!file && <Hero copy={copy} />}

        <div ref={workspaceRef} className="mt-8 scroll-mt-24 sm:mt-10">
          {!file ? (
            <UploadStage
              copy={copy}
              language={language}
              fileError={fileError}
              onFile={handleFile}
              onSample={handleSample}
              sampleLoading={sampleLoading}
            />
          ) : (
            <>
              <section className="brutal-card overflow-hidden" aria-label={editor.kicker}>
                <div className="flex flex-wrap items-center justify-between gap-3 border-b-2 border-ink bg-cream px-4 py-3 sm:px-6">
                  <button
                    type="button"
                    onClick={handleNewDocument}
                    className="brutal-button bg-paper px-3 text-xs"
                  >
                    <ArrowLeft size={16} aria-hidden="true" />
                    {editor.back}
                  </button>

                  <ol className="flex w-full min-w-0 items-center gap-1.5 sm:w-auto" aria-label={editor.stepperAria}>
                    {editor.steps.map((label, index) => {
                      const state = index < activeStep ? 'done' : index === activeStep ? 'current' : 'todo';
                      return (
                        <li key={label} className="flex min-w-0 flex-1 items-center gap-1.5 sm:flex-none">
                          <span
                            className={`inline-flex h-7 min-w-7 shrink-0 items-center justify-center rounded-full border-2 border-ink border-solid px-1.5 font-mono text-[10px] font-bold ${
                              state === 'current' ? 'bg-highlighter' : state === 'done' ? 'bg-mint' : 'bg-paper text-ink/50'
                            }`}
                          >
                            {state === 'done' ? <Check size={12} strokeWidth={3.5} aria-hidden="true" /> : index + 1}
                          </span>
                          <span
                            className={`truncate font-mono text-[10px] font-bold uppercase tracking-wide ${
                              state === 'todo' ? 'text-ink/45' : 'text-ink'
                            }`}
                          >
                            {label}
                          </span>
                          {index < editor.steps.length - 1 && (
                            <span aria-hidden="true" className="mx-0.5 h-[2px] w-3 shrink-0 bg-ink/25 sm:w-5" />
                          )}
                        </li>
                      );
                    })}
                  </ol>
                </div>

                <div className="grid gap-5 p-4 sm:p-6 lg:grid-cols-[minmax(0,1.15fr)_minmax(300px,0.85fr)] lg:gap-6">
                  <div className="min-w-0">
                    <p className="font-mono text-[10.5px] font-bold uppercase tracking-[0.16em] text-cobalt">{editor.kicker}</p>
                    <h1 className="mt-1.5 font-display text-[27px] font-bold leading-[1.08] tracking-tight sm:text-4xl">
                      {editor.title}
                    </h1>
                    <p className="mt-2 max-w-[62ch] text-sm leading-relaxed text-ink/70 sm:text-[15px]">{editor.body}</p>
                    <div className="mt-4">
                      <PiiBlurCanvas
                        ref={editorRef}
                        file={file}
                        copy={copy.canvas}
                        disabled={scanning}
                        onReadyChange={handleReadyChange}
                      />
                    </div>
                  </div>

                  <aside className="min-w-0 space-y-4">
                    <div className="rounded-2xl border-2 border-ink border-solid bg-paper p-4 shadow-hard-sm">
                      <div className="flex items-start gap-2.5">
                        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg border-2 border-ink border-solid bg-cream">
                          <FileText size={17} aria-hidden="true" />
                        </span>
                        <div className="min-w-0">
                          <p className="break-all font-mono text-[11px] font-bold leading-snug">{file.name}</p>
                          <p className="mt-0.5 font-mono text-[10px] font-bold uppercase tracking-wide text-ink/50">
                            {editor.sourceLabels[source]}
                          </p>
                        </div>
                      </div>
                      <p className="mt-3 font-mono text-[10px] font-bold uppercase tracking-[0.12em] text-ink/55">
                        {editor.tipsTitle}
                      </p>
                      <ul className="mt-1.5 grid gap-1.5">
                        {editor.tips.map((tip) => (
                          <li key={tip} className="flex items-start gap-2 text-[13px] leading-snug">
                            <span
                              aria-hidden="true"
                              className="mt-[7px] h-1.5 w-1.5 shrink-0 rounded-full border border-ink bg-crimson"
                            />
                            {tip}
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="rounded-2xl border-2 border-ink border-solid bg-cobalt p-4 text-cream shadow-hard">
                      <div className="flex items-start gap-2.5">
                        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl border-2 border-ink border-solid bg-highlighter text-ink">
                          <ScanText size={18} aria-hidden="true" />
                        </span>
                        <div className="min-w-0">
                          <h2 className="font-display text-xl font-bold leading-tight">{editor.scanTitle}</h2>
                          <p className="mt-1 text-[13px] leading-relaxed text-cream/85">{editor.scanBody}</p>
                        </div>
                      </div>

                      <p className="mt-4 font-mono text-[10px] font-bold uppercase tracking-[0.12em] text-cream/70">
                        {editor.languageTitle}
                      </p>
                      <div className="mt-1.5">
                        <LanguageSwitch
                          language={language}
                          onChange={handleLanguageChange}
                          ariaLabel={copy.app.languageAria}
                        />
                      </div>
                      <p className="mt-1.5 text-[11px] leading-relaxed text-cream/70">{editor.languageNote}</p>

                      <button
                        type="button"
                        onClick={handleScan}
                        disabled={scanning || editorPhase !== 'ready'}
                        className={`brutal-button mt-4 min-h-12 w-full justify-center px-4 text-[15px] ${
                          result ? 'bg-cream text-ink' : 'bg-highlighter text-ink'
                        }`}
                      >
                        {scanning ? (
                          <LoaderCircle size={19} className="animate-spin" aria-hidden="true" />
                        ) : result ? (
                          <RefreshCw size={18} aria-hidden="true" />
                        ) : (
                          <ScanText size={19} aria-hidden="true" />
                        )}
                        {scanning ? editor.scanningButton : result ? editor.auditAgainButton : editor.scanButton}
                      </button>

                      {editorPhase !== 'ready' && !scanning && (
                        <p className="mt-2 flex items-center gap-2 text-xs text-cream/80">
                          <LoaderCircle
                            size={14}
                            className={editorPhase === 'loading' ? 'animate-spin' : ''}
                            aria-hidden="true"
                          />
                          {editorPhase === 'error' ? copy.canvas.loadError : editor.preparingNote}
                        </p>
                      )}

                      {scanning && (
                        <div
                          role="status"
                          aria-live="polite"
                          className="mt-3 rounded-xl border-2 border-ink border-solid bg-ink/90 p-3 text-cream shadow-md"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <p className="font-mono text-[10px] font-bold uppercase tracking-[0.12em] text-highlighter">
                              {editor.statusTitle}
                            </p>

                    {/* Key Info Display */}
                    <div className="mt-1.5 flex items-center gap-2 text-xs text-cream/80">
                      <span className="font-mono font-bold text-ink/60">🔑 Using Key {currentKeyIndex + 1} of {totalKeys}</span>
                      {keyFailureCount > 0 && (
                        <span className="text-crimson">🚫 Key failures: {keyFailureCount}</span>
                      )}
                      {keySwitchCount > 0 && (
                        <span className="text-highlighter">🔄 Key rotation: {keySwitchCount} time(s)</span>
                      )}
                    </div>
                          </div>
                          <p className="mt-1.5 flex items-start gap-2 text-[13px] font-medium leading-snug">
                            <LoaderCircle
                              size={15}
                              className="mt-0.5 shrink-0 animate-spin text-highlighter"
                              aria-hidden="true"
                            />
                            <span>{editor.status[statusIndex % editor.status.length]}</span>
                          </p>
                          <button
                            type="button"
                            onClick={handleCancelScan}
                            className="mt-2.5 inline-flex min-h-11 items-center gap-1.5 rounded-lg border-2 border-cream/50 px-3 font-mono text-[10.5px] font-bold uppercase tracking-wide text-cream transition-colors hover:bg-cream/10"
                          >
                            <X size={14} aria-hidden="true" />
                            {editor.cancelButton}
                          </button>
                        </div>
                      )}
                    </div>
                  </aside>
                </div>
              </section>

              {error && errorCopy && (
                <div
                  role="alert"
                  className="mt-5 rounded-2xl border-2 border-ink border-solid bg-crimson p-4 text-ink shadow-hard sm:p-5"
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="grid h-9 w-9 place-items-center rounded-xl border-2 border-ink border-solid bg-cream">
                      <CircleAlert size={19} aria-hidden="true" />
                    </span>
                    <span className="font-mono text-[10px] font-bold uppercase tracking-[0.14em]">{errorCopy.badge}</span>
                    <code className="rounded-md border-2 border-ink border-solid bg-cream px-2 py-0.5 font-mono text-[10px] font-bold">
                      {error.code}
                    </code>
                  </div>
                  <h2 className="mt-3 font-display text-2xl font-bold leading-tight tracking-tight">{errorCopy.title}</h2>
                  <p className="mt-1.5 max-w-[70ch] text-sm leading-relaxed text-ink/85">{errorCopy.body}</p>
                  {errorCopy.detail && (
                    <div className="mt-3 rounded-xl border-2 border-ink border-solid bg-cream/95 px-3 py-2.5">
                      <p className="font-mono text-[9.5px] font-bold uppercase tracking-[0.12em] text-ink/55">
                        {errorCopy.detailLabel}
                      </p>
                      <p className="mt-1 break-words font-mono text-xs leading-relaxed">“{errorCopy.detail}”</p>
                    </div>
                  )}
                  <div className="mt-4 flex flex-wrap gap-2.5">
                    {errorCopy.chooseAnother ? (
                      <button type="button" onClick={handleNewDocument} className="brutal-button bg-highlighter px-4 text-sm">
                        <ImageUp size={17} aria-hidden="true" />
                        {editor.back}
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={handleScan}
                        disabled={scanning || editorPhase !== 'ready'}
                        className="brutal-button bg-highlighter px-4 text-sm"
                      >
                        <RefreshCw size={16} aria-hidden="true" />
                        {copy.app.errors.retry}
                      </button>
                    )}
                    <button type="button" onClick={handleDismissError} className="brutal-button bg-cream px-4 text-sm">
                      <X size={16} aria-hidden="true" />
                      {copy.app.errors.dismiss}
                    </button>
                    <button type="button" onClick={openInspector} className="brutal-button bg-cream px-4 text-sm">
                      <Activity size={16} aria-hidden="true" />
                      {copy.app.errors.inspector}
                    </button>
                  </div>
                </div>

              )}
              
              {/* Audit Confirmation Dialog */}
              {showAuditConfirmation && (
                <div
                  role="dialog"
                  aria-modal="true"
                  className="mt-5 fixed inset-0 flex items-center justify-center z-50"
                >
                  <div
                    className="bg-cream text-cream max-w-md w-full rounded-2xl border-2 border-ink border-solid p-6 shadow-hard"
                    role="document"
                  >
                    <div className="flex items-center justify-between gap-2 pb-4">
                      <p className="font-mono text-[11px] font-bold uppercase tracking-[0.12em] text-ink/60">
                        Confirm Re-audit
                      </p>
                      <button
                        type="button"
                        onClick={() => setShowAuditConfirmation(false)}
                        className="rounded-lg border-2 border-cream/50 px-3 py-1.5 font-mono text-[10px] font-bold uppercase tracking-wide text-cream hover:bg-cream/10"
                        aria-label="Cancel"
                      >
                        Cancel
                      </button>
                    </div>
                    <p className="mt-4 text-center text-cream/80">
                      Are you sure you want to re-audit? Your 3-minute timer will
                      reset and you will start from 3 minutes again.
                    </p>
                    <div className="mt-6 flex gap-3">
                      <button
                        type="button"
                        onClick={() => {
                          setShowAuditConfirmation(false);
                          // Reset all state for fresh audit
                          scanIdRef.current += 1;
                          abortRef.current?.abort();
                          abortRef.current = null;
                          setFile(null);
                          setSource('upload');
                          setFileError('');
                          setError(null);
                          setResult(null);
                          setScanStatus('idle');
                          setShowAuditConfirmation(false);
                          workspaceRef.current?.scrollIntoView({ block: 'start' });
                        }}
                        className="brutal-button bg-highlighter px-4 text-sm"
                      >
                        Yes, Audit Again
                      </button>
                      <button
                        type="button"
                        onClick={() => setShowAuditConfirmation(false)}
                        className="brutal-button bg-cream px-4 text-sm"
                      >
                        No
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {result && (
                <section ref={resultRef} className="mt-7 scroll-mt-24" aria-labelledby="report-title">
                  <div className="mb-3.5 flex flex-wrap items-end justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-mono text-[10.5px] font-bold uppercase tracking-[0.16em] text-cobalt">
                        {copy.app.result.kicker}
                      </p>
                      <h2 id="report-title" className="mt-1 font-display text-3xl font-bold leading-tight tracking-tight sm:text-4xl">
                        {copy.app.result.title}
                      </h2>
                    </div>
                    <div className="flex flex-wrap gap-2.5">
                    {/* Triage + Audit Latency + Models */}
                    <div className="mb-3 p-3 rounded-xl border-2 border-ink border-solid bg-paper text-cream shadow-hard-sm">
                      <p className="font-mono text-[9px] font-bold uppercase tracking-[0.08em] text-ink/60">
                        ⚡ Call Latency Breakdown
                      </p>
                      <div className="flex flex-col sm:flex-row items-start sm:items-center gap-2 sm:gap-3">
                        <div>
                          <span className="font-mono text-[10px] text-cream/60">🔍 Triage:</span>
                          <span className="font-mono font-bold text-crimson">{triageLatencyMs / 1000}s</span>
                        </div>
                        <div>
                          <span className="font-mono text-[10px] text-cream/60">/</span>
                        </div>
                        <div>
                          <span className="font-mono text-[10px] text-cream/60">📊 Audit:</span>
                          <span className="font-mono font-bold text-highlighter">{auditLatencyMs / 1000}s</span>
                        </div>
                        <div>
                          <span className="font-mono text-[10px] text-cream/60">/</span>
                        </div>
                        <div>
                          <span className="font-mono text-[10px] text-cream/60">🤖 Models Used:</span>
                          <span className="font-mono font-bold uppercase text-ink/70 sm:text-sm">
                            🔍 Triage: {triageModel} ✅ ✅, 📊 Audit: {auditModel} ✅
                          </span>
                        </div>
                      </div>
                    </div>
                      <button
                        type="button"
                        onClick={openInspector}
                        className="brutal-button bg-highlighter px-3.5 text-xs"
                      >
                        <Activity size={16} aria-hidden="true" />
                        {copy.app.result.openInspector}
                      </button>
                      <button type="button" onClick={handleNewDocument} className="brutal-button bg-cream px-3.5 text-xs">
                        <FileText size={16} aria-hidden="true" />
                        {copy.app.result.newDoc}
                      </button>
                    </div>
                  </div>

                  <Scorecard result={result} copy={copy} uiLanguage={language} />

                  <p className="mt-3 flex items-start gap-2 text-xs leading-relaxed text-ink/60">
                    <Info size={14} className="mt-0.5 shrink-0" aria-hidden="true" />
                    <span>{copy.app.result.inspectorHint}</span>
                  </p>
                </section>
              )}
            </>
          )}
        </div>

        {!file && <HowItWorks copy={copy} />}
      </main>

      <Footer copy={copy} />

      {inspectorOpen && (
        <GemmaInspector
          payload={inspectorPayload}
          scanning={scanning}
          copy={copy}
          onClose={closeInspector}
        />
      )}
    </div>
  );
}
