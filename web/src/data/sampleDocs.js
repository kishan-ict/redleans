// Three built-in demo documents, drawn entirely in the browser with Canvas 2D.
// They deliberately exercise the same path as a camera photo: JPEG bytes ->
// PII editor -> 1280px / q0.82 compression -> Gemma 4 vision audit.

const PAGE_WIDTH = 1000;
const PAGE_HEIGHT = 1414;
const PAGE_MARGIN = 64;
const DISPLAY_FONT = '"Space Grotesk", "DM Sans", Arial, sans-serif';
const BODY_FONT = '"DM Sans", Arial, sans-serif';
const MONO_FONT = '"JetBrains Mono", "DM Sans", monospace';

export const SAMPLE_DOCS = [
  {
    id: 'predatory-pg',
    filename: 'shree-ganesh-pg-rent-agreement.jpg',
    swatch: '#8A1C1C',
    tag: { en: 'PG RENT', gu: 'PG ભાડું', hi: 'PG किराया' },
    title: {
      en: 'Predatory PG Rent Agreement',
      gu: 'શોષણકારી PG ભાડા કરાર',
      hi: 'शोषणकारी PG किराया समझौता',
    },
    blurb: {
      en: '6-month deposit, 11-month lock-in, 60 vs 7 day notice.',
      gu: '6 મહિનાની ડિપોઝિટ, 11 મહિનાનું લોક-ઇન, 60 સામે 7 દિવસની નોટિસ.',
      hi: '6 महीने की डिपॉज़िट, 11 महीने का लॉक-इन, 60 बनाम 7 दिन का नोटिस.',
    },
  },
  {
    id: 'shady-internship',
    filename: 'nimbusnest-internship-bond-offer.jpg',
    swatch: '#1E3A8A',
    tag: { en: 'BOND TRAP', gu: 'બોન્ડ ટ્રેપ', hi: 'बॉन्ड ट्रैप' },
    title: {
      en: 'Shady Internship Bond Offer',
      gu: 'શંકાસ્પદ ઇન્ટર્નશિપ બોન્ડ ઓફર',
      hi: 'संदिग्ध इंटर्नशिप बॉन्ड ऑफ़र',
    },
    blurb: {
      en: '₹2.5 lakh bond, 2-year non-compete, original marksheets.',
      gu: '₹2.5 લાખ બોન્ડ, 2 વર્ષનો નોન-કમ્પીટ, મૂળ માર્કશીટ.',
      hi: '₹2.5 लाख बॉन्ड, 2 साल का नॉन-कॉम्पिट, मूल मार्कशीट.',
    },
  },
  {
    id: 'fair-internship',
    filename: 'mintleaf-fair-internship-offer.jpg',
    swatch: '#166534',
    tag: { en: 'FAIR OFFER', gu: 'ન્યાયી ઓફર', hi: 'निष्पक्ष ऑफ़र' },
    title: {
      en: 'Fair Standard Internship Offer',
      gu: 'ન્યાયી સામાન્ય ઇન્ટર્નશિપ ઓફર',
      hi: 'निष्पक्ष सामान्य इंटर्नशिप ऑफ़र',
    },
    blurb: {
      en: 'No bond, 15-day symmetric notice, paid overtime.',
      gu: 'કોઈ બોન્ડ નહીં, 15 દિવસની સમાન નોટિસ, પેઇડ ઓવરટાઇમ.',
      hi: 'कोई बॉन्ड नहीं, 15 दिन का समान नोटिस, पेड ओवरटाइम.',
    },
  },
];

