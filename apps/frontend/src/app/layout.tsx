import type { Metadata } from "next";
import "./globals.css";
import { WorkspaceShell } from "../components/WorkspaceShell";
import { DraftTransferProvider } from "../components/DraftTransfer";

export const metadata: Metadata = {
  title: "PRONEXIA — Retail Decision Intelligence",
  description: "พื้นที่ตัดสินใจด้านราคาและกำไรสำหรับธุรกิจค้าปลีก",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="th">
      <body className="min-h-screen bg-[var(--px-canvas)] antialiased">
        <DraftTransferProvider>
          <WorkspaceShell>{children}</WorkspaceShell>
        </DraftTransferProvider>
      </body>
    </html>
  );
}
