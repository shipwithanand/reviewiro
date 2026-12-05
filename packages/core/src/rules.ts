import type { RuleGroup } from "./industries";

/**
 * Word rules. Each one lists the patterns it looks for and the plain-words
 * reason an owner sees when a reply trips it.
 *
 * Patterns are matched case-insensitively against the reply after curly
 * quotes are straightened. Add a pattern here and a test in rules.test.ts.
 */

export type Severity = "block" | "warn";

export interface WordRule {
  id: string;
  group: RuleGroup;
  severity: Severity;
  message: string;
  patterns: RegExp[];
}

/**
 * Builds one case-insensitive pattern from a list of terms. Each term is a
 * regex fragment; a space in a term matches any run of spaces or a hyphen.
 * Terms only match whole words.
 */
export function terms(list: string[]): RegExp {
  const body = list.map((term) => term.replace(/ /g, "[\\s-]+")).join("|");
  return new RegExp(`\\b(?:${body})\\b`, "gi");
}

// ---------------------------------------------------------------- every industry

const promotions: WordRule = {
  id: "promotions",
  group: "all",
  severity: "block",
  message: "Leave out discounts and offers. Google doesn't allow promotions in review replies.",
  patterns: [
    /\b\d+\s?(?:%|percent)\s+off\b/gi,
    /\$\s?\d+(?:\.\d{2})?\s+off\b/gi,
    terms([
      "discounts?",
      "discounted",
      "coupons?",
      "promo(?: codes?)?",
      "promos",
      "promotions?",
      "promotional",
      "vouchers?",
      "gift cards?",
      "gift certificates?",
      "special offers?",
      "(?:great|special|exclusive|limited) deals?",
      "use (?:the )?code",
      "bogo",
      "buy one,? get one",
      "half[\\s-]?price",
      "on sale",
      "on the house",
      "(?:it's|its|it is|is|are|will be|be) on us",
      "complimentary",
      "free (?:of charge|meals?|drinks?|desserts?|appetizers?|coffee|items?|gifts?|services?|visits?|sessions?|consultations?|cleanings?|exams?|haircuts?|nights?|upgrades?|months?|trials?|shipping|samples?|treats?|round|refill)",
      "(?:for|at no) (?:free|cost|charge)",
    ]),
  ],
};

const reviewIncentives: WordRule = {
  id: "review-incentives",
  group: "all",
  severity: "block",
  message:
    "Leave out anything about changing a review or rewarding one. Google doesn't allow it.",
  patterns: [
    terms([
      "(?:updat(?:e|ing)|chang(?:e|ing)|edit(?:ing)?|remov(?:e|ing)|delet(?:e|ing)|revis(?:e|ing)|rais(?:e|ing)|bump(?:ing)? up|tak(?:e|ing) down|reconsider(?:ing)?|amend(?:ing)?) (?:your|the|this|that) (?:review|rating|stars?|post|comment)",
      "(?:in exchange|in return) for (?:a|an|your|the|this) (?:\\w+ )?(?:review|rating)",
      "(?:5|five) stars? (?:review|rating)s?",
      "(?:reward|thank-you gift|gift) for (?:a|your|the) review",
      "(?:if|once) you (?:update|change|edit|remove|delete) (?:your|the|this)",
    ]),
  ],
};

const arguing: WordRule = {
  id: "arguing",
  group: "all",
  severity: "warn",
  message:
    "This might read like an argument. A calm, short reply looks best to future customers.",
  patterns: [
    terms([
      "you(?:'re| are) (?:wrong|mistaken|lying)",
      "(?:that's|that is|this is|which is|it's|it is) (?:simply |just |completely |totally )?(?:not true|untrue|false|a lie|ridiculous|absurd|nonsense)",
      "liar",
      "lying",
      "lied",
      "fake review",
      "how dare",
      "ridiculous",
      "nonsense",
      "absurd",
      "you (?:clearly|obviously) (?:didn't|don't|never|weren't)",
      "you never (?:even )?(?:came|visited|showed up|were here|bought)",
      "you should have",
      "you failed to",
      "if you had (?:just |actually )?(?:read|listened|followed)",
      "you were (?:rude|aggressive|hostile|yelling)",
      "unlike what you (?:say|said|claim)",
      "for the record",
    ]),
  ],
};

// ---------------------------------------------------------------- health: dental, medical, vet

