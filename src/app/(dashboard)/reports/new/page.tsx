import React from 'react';
import { prisma } from '@/lib/prisma';
import { redirect } from 'next/navigation';
import ReportFormClient from './ReportFormClient';

interface PageProps {
  searchParams: Promise<{
    patientId?: string;
    reportId?: string;
  }>;
}

export const dynamic = 'force-dynamic';

export default async function NewReportPage({ searchParams }: PageProps) {
  const resolvedSearchParams = await searchParams;
  const patientId = resolvedSearchParams.patientId;
  const reportId = resolvedSearchParams.reportId;

  if (!patientId) {
    redirect('/patients');
  }

  // 1. Fetch patient
  const patient = await prisma.patient.findUnique({
    where: { id: patientId },
  });

  if (!patient) {
    redirect('/patients');
  }

  // 2. Fetch all test templates and their parameters
  const testTemplates = await prisma.test.findMany({
    include: {
      parameters: {
        orderBy: {
          createdAt: 'asc',
        },
      },
    },
    orderBy: {
      name: 'asc',
    },
  });

  // 3. Fetch report details if reportId is provided
  let report = null;
  if (reportId) {
    report = await prisma.report.findUnique({
      where: { id: reportId },
      include: {
        results: true,
      },
    });
  }

  return (
    <ReportFormClient 
      patient={patient} 
      testTemplates={testTemplates} 
      report={report}
    />
  );
}
