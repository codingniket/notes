// Defines root metadata and the global application shell.
import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = { title: "Find Your Sticky Note", description: "Leave notes in places that matter." };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}
