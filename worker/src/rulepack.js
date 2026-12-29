// Compact screening reference pack for Indian student-renters and freshers.
// This is intentionally small (~1,800 tokens) so Gemma 4 can hold it alongside
// the page image without wasting latency or context. It is a practical
// screening benchmark, not a substitute for advice from a qualified lawyer.

export const RULEPACK_VERSION = '1.0';

export const RULE_IDS_BY_DOC = {
  PG_RENT_AGREEMENT: ['MTA-01', 'MTA-02', 'MTA-03', 'MTA-04', 'MTA-05'],
  INTERNSHIP_OFFER: ['ICA-27', 'ICA-74', 'EMP-01', 'EMP-02', 'EMP-03'],
};

export const RULES = {
  'MTA-01': {
    docType: 'PG_RENT_AGREEMENT',
    title: 'Excessive or arbitrary security-deposit forfeiture',
    check:
      "Security deposit above two months' rent, or any clause letting the landlord forfeit all/part of the deposit arbitrarily (ordinary wear and tear, routine cleaning, leaving before lock-in, or without itemised proof). MTA benchmark: a residential deposit should be no more than two months' rent; refund after deducting only actual, itemised dues or damage; normal wear is not damage.",
    fairRewrite:
      "Limit the deposit to two months' rent; refund within 30 days of vacating after written, itemised deductions only for actual damage or unpaid dues; no blanket forfeiture.",
  },
  'MTA-02': {
    docType: 'PG_RENT_AGREEMENT',
    title: 'Long lock-in or exit penalty',
    check:
      "Any lock-in of six months or longer (especially 6-11 months), or a penalty/forfeiture for leaving during lock-in. A lock-in with no matching landlord exit right is one-sided and high-risk for students whose internships or semesters move.",
    fairRewrite:
      "Keep any lock-in as short as possible (ideally none, or at most 1-2 months), cap any exit penalty at one month's rent, and give the tenant an equal exit right on the same notice.",
  },
  'MTA-03': {
    docType: 'PG_RENT_AGREEMENT',
    title: 'Asymmetric notice periods',
    check:
      "The tenant must give materially longer notice (for example 60 days) than the landlord (for example 7 days), or the tenant has no reciprocal right to terminate. Flag the exact day counts and the gap.",
    fairRewrite:
      "Use the same notice period for both parties (typically 30 days) and let either side terminate on that notice without penalty.",
  },
  'MTA-04': {
    docType: 'PG_RENT_AGREEMENT',
    title: 'Rent hike above 10% per year',
    check:
      "A recurring annual/periodic rent increase above 10%, a mid-term increase, or vague escalation 'as decided by the landlord'. Flag the stated percentage and frequency for recurring increases; a one-time agreed increase at renewal is not a yearly hike.",
    fairRewrite:
      "Cap any annual increase at 10% (or lower), give at least 30 days' written notice before it applies, and allow no increase during the fixed term.",
  },
  'MTA-05': {
    docType: 'PG_RENT_AGREEMENT',
    title: 'Surprise deductions or entry without notice',
    check:
      "Vague deductions (painting, cleaning, maintenance, 'damages'), charges not listed in the agreement, or the landlord/agent entering the room without prior written notice and reasonable time. Flag only when the clause supports it.",
    fairRewrite:
      "Deduct only actual, itemised damage beyond normal wear and tear; require 24 hours' written notice for entry except emergencies; respect the tenant's quiet enjoyment.",
  },
  'ICA-27': {
    docType: 'INTERNSHIP_OFFER',
    title: 'Training bond or post-employment non-compete',
    check:
      "A training bond payable merely for resigning/leaving, a long service lock-in (for example 12-24 months) with recovery, or a post-employment non-compete restraining the candidate from joining competitors. Under Indian Contract Act 1872 s.27, agreements restraining a lawful profession, trade or business are void to that extent (limited sale-of-goodwill exception); restraints during employment need separate scrutiny. Flag only clauses in the document.",
    fairRewrite:
      "Remove post-employment non-competes and resignation-linked bonds; if recovery is agreed, limit it to actual, reasonable, receipted training costs pro-rated over the unserved period; impose no restraint on future employment.",
  },
  'ICA-74': {
    docType: 'INTERNSHIP_OFFER',
    title: 'Liquidated damages or penalty recovery',
    check:
      "Fixed recovery of a training bond (for example Rs 1-3 lakh), a lump-sum penalty, or other stipulated sum that is not a genuine pre-estimate of loss. Under Indian Contract Act 1872 s.74, a court awards reasonable compensation for loss suffered, not the named penalty automatically.",
    fairRewrite:
      "Cap recovery at reasonable compensation for actual, documented training costs or loss, pro-rated for time already served; never a lump-sum penalty for resigning.",
  },
  'EMP-01': {
    docType: 'INTERNSHIP_OFFER',
    title: 'Retention of original documents',
    check:
      "The employer keeps original marksheets, degree certificates, ID proofs, or passport during the internship/employment or as bond security. Retaining originals beyond verification is high-risk and unfair even where no statute directly names interns.",
    fairRewrite:
      "Return every original document immediately after verification; the employer may keep self-attested copies only; no original document may be held as security.",
  },
  'EMP-02': {
    docType: 'INTERNSHIP_OFFER',
    title: 'Unpaid mandatory overtime or withheld stipend',
    check:
      "Mandatory unpaid overtime or weekend work, stipend withheld until completion, stipend conditioned on the bond/notice, or deductions from stipend for leaving or performance. Flag any withholding or unpaid work.",
    fairRewrite:
      "Pay the full agreed stipend on fixed monthly dates; overtime beyond agreed hours is voluntary and paid; no stipend may be withheld as bond security.",
  },
  'EMP-03': {
    docType: 'INTERNSHIP_OFFER',
    title: 'One-sided termination notice',
    check:
      "The employer may terminate immediately, with little/no notice, or without cause, while the intern/employee must give long notice, serve a bond, or forfeit stipend. Also flag probation terms allowing arbitrary termination. Record the exact notice days.",
    fairRewrite:
      "Provide symmetric notice (for example 15-30 days) or pay in lieu for both sides; give written reasons for termination during probation; never forfeit earned stipend.",
  },
};

export const RULEPACK_TEXT = [
  `REDLEANS INDIAN STUDENT-RENTER & FRESHER REFERENCE PACK v${RULEPACK_VERSION}`,
  'Screening benchmarks only, not formal legal advice. Courts and state rules may differ.',
  '',
  'SEVERITY: RED = clear trap, substantially unfair or likely unenforceable; YELLOW = one-sided, risky or unclear, negotiate before signing; GREEN = balanced or standard term present in the document.',
  '',
  ...Object.entries(RULES).flatMap(([id, rule]) => [
    `[${id}] ${rule.title} (${rule.docType})`,
    `Check: ${rule.check}`,
    `Fair rewrite: ${rule.fairRewrite}`,
    '',
  ]),
].join('\n');

export const ALL_RULE_IDS = Object.keys(RULES);

export function rulesFor(docType) {
  return RULE_IDS_BY_DOC[docType] || [];
}

export function isRuleForDoc(ruleId, docType) {
  return rulesFor(docType).includes(ruleId);
}
