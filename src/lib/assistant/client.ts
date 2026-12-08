/**
 * Client-side glue for the portfolio assistant: the "ask" event any
 * component can fire to open the chat, and the starter questions.
 */

export const ASK_EVENT = "assistant:ask";

export type AskDetail = { question?: string };

/** Opens the assistant; with a question, sends it straight away. */
export function askAssistant(question?: string) {
  window.dispatchEvent(new CustomEvent<AskDetail>(ASK_EVENT, { detail: { question } }));
}

export const STARTERS = [
  "Has Tejas built AI agents or RAG?",
  "What does he do at Agix International?",
  "Which payment gateways has he integrated?",
  "Summarise his experience",
  "Is he open to relocation?",
  "How do I contact him?",
];
