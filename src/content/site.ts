/**
 * Public-site copy, taken from the reference design. Text in [square brackets] is a placeholder
 * awaiting partner confirmation (docs/ADFP-Partner-Information-Request.docx); do not remove the
 * brackets until the partner has answered.
 */

export const FAQ: { q: string; a: string }[] = [
  {
    q: "Who can apply?",
    a: "Working Nigerians in every sector: small business owners, creators, gig workers, company staff, teachers, health workers, university staff and public servants. The eligibility check tells you in about two minutes whether your employer or sector is open yet.",
  },
  {
    q: "How do repayments work?",
    a: "You repay a fixed monthly amount. Small businesses and self-employed applicants repay by LOTUS Bank direct debit. Salaried applicants repay through a small deduction from their salary, set up with their employer, HR app, bursary or IPPIS.",
  },
  {
    q: "What comes with my device?",
    a: "Every device comes with a T2 SIM and data bundle, set-up by IET and a 1-year local warranty. [Confirm bundle size and warranty terms.]",
  },
  {
    q: "Is my data safe?",
    a: "We only collect what we need to check eligibility and pass your application to LOTUS Bank, with your consent. Bank and identity details are entered on LOTUS Bank’s own secure page, not on this site.",
  },
  {
    q: "Do I need collateral or a guarantor?",
    a: "No. LOTUS Bank makes its decision from your application and repayment route. [Confirm with LOTUS Bank.]",
  },
  {
    q: "What if I leave my job?",
    a: "Your device is still yours. LOTUS Bank will agree another way to pay what is left, such as direct debit. [Confirm wording with LOTUS Bank.]",
  },
  {
    q: "How long does delivery take?",
    a: "Usually 3 to 5 working days after approval, or you can collect from a T2 shop or LOTUS Bank branch. [Confirm delivery times.]",
  },
  {
    q: "Can I pay off early?",
    a: "Yes. You can clear the balance at any time from your account. [Confirm early repayment terms with LOTUS Bank.]",
  },
];

export const HOME_STEPS = [
  { n: "01", title: "Check eligibility", body: "Answer four questions about how you earn and where you work.", note: "About 2 minutes", bg: "#EFEBFF", fg: "#22128C" },
  { n: "02", title: "Pick your device", body: "Choose a smartphone, tablet or laptop and see your monthly amount upfront.", note: "Prices shown before you apply", bg: "#FFEDE3", fg: "#C2410C" },
  { n: "03", title: "Get approved by LOTUS Bank", body: "We confirm your details by phone and send your application to LOTUS Bank. No collateral or guarantor needed.", note: "Quick credit decision", bg: "#E3F6F4", fg: "#0B6466" },
  { n: "04", title: "Collect it, connected", body: "Delivered or picked up nearby, set up by IET with a T2 SIM and data inside.", note: "Ready to use on day one", bg: "#FFF1D6", fg: "#9A5B00" },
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
      "Supplies quality, locally built devices matched to how you work, and sets each one up before it reaches you.",
    points: ["Laptops, tablets and phones at fair prices", "Set-up, delivery and a 1-year local warranty", "Support and repairs from a local team"],
  },
  {
    name: "LOTUS Bank",
    role: "The financing",
    color: "#0B6466",
    tint: "#E3F6F4",
    summary:
      "Pays for your device upfront so you can own it now and spread the cost into fixed monthly payments.",
    points: ["Quick credit decisions, no collateral", "Repay from salary or by direct debit", "Branches and digital banking to help you apply"],
  },
  {
    name: "T2 Mobile",
    role: "The connection",
    color: "#C2410C",
    tint: "#FFEDE3",
    summary: "Connects every device with a SIM and data, so it works the day you collect it.",
    points: ["A T2 SIM and data bundle with every device", "Shops and agents where you can sign up", "SMS and USSD updates on your application"],
  },
];

export const HOW_IT_WORKS = [
  { n: "1", title: "Check eligibility", who: "ADFP", color: "#22128C", tint: "#EFEBFF", body: "Answer four questions about how you earn, where you work, how you’d like to repay and your state. No ID or bank details yet." },
  { n: "2", title: "Choose your device", who: "Imperial EdTech", color: "#C8102E", tint: "#FDE8EC", body: "Compare smartphones, tablets and laptops by monthly price. Every device includes a T2 SIM with data and a 1-year warranty." },
  { n: "3", title: "Apply and verify", who: "ADFP", color: "#22128C", tint: "#EFEBFF", body: "Give your details, confirm your phone number by SMS and choose how you’ll repay: salary deduction or direct debit." },
  { n: "4", title: "LOTUS Bank decides", who: "LOTUS Bank", color: "#0B6466", tint: "#E3F6F4", body: "Continue to LOTUS Bank’s secure site to confirm your BVN, ID and repayment account. Most decisions are quick." },
  { n: "5", title: "Set up and connected", who: "IET and T2 Mobile", color: "#C2410C", tint: "#FFEDE3", body: "IET installs Windows updates and your apps, registers your warranty, and T2 activates your SIM and data." },
  { n: "6", title: "Delivered or collected", who: "Imperial EdTech", color: "#9A5B00", tint: "#FFF1D6", body: "Get it delivered, or collect it from a T2 shop or LOTUS Bank branch. Track every step from your account." },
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
