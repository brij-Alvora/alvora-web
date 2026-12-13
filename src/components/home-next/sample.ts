export const PROJECT_NAME = "AI Resume Analyzer";

export const PROJECT_LINE =
  "Scores a résumé against a role and explains the fit.";

export const ACTIVITY = [
  {
    kind: "Trust Anchor",
    name: "CRM Workflow Agent",
    event: "Trust Anchor issued",
    when: "12 minutes ago",
  },
  {
    kind: "Mentor",
    name: "Research Assistant",
    event: "Mentor feedback added",
    when: "28 minutes ago",
  },
  {
    kind: "Recommendations",
    name: "Invoice Extractor",
    event: "Recommendations applied",
    when: "41 minutes ago",
  },
  {
    kind: "Validation",
    name: "Voice Interview Coach",
    event: "Validation requested",
    when: "1 hour ago",
  },
  {
    kind: "Trust Anchor",
    name: "Support Macro Agent",
    event: "Trust Anchor issued",
    when: "2 hours ago",
  },
  {
    kind: "Mentor",
    name: "Onboarding Copilot",
    event: "Mentor feedback added",
    when: "3 hours ago",
  },
  {
    kind: "Recommendations",
    name: "Hiring Screen Agent",
    event: "Recommendations applied",
    when: "4 hours ago",
  },
  {
    kind: "Validation",
    name: "Policy RAG Assistant",
    event: "Validation requested",
    when: "5 hours ago",
  },
] as const;

export const VOICES = [
  { who: "Friends say", line: "Looks good." },
  { who: "Builders say", line: "This needs work." },
  { who: "Mentors say", line: "Here's why." },
  { who: "Trust Anchors show", line: "What was actually reviewed." },
] as const;

export const EXAMPLES = [
  "Customer Support Agent",
  "RAG Knowledge Assistant",
  "Marketing Copilot",
  "MCP Tool",
] as const;

export const RAIL = [
  "Published",
  "Validation requested",
  "Builder reviews",
  "Mentor feedback",
  "Recommendations applied",
  "Trust Anchor",
] as const;

export const REVIEWS = ["The tool identified strong candidate matching."] as const;

export const DOUBT = "But would others trust it?";

export const MENTOR_NOTES = [
  "The matching appears accurate.",
  "However, a hiring manager may not understand why certain candidates were ranked higher.",
  "Trust could be improved through clearer reasoning.",
] as const;

export const RECOMMENDATIONS = ["Improve explanation transparency."] as const;

export const SCORE = {
  before: "Candidate score: 84",
  after: "Candidate score: 84",
  reasons: ["Relevant experience +32", "Skills match +28", "Certifications +24"],
} as const;

export const PULSE = [
  { value: "12", label: "Projects validated this week" },
  { value: "38", label: "Builder reviews completed" },
  { value: "7", label: "Mentor reviews added" },
  { value: "4", label: "Trust Anchors issued" },
] as const;

export const RECOGNITION = [
  {
    title: "One project",
    line: "Every trusted builder starts with one project.",
  },
  {
    title: "Validation",
    line: "Validation builds trust.",
  },
  {
    title: "Reputation",
    line: "Trust builds reputation.",
  },
  {
    title: "Mentorship",
    line: "Reputation reflects contribution. Mentor is granted recognition. The Founding Mentor Council is by invitation.",
  },
] as const;
