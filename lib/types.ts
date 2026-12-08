export type Status = "confirmed" | "unclear" | "missing";

export type FieldId =
  | "deliverables"
  | "features"
  | "pages"
  | "platform"
  | "deadline"
  | "budget"
  | "content"
  | "design"
  | "doneCriteria"
  | "hosting"
  | "audience";

export type ProjectType = "website" | "mobileApp" | "design" | "software";

export interface ReviewItem {
  id: string;
  status: Status;
  field: FieldId;
  title: string;
  /** Short value for the brief. Only used for confirmed items. */
  value?: string;
  /** Exact phrase from the request (confirmed and unclear items only). */
  quote?: string;
  start?: number;
  end?: number;
  /** Why it is unclear or why it matters. */
  reason?: string;
  question?: string;
  /** Two plausible readings of a vague term. Illustrations, never facts. */
  readings?: [string, string];
  source: "rules" | "ai" | "checklist";
}

export interface BriefField {
  field: FieldId;
  label: string;
  value: string;
  confirmed: boolean;
  quotes: string[];
}

export interface ChecklistEntry {
  text: string;
  confirmed: boolean;
  quote?: string;
}

export interface Question {
  field: FieldId;
  text: string;
  priority: number;
  why: string;
}

export interface AnalysisResult {
  request: string;
  projectType: ProjectType;
  projectTypeQuote?: string;
  items: ReviewItem[];
  brief: BriefField[];
  checklist: ChecklistEntry[];
  questions: Question[];
  stats: {
    confirmed: number;
    unclear: number;
    missing: number;
    quotesChecked: number;
    quotesVerified: number;
    aiQuotesRejected: number;
  };
  mode: "ai+rules" | "rules-only";
  notice?: string;
}
