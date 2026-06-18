import React from 'react';
import { prisma } from '@/lib/prisma';
import PatientListClient from './PatientListClient';

// Disable caching for this route so that patient registrations show up instantly
export const dynamic = 'force-dynamic';

export default async function PatientsPage() {
  // Fetch patients with report count from SQLite/PostgreSQL database
  const patients = await prisma.patient.findMany({
    include: {
      _count: {
        select: { reports: true },
      },
    },
    orderBy: {
      createdAt: 'desc',
    },
  });

  return <PatientListClient initialPatients={patients} />;
}
