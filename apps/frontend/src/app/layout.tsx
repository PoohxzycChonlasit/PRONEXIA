import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "PRONEXIA — Decision Studio",
  description: "Local retail decision intelligence and deterministic financial simulation",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-slate-50 text-slate-900 antialiased">
        {children}
      </body>
    </html>
  );
}
