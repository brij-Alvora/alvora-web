/** Beta Phase 2 contextual guidance and FAQ copy. */

import { SUPPORT_EMAIL } from "@/lib/legal/contact";

export const CREATE_PROJECT_GUIDANCE = {
  lead: "Built something with AI?",
  body: "Course projects, prototypes, experiments, agents, automations, and working demos are welcome.",
  readiness: "Your project does not need to be production-ready.",
  nextStep:
    "Publish your project, then request validation to receive structured reviews.",
} as const;

export const VALIDATION_REQUEST_GUIDANCE = {
  whoHeading: "Who reviews your project?",
  whoBody:
    "Other Alvora Builders and recognized Mentors can provide structured reviews.",
  matching: "During this beta, Alvora helps coordinate reviewer matching.",
  requestTip:
    "Your request should describe what you want reviewed and what feedback would be useful.",
} as const;

export const TRUST_ANCHOR_EXPLANATION =
  "This Trust Anchor is the public record of independent reviews on this published scope, so a reader can see what was checked and how much those reviews agree.";

export const TRUST_ANCHOR_DISCLAIMER =
  "A Trust Anchor is not a certification or a guarantee that a project is safe or ready for production.";

export const REGISTER_GUIDANCE = {
  defaultTitle: "Get your work reviewed",
  defaultDescription:
    "Confirm your email, complete your profile, then publish a project and request validation.",
  reviewerTitle: "Write reviews",
  reviewerDescription:
    "Confirm your email, complete your profile, then open reviews waiting for validation.",
  note: "Everyone starts as a Builder — publish projects, request validation, and review others.",
} as const;

export type FaqItem = {
  question: string;
  answer: string;
};

export const FAQ_ITEMS: FaqItem[] = [
  {
    question: "What is Alvora?",
    answer:
      "Alvora is an AI work validation and trust platform. Builders publish AI projects, request independent validation, receive structured reviews, and build a Trust Anchor — a public record of review evidence.",
  },
  {
    question: "Who can join?",
    answer:
      "AI course students, builders, enthusiasts, and early-stage AI product creators are welcome. Everyone begins as a Builder.",
  },
  {
    question: "What kind of AI projects can I publish?",
    answer:
      "Agents, automations, RAG applications, AI workflows, prototypes, course projects, working demos, and early-stage AI applications. Course projects, prototypes, and experiments are welcome.",
  },
  {
    question: "Does my project need to be production-ready?",
    answer:
      "No. Your project does not need to be production-ready to publish or request validation.",
  },
  {
    question: "What happens after I publish?",
    answer:
      "Publish your project, then request validation. Alvora helps coordinate reviewer matching during this beta. When reviews are complete, visible reviews form a Trust Anchor on the project.",
  },
  {
    question: "What is independent validation?",
    answer:
      "Independent validation means structured reviews from other Alvora members — not a self-score. Reviewers read your published project and your request, then write named feedback.",
  },
  {
    question: "Who reviews projects? Can Builders review each other?",
    answer:
      "Yes. Other Builders and recognized Mentors can provide structured reviews. During this beta, Alvora helps coordinate reviewer matching. Mentor reviews are not guaranteed.",
  },
  {
    question: "What is a Trust Anchor?",
    answer:
      "A Trust Anchor is the public record of independent reviews on a published project scope. It summarizes what was checked and how much those reviews agree. It is not a certification or a guarantee that a project is safe or ready for production.",
  },
  {
    question: "How is Builder different from Mentor and the Founding Mentor Council?",
    answer:
      "Everyone starts as a Builder. Mentor is granted recognition — it is not awarded automatically through reputation points. The Founding Mentor Council is invitation-only stewardship of the review standard during beta.",
  },
  {
    question: "How is Alvora different from GitHub, LinkedIn, or a project portfolio?",
    answer:
      "GitHub and portfolios show what you built. LinkedIn shows who you are. Alvora adds independent, structured review evidence — a Trust Anchor others can evaluate alongside your work.",
  },
  {
    question: "How do I get help?",
    answer: `Browse this FAQ first. If you still need help, open a ticket on Support or email ${SUPPORT_EMAIL}.`,
  },
];
