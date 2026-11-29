import type { Metadata } from "next";
import "./globals.css";
import { WorkspaceShell } from "../components/WorkspaceShell";
import { DraftTransferProvider } from "../components/DraftTransfer";

export const metadata: Metadata = {
  title: "PRONEXIA — Decision Lab",
  description: "พื้นที่วิเคราะห์การเงินและจำลองทางเลือกสำหรับธุรกิจค้าปลีก",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="th">
      <body className="min-h-screen antialiased">
        <DraftTransferProvider>
          <WorkspaceShell>{children}</WorkspaceShell>
        </DraftTransferProvider>
      </body>
    </html>
  );
}
