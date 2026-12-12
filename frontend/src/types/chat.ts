import type { AskFredAnswer } from "@/types/transcript";

/** One turn in an AskFred conversation. */
export interface AskFredMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  /** Present on assistant messages: the grounded answer with its references. */
  answer?: AskFredAnswer;
}

/** Locally persisted AskFred conversation shown in the workspace sidebar. */
export interface StoredChat {
  id: string;
  title: string;
  pinned: boolean;
  updatedAt: string;
  messages: AskFredMessage[];
}