const healthVisit: WordRule = {
  id: "health-visit",
  group: "health",
  severity: "block",
  message:
    "Leave out anything that shows this person came to you, like a visit or appointment. Even that can reveal patient details.",
  patterns: [
    terms([
      "your (?:recent |last |first |next |latest )?(?:visits?|appointments?|appts?|stay|exams?|check ?ups?|check-ups?|consultations?|consults?|procedures?|treatments?|surgery|surgeries|care|care plan|treatment plan|records?|charts?|files?|results?|diagnosis|prescriptions?|medications?|meds|x-rays?|xrays?|scans?|tests?|bloodwork|condition|recovery|follow ups?|sessions?|cleanings?|teeth|tooth|smile|mouth|health|healing|pain|symptoms?|doctor|dentist|hygienist|nurse|provider|vet|veterinarian)",
      "your (?:pet|pets|dog|dogs|cat|cats|puppy|kitten|horse|bunny|rabbit|bird|son|daughter|child|children|kids?|baby|husband|wife|partner|mom|mother|dad|father)(?:'s)?",
      "visit(?:ing|ed)? us",
      "(?:thanks|thank you) for (?:coming|choosing|trusting|visiting|seeing|stopping|letting us|allowing us)",
      "when you (?:came|were|visited|stopped|checked)",
      "(?:during|after|before|since) your",
      "(?:seeing|see) you (?:again|next time|back|at your)",
      "welcome back",
      "(?:as|being) (?:our|a|one of our) (?:\\w+ )?patients?",
      "(?:our|a) (?:new|longtime|long-time|loyal|valued|returning|regular) (?:patient|client)s?",
      "you(?:'re| are|'ve been| have been| were) (?:a |our |one of our )?(?:\\w+ )?patients?",
      "(?:we|i) (?:saw|treated|examined|have seen|helped) you",
      "(?:you|you've|you have) (?:been )?(?:seen|treated) (?:by|here|with)",
    ]),
  ],
};

const healthTreatment: WordRule = {
  id: "health-treatment",
  group: "health",
  severity: "block",
  message:
    "Leave out treatments and health details, even ones the reviewer mentioned. Naming them can reveal patient details.",
  patterns: [
    terms([
      // dental
      "cleanings?",
      "deep cleaning",
      "fillings?",
      "crowns?",
      "root canals?",
      "extractions?",
      "(?:tooth|teeth) (?:pulled|removal|removed|extraction)",
      "implants?",
      "braces",
      "invisalign",
      "aligners?",
      "retainers?",
      "whitening",
      "veneers?",
      "cavit(?:y|ies)",
      "fluoride",
      "sealants?",
      "scaling",
      "gum disease",
      "gingivitis",
      "periodontal",
      "wisdom (?:teeth|tooth)",
      "dentures?",
      "orthodontics?",
      "orthodontic",
      "oral surgery",
      "molars?",
      // medical
      "x-rays?",
      "xrays?",
      "anesthesia",
      "anaesthesia",
      "sedation",
      "sedated",
      "numbing",
      "novocaine",
      "surgery",
      "surgeries",
      "surgical",
      "diagnosis",
      "diagnosed",
      "prescriptions?",
      "prescribed",
      "medications?",
      "meds",
      "dosage",
      "blood (?:work|tests?|draws?|pressure|sugar)",
      "bloodwork",
      "lab (?:results?|work|tests?)",
      "test results?",
      "biops(?:y|ies)",
      "mammograms?",
      "mri",
      "ct scans?",
      "ultrasounds?",
      "vaccines?",
      "vaccinations?",
      "vaccinated",
      "shots",
      "flu shots?",
      "boosters?",
      "injections?",
      "physical therapy",
      "therapy",
      "stitches",
      "fractures?",
      "fractured",
      "broken (?:arm|leg|bone|wrist|ankle|foot|hand|nose|rib)",
      "pregnan(?:cy|t)",
      "prenatal",
      "illness",
      "diseases?",
      "infections?",
      "cancer",
      "chemo(?:therapy)?",
      "diabetes",
      "diabetic",
      "asthma",
      "allerg(?:y|ies)",
      "depression",
      "anxiety",
      "symptoms?",
      "mental health",
      "rehab",
      "physicals",
      "(?:annual |yearly )?physical exams?",
      "annual physical",
      // vet
      "spay(?:ed|ing)?",
      "neuter(?:ed|ing)?",
      "microchip(?:ped)?",
      "heartworm",
      "fleas?",
      "euthanasia",
      "euthanized",
      "put (?:down|to sleep)",
      "rabies",
      "parvo",
      "deworm(?:ing)?",
    ]),
  ],
};

