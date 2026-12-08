import type { FieldId, ProjectType } from "./types";

export const FIELD_LABELS: Record<FieldId, string> = {
  deliverables: "Deliverables",
  features: "Features",
  pages: "Pages / screens",
  platform: "Platform",
  deadline: "Deadline",
  budget: "Budget",
  content: "Content provider",
  design: "Design direction",
  doneCriteria: "Definition of done",
  hosting: "Hosting / launch",
  audience: "Target users",
};

/** Lower number = blocks the work more, so it is asked first. */
export const FIELD_PRIORITY: Record<FieldId, number> = {
  deliverables: 1,
  features: 2,
  deadline: 3,
  budget: 4,
  pages: 5,
  platform: 5,
  content: 6,
  doneCriteria: 7,
  audience: 8,
  design: 9,
  hosting: 10,
};

export const MISSING_QUESTIONS: Record<FieldId, { question: string; why: string }> = {
  deliverables: { question: "What exactly should be delivered at the end (for example: website, app, design files, source code)?", why: "Nothing can be planned or priced without the deliverable." },
  features: { question: "Which features must be included in the first version? Please list them.", why: "Features decide most of the effort and price." },
  pages: { question: "How many pages or screens do you need, and what are they (for example Home, About, Services, Contact)?", why: "Page count drives design and build time." },
  platform: { question: "Should the app work on Android, iPhone, or both? Do you also need a web version?", why: "Each platform changes cost and timeline." },
  deadline: { question: "By what date do you need this live?", why: "The plan and price depend on the date." },
  budget: { question: "What budget range do you have for this project?", why: "Scope must fit the budget before work starts." },
  content: { question: "Who will provide the text, photos and logo: you, or should we create them?", why: "Missing content is the most common cause of delay." },
  design: { question: "Do you have brand colours, a logo, or reference designs you like?", why: "Without references, the design is a guess." },
  doneCriteria: { question: "How will we agree the work is finished? How many revision rounds are included?", why: "Without this, the project has no clear end." },
  hosting: { question: "Do you already have a domain and hosting (or Play Store / App Store accounts), or should we set them up?", why: "Launch steps and their costs need an owner." },
  audience: { question: "Who are the main users of this product?", why: "Users shape the design and features." },
};

/** Decisions every brief of this type must settle. */
export const CHECKLISTS: Record<ProjectType, FieldId[]> = {
  website: ["deliverables", "features", "pages", "deadline", "budget", "content", "design", "doneCriteria", "hosting"],
  mobileApp: ["deliverables", "features", "platform", "deadline", "budget", "content", "design", "doneCriteria", "hosting"],
  design: ["deliverables", "features", "deadline", "budget", "content", "design", "doneCriteria"],
  software: ["deliverables", "features", "platform", "deadline", "budget", "doneCriteria", "audience"],
};

export const PROJECT_TYPE_LABELS: Record<ProjectType, string> = {
  website: "Website",
  mobileApp: "Mobile app",
  design: "Design / branding",
  software: "Software (general)",
};