const DOCUMENTS = {
  'predatory-pg': {
    accent: '#8A1C1C',
    logoSymbol: 'SG',
    firmName: 'SHREE GANESH PG & HOSTEL',
    firmAddress: '21, Shivaji Nagar, Kothrud, Pune, Maharashtra 411038',
    firmContact: '+91 98220 41100  ·  shreeganeshpg@example.in',
    badge: 'LEAVE & LICENCE AGREEMENT',
    title: 'PG / HOSTEL RENT AGREEMENT',
    subtitle: 'Residential paying-guest accommodation · Kothrud, Pune',
    ref: 'Ref: SGPG/LL/2026/0412',
    date: 'Date: 24 April 2026',
    partyLabelLeft: 'LICENSOR',
    partyLeft:
      "Mr. Ramesh Patil, aged 54, resident of 21, Shivaji Nagar, Kothrud, Pune 411038 (hereinafter the 'Licensor').",
    partyLabelRight: 'LICENSEE',
    partyRight:
      "Ms. Ananya Sharma, aged 20, student, permanent address: Flat 12B, Green Residency, Karve Nagar, Pune 411052 (hereinafter the 'Licensee').",
    recital:
      'WHEREAS the Licensor owns and manages Shree Ganesh PG & Hostel at Kothrud, Pune, and the Licensee has requested accommodation for her studies. NOW THEREFORE the parties agree as follows:',
    sections: [
      {
        heading: '1. Term and Lock-in Period',
        body: 'The licence is granted for 11 months from 01 May 2026 to 31 March 2027, with a lock-in period of 11 months. If the Licensee vacates or is asked to leave during the lock-in for any reason, the Licensee shall pay the rent for the entire remaining lock-in period and the security deposit shall stand forfeited.',
      },
      {
        heading: '2. Security Deposit',
        body: "The Licensee shall pay an interest-free security deposit of ₹1,20,000 (Rupees One Lakh Twenty Thousand only), being six months' rent. The deposit shall be refunded only after successful completion of the lock-in period and at the sole discretion of the Licensor, after deductions towards painting, deep cleaning, mattress replacement, and normal wear and tear.",
      },
      {
        heading: '3. Rent and Annual Escalation',
        body: 'Monthly rent is ₹20,000, payable in advance by the 5th of each month. The rent shall increase by 15% on every completion of 12 months. A late payment charge of ₹500 per day shall apply. The Licensor may also revise the rent at any time by giving written notice to the Licensee.',
      },
      {
        heading: '4. Notice Period and Termination',
        body: "The Licensee shall give 60 days' written notice to vacate the room. The Licensor or the Warden may terminate this agreement with 7 days' written notice and without assigning any reason. No notice is required where the Licensee is asked to leave for breach of any house rule.",
      },
      {
        heading: '5. Deductions and Forfeiture',
        body: 'The Licensor may deduct from the security deposit such amounts as it considers necessary for cleaning, painting, furniture, electricity arrears, or any other charge. If the Licensee leaves before the lock-in period, the entire security deposit shall be forfeited as agreed liquidated damages.',
      },
      {
        heading: '6. Entry and Inspection',
        body: 'The Licensor, Warden, or any authorised person may enter the licensed room at any time, without prior notice, for inspection, cleaning, repair, or showing the room to prospective occupants. The Licensee shall not refuse entry.',
      },
      {
        heading: '7. House Rules and Guests',
        body: 'Guests are not permitted after 9:00 PM. Cooking in the room, alcohol, and smoking are strictly prohibited. Visitors must deposit their original ID proof at the reception. The Warden may fine the Licensee ₹1,000 for each violation.',
      },
      {
        heading: '8. Other Conditions',
        body: 'Mess charges are included. The Licensee shall keep the room clean. The Licensor shall not be responsible for loss of valuables. This agreement may be amended by the Licensor by displaying a notice on the common notice board.',
      },
    ],
    signatureLeftTitle: 'For Shree Ganesh PG & Hostel',
    signatureLeftName: 'Ramesh Patil · Licensor',
    signatureRightTitle: 'Accepted by Licensee',
    signatureRightName: 'Ananya Sharma',
    stamp: 'SAMPLE\nPG AGREEMENT',
  },
  'shady-internship': {
    accent: '#1E3A8A',
    logoSymbol: 'NN',
    firmName: 'NIMBUSNEST TECHNOLOGIES PVT. LTD.',
    firmAddress: '7th Floor, Cyber Spire, Hinjawadi Phase 2, Pune, Maharashtra 411057',
    firmContact: '+91 88001 22334  ·  hr@nimbusnest-tech.example',
    badge: 'INTERNSHIP OFFER · CONFIDENTIAL',
    title: 'INTERNSHIP OFFER CUM TRAINING BOND',
    subtitle: 'Data Analytics Intern · 6-month programme · Pune',
    ref: 'Ref: NN/HR/INT/2026/019',
    date: 'Date: 18 May 2026',
    partyLabelLeft: 'EMPLOYER',
    partyLeft:
      "Nimbusnest Technologies Pvt. Ltd., Pune, acting through its Head of Talent Acquisition (the 'Company').",
    partyLabelRight: 'CANDIDATE',
    partyRight:
      "Mr. Rohan Mehta, aged 21, permanent address: 14, Sahyadri Colony, Nashik, Maharashtra 422007 (the 'Intern').",
    recital:
      'Dear Rohan, we are pleased to offer you the position of Data Analytics Intern. This offer is subject to the following terms, which you accept by signing below.',
    sections: [
      {
        heading: '1. Engagement and Stipend',
        body: "Your internship begins on 01 June 2026 for 6 months. You will receive a stipend of ₹12,000 per month. The final two months' stipend shall be retained as security and shall stand forfeited if you leave before completing 24 months of service or are terminated for any reason.",
      },
      {
        heading: '2. Mandatory Working Hours',
        body: 'You shall work six days a week, including Saturdays, and such additional overtime as may be assigned to you. Overtime is mandatory and shall not be separately paid. You shall not engage in any other internship, project, or part-time work during the engagement.',
      },
      {
        heading: '3. Training Bond and Liquidated Damages',
        body: "In consideration of the training provided, you agree to serve the Company for 24 months, including the internship. If you resign, fail to join, or are asked to leave for underperformance before completing 24 months, you shall pay the Company ₹2,50,000 (Rupees Two Lakh Fifty Thousand only) as pre-agreed liquidated damages. This amount is non-negotiable.",
      },
      {
        heading: '4. Non-Compete and Non-Solicit',
        body: 'During the engagement and for 2 years thereafter, you shall not directly or indirectly join, work for, consult with, or assist any company or startup engaged in data analytics, artificial intelligence, or related technology anywhere in India. You shall not solicit any client or employee of the Company during this period.',
      },
      {
        heading: '5. Retention of Original Documents',
        body: "As security for your obligations under this offer, you shall deposit your original Class X, Class XII, and B.Tech marksheets, your college ID card, and your Aadhaar card with the HR Department on the date of joining. The originals will be returned only after completion of 24 months of service and no dues remain.",
      },
      {
        heading: '6. Termination',
        body: "The Company may terminate this internship at any time, with immediate effect and without notice or reasons. You must give 60 days' written notice of resignation. The Company may accept a shorter period only at its sole discretion.",
      },
      {
        heading: '7. Confidentiality and Intellectual Property',
        body: 'All work product, code, models, dashboards, and ideas created by you during the internship shall be the sole property of the Company. You shall keep all client data and internal information strictly confidential.',
      },
      {
        heading: '8. Acceptance',
        body: 'This offer shall remain open for 48 hours. By signing below, you confirm that you have read and voluntarily accepted the above terms, including the training bond. Please return one signed copy along with your original documents.',
      },
    ],
    signatureLeftTitle: 'For Nimbusnest Technologies Pvt. Ltd.',
    signatureLeftName: 'Authorised Signatory · HR',
    signatureRightTitle: 'Accepted by Intern',
    signatureRightName: 'Rohan Mehta',
    stamp: 'SAMPLE\nBOND OFFER',
  },
  'fair-internship': {
    accent: '#166534',
    logoSymbol: 'ML',
    firmName: 'MINTLEAF LABS PVT. LTD.',
    firmAddress: '4th Floor, Indiranagar 100 Ft Road, Bengaluru, Karnataka 560038',
    firmContact: '+91 80400 55667  ·  people@mintleaf-labs.example',
    badge: 'INTERNSHIP OFFER · STANDARD',
    title: 'INTERNSHIP OFFER LETTER',
    subtitle: 'Frontend Development Intern · 6-month programme · Bengaluru',
    ref: 'Ref: ML/HR/2026/INT/047',
    date: 'Date: 12 June 2026',
    partyLabelLeft: 'EMPLOYER',
    partyLeft:
      "Mintleaf Labs Pvt. Ltd., Bengaluru, acting through its People Team (the 'Company').",
    partyLabelRight: 'CANDIDATE',
    partyRight:
      "Ms. Meera Iyer, aged 21, permanent address: 28, Lake View Layout, Mysuru, Karnataka 570011 (the 'Intern').",
    recital:
      'Dear Meera, we are delighted to offer you a 6-month paid internship with Mintleaf Labs. The terms below are balanced for both sides and form the complete offer.',
    sections: [
      {
        heading: '1. Duration and Stipend',
        body: "This internship runs from 01 July 2026 for 6 months, with a 5-day work week. You will receive a stipend of ₹20,000 per month, paid on or before the 7th of the following month. The stipend is not withheld as security and is not linked to any bond.",
      },
      {
        heading: '2. Working Hours and Overtime',
        body: 'Your normal hours are 10:00 AM to 6:30 PM, Monday to Friday, with a 45-minute break. Any overtime is voluntary and paid at ₹250 per hour with your written consent. You are free to pursue other projects outside working hours.',
      },
      {
        heading: '3. No Bond or Non-Compete',
        body: 'This offer does not create any training bond, service bond, or recovery liability on resignation. You are free to join any employer after the internship. Your future employment is not restricted, and confidentiality applies only to the Company’s confidential information.',
      },
      {
        heading: '4. Documents and Verification',
        body: 'The Company will verify your marksheets and identity on the joining date and return all original documents on the same day. The Company will retain only self-attested photocopies. No original marksheet, ID card, or passport will be held as security.',
      },
      {
        heading: '5. Termination and Notice',
        body: "Either party may end this internship by giving 15 days' written notice, or by paying salary in lieu of notice. During the first 30 days, the notice period is 7 days for both sides. The Company will give written reasons for any termination for cause and will pay all stipend due up to the last working day.",
      },
      {
        heading: '6. Leave and Support',
        body: 'You may take one paid leave per month and up to three sick leaves per year. You will receive a laptop, a mentor, and a completion certificate if you complete the internship. You may raise any concern with the People Team without fear of retaliation.',
      },
      {
        heading: '7. Intellectual Property',
        body: 'Work product you create for Mintleaf Labs projects belongs to the Company. Your personal projects, learning notes, and pre-existing work remain yours. This policy applies only to work created for the internship.',
      },
      {
        heading: '8. Acceptance',
        body: 'Please sign and return this letter to accept the offer. This is the entire agreement between us, and any change must be made in writing and signed by both sides. We look forward to having you on the team.',
      },
    ],
    signatureLeftTitle: 'For Mintleaf Labs Pvt. Ltd.',
    signatureLeftName: 'Authorised Signatory · People Team',
    signatureRightTitle: 'Accepted by Intern',
    signatureRightName: 'Meera Iyer',
    stamp: 'SAMPLE\nFAIR OFFER',
  },
};

