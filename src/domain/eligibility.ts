/**
 * Eligibility check: four questions, a guide result, and the repayment route they imply.
 * This is a guide, not a credit decision; LOTUS Bank makes the decision.
 * Launch states and routing are placeholders until partners confirm (items L1, A2).
 */

export const LAUNCH_STATES = ["Lagos", "FCT Abuja", "Oyo", "Ogun", "Rivers", "Kano"] as const;
export const OTHER_STATE = "Other";

export type QuestionKey = "earn" | "work" | "pay" | "state";
export type Answers = Record<QuestionKey, string>;

export type Question = {
  key: QuestionKey;
  text: string;
  caption: string;
  photo: string;
  options: { value: string; label: string }[];
};

export const QUESTIONS: Question[] = [
  {
    key: "earn",
    text: "How do you earn your income?",
    caption: "Salaried, self-employed or both. There is a repayment route for each.",
    photo: "office",
    options: [
      { value: "salary", label: "Salary from an employer" },
      { value: "business", label: "I run my own business" },
      { value: "freelance", label: "Freelance or gig work" },
      { value: "contract", label: "Contract or part-time work" },
    ],
  },
  {
    key: "work",
    text: "Where do you work?",
    caption: "Classrooms, shops, clinics, factories, offices and online.",
    photo: "teacher",
    options: [
      { value: "school", label: "School or university" },
      { value: "office", label: "Office or company" },
      { value: "health", label: "Hospital or clinic" },
      { value: "shop", label: "Shop or market" },
      { value: "factory", label: "Factory or workshop" },
      { value: "online", label: "Online or creative" },
      { value: "transport", label: "Delivery or transport" },
      { value: "public", label: "Public service" },
    ],
  },
  {
    key: "pay",
    text: "How would you like to repay?",
    caption: "You will see the exact monthly amount before you sign anything.",
    photo: "man",
    options: [
      { value: "payroll", label: "Deduction from my salary" },
      { value: "debit", label: "Direct debit from my bank account" },
      { value: "unsure", label: "I’m not sure yet" },
    ],
  },
  {
    key: "state",
    text: "Which state do you live in?",
    caption: "Devices are delivered or available for pick-up near you.",
    photo: "child",
    options: [
      ...LAUNCH_STATES.map((s) => ({ value: s, label: s })),
      { value: OTHER_STATE, label: "Another state" },
    ],
  },
];

export type EligibilityResult = "eligible" | "waitlist";
export type RepaymentRoute = "salary_deduction" | "direct_debit";

/** True when every question has an answer that is one of its listed options. */
export function isComplete(answers: Partial<Answers>): answers is Answers {
  return QUESTIONS.every((q) => q.options.some((o) => o.value === answers[q.key]));
}

export function evaluate(answers: Answers): EligibilityResult {
  return answers.state === OTHER_STATE ? "waitlist" : "eligible";
}

/** Salaried people, or anyone who chose payroll, are offered salary deduction; others direct debit. */
export function repaymentRoute(answers: Pick<Answers, "earn" | "pay">): RepaymentRoute {
  return answers.earn === "salary" || answers.pay === "payroll" ? "salary_deduction" : "direct_debit";
}

export function answerLabel(key: QuestionKey, value: string): string {
  const q = QUESTIONS.find((x) => x.key === key);
  return q?.options.find((o) => o.value === value)?.label ?? value;
}
