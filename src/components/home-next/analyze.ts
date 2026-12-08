export type ProjectReading = {
  type: string;
  areas: string[];
  builders: number;
  mentors: number;
  readiness: number;
  categories: string[];
};

const SHARED = [
  "Problem fit",
  "Output reliability",
  "Recommendation trust",
  "Onboarding",
];

export function analyze(raw: string): ProjectReading | null {
  const text = raw.trim();
  if (text.length < 3) return null;
  const value = text.toLowerCase();

  let type = "AI Project";
  let areas = ["Problem fit", "Accuracy", "User experience", "Reliability"];
  let builders = 3;
  let mentors = 1;
  let readiness = 70;
  let categories = SHARED;

  if (/rag|knowledge|retrieval|vector/.test(value)) {
    type = "RAG System";
    areas = ["Source grounding", "Accuracy", "Citations", "User experience", "Reliability"];
    mentors = 2;
    readiness = 78;
    categories = ["Source grounding", "Citation quality", "Answer reliability", "Onboarding"];
  } else if (/\bmcp\b/.test(value)) {
    type = "MCP Tool";
    areas = ["One clear job", "Inputs and outputs", "Reliability", "Developer experience"];
    readiness = 73;
    categories = ["Tool scope", "Input clarity", "Failure behavior", "Caller experience"];
  } else if (/automat|workflow/.test(value)) {
    type = "Automation";
    areas = ["Trigger", "Reliability", "Failure handling", "Business value"];
    readiness = 71;
    categories = ["Trigger fit", "Repeat reliability", "Failure handling", "Business value"];
  } else if (/chatbot|chat bot/.test(value)) {
    type = "Chatbot";
    areas = ["Prompt design", "Accuracy", "Tone", "Handoff", "User experience"];
    readiness = 72;
    categories = ["Prompt design", "Answer reliability", "Handoff", "Onboarding"];
  } else if (/saas|\bapp\b|application/.test(value)) {
    type = "AI Application";
    areas = ["First-run task", "Accuracy", "User experience", "Business value"];
    builders = 4;
    readiness = 76;
    categories = ["First-run task", "Output reliability", "User experience", "Business value"];
  } else if (/research|experiment/.test(value)) {
    type = "Research Project";
    areas = ["Method", "Evidence", "Limits", "Reproducibility"];
    mentors = 2;
    readiness = 69;
    categories = ["Method", "Evidence", "Limits", "Reproducibility"];
  } else if (/agent|copilot|assistant|gpt|resume|support|marketing/.test(value)) {
    type = "AI Agent";
    areas = ["Prompt design", "Accuracy", "User experience", "Business value", "Reliability"];
    mentors = 2;
    readiness = 74;
    categories = SHARED;
  }

  return { type, areas, builders, mentors, readiness, categories };
}