function setFont(ctx, size, weight, family) {
  ctx.font = `${weight} ${size}px ${family}`;
}

function wrapLines(ctx, text, maxWidth) {
  const words = text.split(/\s+/).filter(Boolean);
  const lines = [];
  let line = '';
  for (const word of words) {
    const candidate = line ? `${line} ${word}` : word;
    if (ctx.measureText(candidate).width <= maxWidth || !line) {
      line = candidate;
    } else {
      lines.push(line);
      line = word;
    }
  }
  if (line) lines.push(line);
  return lines;
}

function fitFontSize(ctx, text, maxWidth, startSize, weight, family, minSize) {
  let size = startSize;
  while (size > minSize) {
    setFont(ctx, size, weight, family);
    if (ctx.measureText(text).width <= maxWidth) break;
    size -= 1;
  }
  return size;
}

function drawCentered(ctx, text, centerX, y) {
  ctx.textAlign = 'center';
  ctx.fillText(text, centerX, y);
  ctx.textAlign = 'left';
}

function drawPartyColumn(ctx, x, y, width, label, text, accent) {
  setFont(ctx, 12, 700, MONO_FONT);
  ctx.fillStyle = accent;
  ctx.fillText(label, x, y);
  setFont(ctx, 16.5, 500, BODY_FONT);
  const lines = wrapLines(ctx, text, width);
  ctx.fillStyle = '#1F2937';
  lines.forEach((line, index) => ctx.fillText(line, x, y + 25 + index * 22));
  return y + 25 + lines.length * 22;
}