const healthBilling: WordRule = {
  id: "health-billing",
  group: "health",
  severity: "block",
  message:
    "Leave out bills, payments and insurance. Even a general mention can reveal patient details.",
  patterns: [
    /\$\s?\d/g,
    terms([
      "insurance",
      "insured",
      "insurers?",
      "(?:in|out of) network",
      "coverage",
      "covered by",
      "claims?",
      "co(?:-|\\s)?pays?",
      "deductibles?",
      "bills?",
      "billed",
      "billing",
      "invoices?",
      "balances?",
      "payments?",
      "pay(?:ing)? for",
      "charges?",
      "charged",
      "statements?",
      "out of pocket",
      "medicare",
      "medicaid",
      "hsa",
      "fsa",
      "financing",
      "payment plans?",
      "refunds?",
      "refunded",
      "costs?",
      "prices?",
      "priced",
      "estimates?",
      "collections",
      "delta dental",
      "aetna",
      "cigna",
      "metlife",
      "humana",
      "blue cross",
      "bcbs",
      "united ?healthcare",
    ]),
  ],
};

/** Titles followed by a capitalized name, e.g. "Dr. Patel". Case matters here. */
const healthStaffNames: WordRule = {
  id: "staff-names",
  group: "health",
  severity: "warn",
  message:
    "Naming a team member can show this person came in. Think about leaving names out.",
  patterns: [
    /\b(?:Dr|DR|dr)\.?\s+[A-Z][a-zA-Z'-]+/g,
    /\b(?:[Dd]octor|[Hh]ygienist|[Nn]urse|[Tt]ech|[Tt]echnician|[Vv]et tech|NP|PA)\s+[A-Z][a-zA-Z'-]+/g,
  ],
};

// ---------------------------------------------------------------- professional: law, accounting

const professionalMatter: WordRule = {
  id: "professional-matter",
  group: "professional",
  severity: "block",
  message:
    "Leave out anything about a case or the work you did for this person. Even confirming they're a client can reveal private details.",
  patterns: [
    terms([
      "your (?:recent |last |first |next )?(?:case|cases|matter|matters|file|files|claim|claims|lawsuit|suit|settlement|trial|hearing|divorce|custody|estate|will|trust|bankruptcy|immigration|visa|green card|petition|appeal|contract|contracts|taxes|tax return|tax returns|returns?|refund|audit|books|bookkeeping|payroll|filings?|extension|accounts?|paperwork|documents|consultations?|consults?|representation|attorney|lawyer|accountant|cpa|meetings?|appointments?|situation|business)",
      "(?:as|being) (?:our|a|one of our) (?:\\w+ )?clients?",
      "(?:our|a) (?:new|longtime|long-time|loyal|valued|former|returning|regular) clients?",
      "you(?:'re| are|'ve been| have been| were) (?:a |our |one of our )?(?:\\w+ )?clients?",
      "(?:we|i) (?:represented|helped|advised|defended|filed for|worked for|worked with) you",
      "(?:thanks|thank you) for (?:choosing|trusting|hiring|retaining|letting us|allowing us|coming|visiting)",
      "(?:working|worked) (?:with|for) you",
      "settlements?",
      "settled",
      "verdict",
      "lawsuits?",
      "litigation",
      "(?:won|win|winning|lost|losing) (?:the |your |this )?case",
      "court(?:room)?",
      "judge",
      "jury",
      "trial",
      "deposition",
      "plea",
      "dui",
      "dwi",
      "divorce",
      "custody",
      "bankruptcy",
      "chapter (?:7|11|13)",
      "probate",
      "personal injury",
      "accident",
      "injur(?:y|ies|ed)",
      "arrest(?:ed)?",
      "criminal",
      "convicted",
      "acquitted",
      "dismissed",
      "irs",
      "tax returns?",
      "audits?",
      "audited",
      "deductions?",
      "w-?2s?",
      "1099s?",
      "liens?",
      "garnish(?:ed|ment)?",
      "penalt(?:y|ies)",
      "back taxes",
    ]),
  ],
};

const professionalFees: WordRule = {
  id: "professional-fees",
  group: "professional",
  severity: "block",
  message: "Leave out fees and billing. Talking about what someone paid can reveal private details.",
  patterns: [
    /\$\s?\d/g,
    terms([
      "fees?",
      "retainers?",
      "billing",
      "bills?",
      "billed",
      "invoices?",
      "hourly",
      "rates?",
      "charged",
      "payments?",
      "pay(?:ing)? for",
      "costs?",
      "prices?",
      "priced",
      "pricing",
      "quotes?",
      "quoted",
      "estimates?",
      "contingency",
      "refunds?",
      "refunded",
      "balances?",
      "owed",
      "affordable",
      "expensive",
      "cheap",
    ]),
  ],
};

export const WORD_RULES: WordRule[] = [
  promotions,
  reviewIncentives,
  arguing,
  healthVisit,
  healthTreatment,
  healthBilling,
  healthStaffNames,
  professionalMatter,
  professionalFees,
];
