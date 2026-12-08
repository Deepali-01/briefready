import type { FieldId } from "../lib/types";

export interface Sample {
  id: string;
  text: string;
  vague?: string[];
  missing?: FieldId[];
  confirmed?: FieldId[];
}

/** Hand-written sample requests in the style freelancers receive. Expected labels written by hand. */
export const SAMPLES: Sample[] = [
  { id: "ps-example", text: "Build a modern website quickly", vague: ["modern", "quickly"], missing: ["pages", "content", "budget", "doneCriteria", "features"], confirmed: ["deliverables"] },
  { id: "bakery-hinglish", text: "Hi, need a website for my bakery with online ordering. Should look modern. Need it ASAP, launching before 15 Jan. Bhai, budget thoda kam hai.", vague: ["modern", "ASAP", "budget thoda kam"], missing: ["pages", "content", "doneCriteria"], confirmed: ["deliverables", "features", "deadline"] },
  { id: "gym-app", text: "We want an Android and iOS app for our gym like Instagram, with login, payments and push notifications. Budget is Rs 80,000. I will provide the logo and photos. Deadline in 6 weeks.", vague: ["like Instagram"], missing: ["doneCriteria"], confirmed: ["platform", "budget", "deadline", "content", "features"] },
  { id: "ca-logo", text: "Need a logo and visiting cards for my CA firm. Something professional and clean, blue and white colours. 2 rounds of revisions. Can you share by next week?", vague: ["professional", "clean"], missing: ["budget"], confirmed: ["deliverables", "design", "doneCriteria", "deadline"] },
  { id: "clinic", text: "Dr. Mehta here. Want a simple website for my clinic with appointment booking and google map. 5 pages. We have photos ready.", vague: ["simple"], missing: ["deadline", "budget", "doneCriteria"], confirmed: ["pages", "features", "content"] },
  { id: "ecom-like-amazon", text: "I need an ecommerce website like Amazon for selling sarees. Should be user friendly and fast. Payment gateway needed.", vague: ["like Amazon", "user friendly", "fast"], missing: ["deadline", "budget", "content", "pages"], confirmed: ["features"] },
  { id: "school-app", text: "Our school needs an app for parents for attendance and notifications, etc. Android only. Budget 1.5 lakh.", vague: ["etc"], missing: ["deadline", "doneCriteria"], confirmed: ["platform", "budget", "features"] },
  { id: "landing", text: "Make me a landing page for my coaching classes, good looking, by 20 December. You write the content.", vague: ["good"], missing: ["budget"], confirmed: ["deliverables", "deadline", "content"] },
  { id: "restaurant", text: "Restaurant website needed with menu, gallery and contact form. Home, About, Menu and Contact pages. Budget ₹25,000. Deadline in 3 weeks.", missing: ["doneCriteria", "content"], confirmed: ["features", "pages", "budget", "deadline"] },
  { id: "startup-vague", text: "We are a startup and need a complete platform, scalable and secure, with all the features. ASAP please.", vague: ["scalable", "all the features", "ASAP"], missing: ["budget"] },
  { id: "portfolio", text: "Need a personal portfolio website, minimal design, 3 pages, I will provide the text and images. Domain I already have.", vague: ["minimal"], missing: ["deadline", "budget"], confirmed: ["pages", "content", "hosting"] },
  { id: "poster", text: "Diwali poster and 5 instagram posts for my sweet shop, attractive design, jaldi chahiye.", vague: ["attractive", "jaldi"], missing: ["budget", "doneCriteria"], confirmed: ["deliverables"] },
  { id: "inventory", text: "Need software to manage inventory and invoices for my shop, used by staff. Desktop app preferred. Budget 50k.", missing: ["deadline", "doneCriteria"], confirmed: ["features", "budget", "platform"] },
  { id: "food-delivery", text: "Build an app similar to Zomato for our city, with order tracking and reviews. Both platforms. Launch by end of March.", vague: ["similar to Zomato"], missing: ["budget", "doneCriteria"], confirmed: ["features", "platform", "deadline"] },
  { id: "redesign", text: "Redesign our company website, make it more professional. We have brand guidelines. Within 2 weeks if possible.", vague: ["professional"], missing: ["budget", "pages"], confirmed: ["design", "deadline"] },
  { id: "one-liner-app", text: "need an app", missing: ["features", "platform", "deadline", "budget", "doneCriteria"], confirmed: ["deliverables"] },
  { id: "ngo", text: "NGO website with donation payments and blog. Few pages. Volunteers will write the content. Budget is low.", vague: ["Few pages", "low budget"].slice(0, 1), missing: ["deadline", "doneCriteria"], confirmed: ["features"] },
  { id: "tutor", text: "Website for home tutors with login for students and teachers, search and ratings. Budget $800. Done when it is live on our domain.", missing: ["deadline", "content"], confirmed: ["features", "budget", "doneCriteria"] },
  { id: "salon", text: "Need a website for my salon with booking. Make it modern. Budget around 20k.", vague: ["modern"], missing: ["deadline", "pages", "content"], confirmed: ["features", "budget"] },
  { id: "contact-pii", text: "Call me on 9876543210 or mail raj@shop.in. Need a basic website for my hardware shop by 10/01/2027.", vague: ["basic"], missing: ["budget", "pages"], confirmed: ["deliverables", "deadline"] },
];