function drawStamp(ctx, centerX, centerY, accent, label) {
  ctx.save();
  ctx.translate(centerX, centerY);
  ctx.rotate(-0.11);
  ctx.globalAlpha = 0.88;
  ctx.strokeStyle = accent;
  ctx.fillStyle = accent;
  ctx.lineWidth = 3;
  const w = 206;
  const h = 62;
  ctx.beginPath();
  ctx.roundRect(-w / 2, -h / 2, w, h, 9);
  ctx.stroke();
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.roundRect(-w / 2 + 5, -h / 2 + 5, w - 10, h - 10, 6);
  ctx.stroke();
  const [lineOne, lineTwo] = label.split('\n');
  setFont(ctx, 12, 700, MONO_FONT);
  drawCentered(ctx, lineOne, 0, -5);
  setFont(ctx, 14.5, 700, DISPLAY_FONT);
  drawCentered(ctx, lineTwo, 0, 17);
  ctx.restore();
}

function drawDocument(ctx, config) {
  const accent = config.accent;
  const contentX = PAGE_MARGIN;
  const contentWidth = PAGE_WIDTH - PAGE_MARGIN * 2;
  const centerX = PAGE_WIDTH / 2;

  // Paper and printed frame.
  ctx.fillStyle = '#FFFEFB';
  ctx.fillRect(0, 0, PAGE_WIDTH, PAGE_HEIGHT);
  ctx.strokeStyle = '#1F2937';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(28, 28, PAGE_WIDTH - 56, PAGE_HEIGHT - 56);
  ctx.fillStyle = accent;
  ctx.fillRect(28, 28, PAGE_WIDTH - 56, 9);

  // Letterhead.
  ctx.fillStyle = accent;
  ctx.beginPath();
  ctx.roundRect(contentX, 62, 56, 56, 8);
  ctx.fill();
  setFont(ctx, 23, 700, DISPLAY_FONT);
  ctx.fillStyle = '#FFFEFB';
  drawCentered(ctx, config.logoSymbol, contentX + 28, 98);

  setFont(ctx, 27, 700, DISPLAY_FONT);
  ctx.fillStyle = '#141414';
  ctx.fillText(config.firmName, contentX + 72, 86);
  setFont(ctx, 14.5, 500, BODY_FONT);
  ctx.fillStyle = '#4B5563';
  ctx.fillText(config.firmAddress, contentX + 72, 110);
  ctx.fillText(config.firmContact, contentX + 72, 131);

  // Demo tag on the right; every sample is clearly marked as fictional.
  setFont(ctx, 10, 700, MONO_FONT);
  const demoTxt = 'DEMO SAMPLE';
  const demoW = ctx.measureText(demoTxt).width + 20;
  ctx.strokeStyle = '#6B7280';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.roundRect(PAGE_WIDTH - PAGE_MARGIN - demoW, 64, demoW, 24, 12);
  ctx.stroke();
  ctx.fillStyle = '#6B7280';
  drawCentered(ctx, demoTxt, PAGE_WIDTH - PAGE_MARGIN - demoW / 2, 80);

  ctx.strokeStyle = accent;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(contentX, 148);
  ctx.lineTo(PAGE_WIDTH - PAGE_MARGIN, 148);
  ctx.stroke();
  ctx.strokeStyle = '#D1D5DB';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(contentX, 152);
  ctx.lineTo(PAGE_WIDTH - PAGE_MARGIN, 152);
  ctx.stroke();

  // Document title block.
  const titleSize = fitFontSize(ctx, config.title, contentWidth - 20, 31, 700, DISPLAY_FONT, 22);
  setFont(ctx, titleSize, 700, DISPLAY_FONT);
  ctx.fillStyle = accent;
  drawCentered(ctx, config.title, centerX, 190);

  setFont(ctx, 16.5, 600, BODY_FONT);
  ctx.fillStyle = '#374151';
  drawCentered(ctx, config.subtitle, centerX, 215);

  setFont(ctx, 13, 500, MONO_FONT);
  ctx.fillStyle = '#4B5563';
  ctx.textAlign = 'left';
  ctx.fillText(config.ref, contentX, 244);
  ctx.textAlign = 'right';
  ctx.fillText(config.date, PAGE_WIDTH - PAGE_MARGIN, 244);
  ctx.textAlign = 'left';

  ctx.strokeStyle = '#9CA3AF';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(contentX, 258);
  ctx.lineTo(PAGE_WIDTH - PAGE_MARGIN, 258);
  ctx.stroke();

  // Parties in two balanced columns.
  const columnGap = 28;
  const columnWidth = (contentWidth - columnGap) / 2;
  const leftBottom = drawPartyColumn(ctx, contentX, 285, columnWidth, config.partyLabelLeft, config.partyLeft, accent);
  const rightBottom = drawPartyColumn(ctx, contentX + columnWidth + columnGap, 285, columnWidth, config.partyLabelRight, config.partyRight, accent);

  // Recital paragraph.
  let y = Math.max(leftBottom, rightBottom) + 10;
  setFont(ctx, 16.5, 500, BODY_FONT);
  ctx.fillStyle = '#374151';
  const recitalLines = wrapLines(ctx, config.recital, contentWidth);
  recitalLines.forEach((line, index) => ctx.fillText(line, contentX, y + index * 22));
  y += recitalLines.length * 22 + 6;

  ctx.strokeStyle = '#D1D5DB';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(contentX, y);
  ctx.lineTo(PAGE_WIDTH - PAGE_MARGIN, y);
  ctx.stroke();
  y += 14;

  // Clauses. Shrink type/spacing slightly if a dense page would otherwise clip.
  const sectionsTop = y;
  const sectionsBottom = 1188;
  const available = sectionsBottom - sectionsTop;
  const scales = [1, 0.97, 0.94, 0.91, 0.88, 0.85, 0.82, 0.79, 0.76, 0.73, 0.7];
  let layout = null;
  let chosenScale = scales[scales.length - 1];

  for (const scale of scales) {
    const bodySize = 18.5 * scale;
    const lineHeight = 24.8 * scale;
    const headingSize = 18.5 * scale;
    const headingHeight = 23.5 * scale;
    const sectionGap = 9 * scale;
    const blocks = config.sections.map((section) => {
      setFont(ctx, headingSize, 700, DISPLAY_FONT);
      const headingLines = wrapLines(ctx, section.heading, contentWidth);
      setFont(ctx, bodySize, 500, BODY_FONT);
      const bodyLines = wrapLines(ctx, section.body, contentWidth);
      return {
        headingLines,
        bodyLines,
        height: headingLines.length * headingHeight + bodyLines.length * lineHeight + sectionGap,
      };
    });
    const total = blocks.reduce((sum, block) => sum + block.height, 0);
    if (total <= available || scale === scales[scales.length - 1]) {
      layout = { scale, bodySize, lineHeight, headingSize, headingHeight, sectionGap, blocks };
      chosenScale = scale;
      break;
    }
  }

  let cursorY = sectionsTop;
  layout.blocks.forEach((block, index) => {
    setFont(ctx, layout.headingSize, 700, DISPLAY_FONT);
    ctx.fillStyle = accent;
    block.headingLines.forEach((line, lineIndex) => {
      ctx.fillText(line, contentX, cursorY + layout.headingHeight + lineIndex * layout.headingHeight);
    });
    cursorY += block.headingLines.length * layout.headingHeight;

    setFont(ctx, layout.bodySize, 500, BODY_FONT);
    ctx.fillStyle = '#1F2937';
    block.bodyLines.forEach((line, lineIndex) => {
      ctx.fillText(line, contentX, cursorY + layout.lineHeight * 0.86 + lineIndex * layout.lineHeight);
    });
    cursorY += block.bodyLines.length * layout.lineHeight + layout.sectionGap;
    if (index === layout.blocks.length - 1) cursorY += 0;
  });

  // Signatures + demo stamp anchored to the bottom of the page.
  ctx.strokeStyle = '#D1D5DB';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(contentX, 1208);
  ctx.lineTo(PAGE_WIDTH - PAGE_MARGIN, 1208);
  ctx.stroke();

  const sigLeftX = contentX + 4;
  const sigRightX = PAGE_WIDTH - PAGE_MARGIN - 300;
  const sigY = 1300;
  ctx.strokeStyle = '#141414';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(sigLeftX, sigY);
  ctx.lineTo(sigLeftX + 290, sigY);
  ctx.moveTo(sigRightX, sigY);
  ctx.lineTo(sigRightX + 290, sigY);
  ctx.stroke();

  setFont(ctx, 14.5, 700, BODY_FONT);
  ctx.fillStyle = '#141414';
  ctx.fillText(config.signatureLeftTitle, sigLeftX, sigY + 23);
  ctx.fillText(config.signatureRightTitle, sigRightX, sigY + 23);
  setFont(ctx, 13, 500, BODY_FONT);
  ctx.fillStyle = '#4B5563';
  ctx.fillText(config.signatureLeftName, sigLeftX, sigY + 43);
  ctx.fillText(config.signatureRightName, sigRightX, sigY + 43);

  drawStamp(ctx, centerX, sigY - 28, accent, config.stamp);

  setFont(ctx, 11.5, 500, BODY_FONT);
  ctx.fillStyle = '#6B7280';
  drawCentered(
    ctx,
    'Fictional demo sample created for Redleans. Not a real agreement or offer. Quotes here are for testing the auditor only.',
    centerX,
    1368,
  );

  return chosenScale;
}

function canvasToJpegBlob(canvas, quality = 0.9) {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) resolve(blob);
        else reject(new Error('Could not encode the sample document.'));
      },
      'image/jpeg',
      quality,
    );
  });
}

/**
 * Draw a built-in sample and return a JPEG File. The file then enters the same
 * PII/compression editor and Worker audit as a user-uploaded image.
 */
export async function generateSampleDoc(sampleId) {
  const meta = SAMPLE_DOCS.find((doc) => doc.id === sampleId);
  const config = DOCUMENTS[sampleId];
  if (!meta || !config) throw new Error('Unknown sample document.');

  // Make sure the Google Fonts are ready if the network provides them.
  if (document.fonts?.ready) {
    try {
      await document.fonts.ready;
    } catch {
      // Fall back to Arial if the font service is unavailable.
    }
  }

  const canvas = document.createElement('canvas');
  canvas.width = PAGE_WIDTH;
  canvas.height = PAGE_HEIGHT;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('This browser cannot draw the sample document.');

  drawDocument(ctx, config);
  const blob = await canvasToJpegBlob(canvas, 0.9);
  return new File([blob], meta.filename, { type: 'image/jpeg', lastModified: Date.now() });
}
