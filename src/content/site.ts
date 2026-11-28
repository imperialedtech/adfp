/**
 * Public-site copy, taken from the reference design. Text in [square brackets] is a placeholder
 * awaiting partner confirmation (docs/ADFP-Partner-Information-Request.docx); do not remove the
 * brackets until the partner has answered.
 */

export const FAQ: { q: string; a: string }[] = [
  {
    q: "Who can apply?",
    a: "Working Nigerians in every sector. The eligibility check tells you in two minutes.",
  },
  {
    q: "How do repayments work?",
    a: "A fixed amount each month. Self-employed people pay by direct debit. Salaried people repay through salary deduction.",
  },
  {
    q: "What comes with my device?",
    a: "A T2 SIM and data, set-up by IET, and a 1-year warranty. [Confirm bundle size and warranty terms.]",
  },
  {
    q: "Is my data safe?",
    a: "We collect only what we need, with your consent. We never store your BVN, ID or bank details.",
  },
  {
    q: "Do I need collateral or a guarantor?",
    a: "No. LOTUS Bank makes its decision from your application and repayment route. [Confirm with LOTUS Bank.]",
  },
  {
    q: "What if I leave my job?",
    a: "The device stays yours. LOTUS Bank agrees another way to pay, such as direct debit. [Confirm wording with LOTUS Bank.]",
  },
  {
    q: "How long does delivery take?",
    a: "Usually 3 to 5 working days after approval, or collect from a T2 shop or LOTUS branch. [Confirm delivery times.]",
  },
  {
    q: "Can I pay off early?",
    a: "Yes, at any time. [Confirm early repayment terms with LOTUS Bank.]",
  },
];

export const HOME_STEPS = [
  { n: "01", title: "Check eligibility", body: "Four quick questions.", note: "2 minutes", bg: "#EFEBFF", fg: "#22128C" },
  { n: "02", title: "Pick your device", body: "See your monthly price upfront.", note: "Prices shown first", bg: "#FFEDE3", fg: "#C2410C" },
  { n: "03", title: "Get approved", body: "We confirm by phone. LOTUS Bank decides.", note: "No collateral", bg: "#E3F6F4", fg: "#0B6466" },
  { n: "04", title: "Collect it, connected", body: "Delivered or collected, with SIM and data inside.", note: "Ready on day one", bg: "#FFF1D6", fg: "#9A5B00" },
];

export const SECTORS: { label: string; bg: string; fg: string }[] = [
  { label: "SMEs and traders", bg: "#FFEDE3", fg: "#9A3412" },
  { label: "Creators and freelancers", bg: "#FFF1D6", fg: "#7A4A00" },
  { label: "Riders and drivers", bg: "#E6F2FB", fg: "#1D4F7A" },
  { label: "Factory workers and artisans", bg: "#FDE8EC", fg: "#9F1239" },
  { label: "Office and company staff", bg: "#EFEBFF", fg: "#22128C" },
  { label: "Health workers", bg: "#E3F6F4", fg: "#0B6466" },
  { label: "Teachers", bg: "#E9F6E5", fg: "#2F6B1F" },
  { label: "University staff", bg: "#F3E8FB", fg: "#6B2A86" },
  { label: "Public servants", bg: "#F1F0F5", fg: "#3A3553" },
];

export const PARTNERS = [
  {
    name: "Imperial EdTech",
    role: "The devices",
    color: "#C8102E",
    tint: "#FDE8EC",
    summary:
      "Supplies and sets up your device.",
    points: ["Laptops, tablets and phones", "Delivery and 1-year warranty", "Local support and repairs"],
  },
  {
    name: "LOTUS Bank",
    role: "The financing",
    color: "#0B6466",
    tint: "#E3F6F4",
    summary:
      "Pays upfront. You repay monthly.",
    points: ["No collateral", "Repay by salary or direct debit", "Branches to help you apply"],
  },
  {
    name: "T2 Mobile",
    role: "The connection",
    color: "#C2410C",
    tint: "#FFEDE3",
    summary: "Puts a SIM and data in every device.",
    points: ["SIM and data included", "Shops and agents to help you", "Updates on your application"],
  },
];

export const HOW_IT_WORKS = [
  { n: "1", title: "Check eligibility", who: "ADFP", color: "#22128C", tint: "#EFEBFF", body: "Four questions. No ID or bank details yet." },
  { n: "2", title: "Choose your device", who: "Imperial EdTech", color: "#C8102E", tint: "#FDE8EC", body: "Compare by monthly price. SIM, data and warranty included." },
  { n: "3", title: "Apply", who: "ADFP", color: "#22128C", tint: "#EFEBFF", body: "Share your details and choose how to repay. We call to confirm." },
  { n: "4", title: "LOTUS Bank decides", who: "LOTUS Bank", color: "#0B6466", tint: "#E3F6F4", body: "LOTUS Bank checks your application and asks for your BVN, ID and repayment account." },
  { n: "5", title: "Set up and connected", who: "IET and T2 Mobile", color: "#C2410C", tint: "#FFEDE3", body: "IET sets up your device. T2 activates your SIM and data." },
  { n: "6", title: "Delivered or collected", who: "Imperial EdTech", color: "#9A5B00", tint: "#FFF1D6", body: "Delivered, or collect from a T2 shop or LOTUS branch. Track it online." },
];

export const LEGAL = {
  privacy: [
    "[Full privacy notice to be provided by the partners’ data protection officers.]",
    "What we collect: your answers to the eligibility check, your contact details, employment or business details and the device you choose.",
    "What we don’t collect: your BVN, ID numbers and bank details are entered on LOTUS Bank’s own pages and are not stored by ADFP.",
    "Who we share with: LOTUS Bank, to assess your application; T2 Mobile, to activate your SIM; Imperial EdTech, to set up and deliver your device. Only with your consent.",
  ],
  terms: [
    "[Terms to be provided by the partners’ legal teams. Credit terms are set by LOTUS Bank in your financing agreement.]",
  ],
};
