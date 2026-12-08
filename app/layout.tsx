import "./globals.css";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "BriefReady: turn a client request into an evidence-locked brief",
  description: "Paste a project request. Get what is confirmed, what is unclear, what is missing, and the questions to ask.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
