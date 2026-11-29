"use client";

import { useParams } from "next/navigation";
import { ReportDetail } from "../../../components/ReportDetail";

export default function ReportDetailPage() {
  const { id } = useParams<{ id: string }>();
  return <ReportDetail key={id} />;
}
