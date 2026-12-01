import { DealRoom } from '@/components/report/deal-room';

interface ReportPageProps {
  params: Promise<{ report_id: string }>;
}

export default async function ReportPage({ params }: ReportPageProps) {
  const { report_id } = await params;

  return <DealRoom reportId={report_id} />;
}
