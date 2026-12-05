import type { Metadata } from "next";
import localFont from "next/font/local";
import Script from "next/script";
import "./globals.css";
import { WorkspaceShell } from "../components/WorkspaceShell";
import { DraftTransferProvider } from "../components/DraftTransfer";
import { WORKSPACE_THEME_BOOTSTRAP } from "../lib/workspace-theme";

const anuphan = localFont({
  src: "./fonts/Anuphan-Variable.ttf",
  variable: "--font-anuphan",
  display: "swap",
  weight: "100 700",
});

export const metadata: Metadata = {
  title: "PRONEXIA — Retail Decision Intelligence",
  description: "พื้นที่ตัดสินใจด้านราคาและกำไรสำหรับธุรกิจค้าปลีก",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="th" className={anuphan.variable}>
      <body className="min-h-screen bg-[var(--px-canvas)] antialiased">
        <Script
          id="pronexia-workspace-theme-bootstrap"
          strategy="beforeInteractive"
          dangerouslySetInnerHTML={{ __html: WORKSPACE_THEME_BOOTSTRAP }}
        />
        <DraftTransferProvider>
          <WorkspaceShell>{children}</WorkspaceShell>
        </DraftTransferProvider>
      </body>
    </html>
  );
}
