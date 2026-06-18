import React from 'react';
import { prisma } from '@/lib/prisma';
import ReportsListClient from './ReportsListClient';

export const dynamic = 'force-dynamic';

export default async function ReportsPage() {
  // Fetch all reports, patient details, and parameter results (grouping)
  const reports = await prisma.report.findMany({
    include: {
      patient: true,
      results: {
        select: {
          testName: true,
        },
        take: 1, // Only need the first parameter to read test name (e.g., CBC)
      },
    },
    orderBy: {
      createdAt: 'desc',
    },
  });

  return <ReportsListClient initialReports={reports} />;
}
