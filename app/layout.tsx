import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "IASP | Intelligent Autism Screening & Support Platform",
  description:
    "Caregiver-facing non-diagnostic observation records, evidence, education, and support resources."
};

export default function RootLayout({
  children
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
