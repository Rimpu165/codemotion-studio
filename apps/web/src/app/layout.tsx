import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "CodeMotion Studio",
  description: "Prompt-to-Creative-Coding Vertical Reel Generator",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-studio-bg text-zinc-100 antialiased">{children}</body>
    </html>
  );
}
