/** Public landing-page assistant: questions about the site and its features. */

export interface SiteAssistantTurn {
  role: "user" | "assistant";
  content: string;
}

export interface SiteAssistantRequest {
  question: string;
  history: SiteAssistantTurn[];
}

export interface SiteAssistantAnswer {
  answer: string;
  /** e.g. "gemini-3.5-flash", "groq:llama-3.3-70b-versatile" or "local-faq". */
  model: string;
}
