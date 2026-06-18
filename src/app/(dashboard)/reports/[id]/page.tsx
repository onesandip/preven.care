import React from 'react';
import { prisma } from '@/lib/prisma';
import { redirect } from 'next/navigation';
import ReportDetailsClient from './ReportDetailsClient';

interface PageProps {
  params: Promise<{
    id: string;
  }>;
}

export const dynamic = 'force-dynamic';

export default async function ReportDetailsPage({ params }: PageProps) {
  const resolvedParams = await params;
  const id = resolvedParams.id;

  if (!id) {
    redirect('/reports');
  }

  // Fetch report along with patient and results
  const report = await prisma.report.findUnique({
    where: { id },
    include: {
      patient: true,
      results: {
        orderBy: {
          createdAt: 'asc',
        },
      },
    },
  });

  if (!report) {
    redirect('/reports');
  }

  return <ReportDetailsClient report={report} />;
}
