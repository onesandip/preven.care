'use server';

import { prisma } from '@/lib/prisma';
import { revalidatePath } from 'next/cache';
import { generateAISummary } from '@/services/ai';

interface ReportResultInput {
  testName: string;
  parameterName: string;
  value: string;
  unit: string;
  normalMin: number | null;
  normalMax: number | null;
  flag: string;
}

export async function createReport(
  patientId: string,
  sampleId: string | null,
  collectionDateStr: string,
  results: ReportResultInput[]
) {
  if (!patientId) return { error: 'Patient ID is required.' };
  if (!results || results.length === 0) return { error: 'Please enter at least one parameter result.' };

  const collectionDate = collectionDateStr ? new Date(collectionDateStr) : new Date();

  try {
    const patient = await prisma.patient.findUnique({
      where: { id: patientId },
    });
    if (!patient) return { error: 'Patient details not found.' };

    const aiSummary = await generateAISummary(
      patient.name,
      patient.age,
      patient.gender,
      results
    );

    // Write Report and results in a database transaction for data integrity
    const report = await prisma.$transaction(async (tx) => {
      // 1. Create Report
      const newReport = await tx.report.create({
        data: {
          patientId,
          sampleId: sampleId && sampleId.trim() !== '' ? sampleId.trim() : null,
          collectionDate,
          aiSummary,
          status: 'DRAFT', // Initialize as DRAFT
        },
      });

      // 2. Create ReportResults linked to the Report
      for (const res of results) {
        await tx.reportResult.create({
          data: {
            reportId: newReport.id,
            testName: res.testName,
            parameterName: res.parameterName,
            value: res.value.trim(),
            unit: res.unit,
            normalMin: res.normalMin,
            normalMax: res.normalMax,
            flag: res.flag,
          },
        });
      }

      return newReport;
    });

    // Revalidate reports cache
    revalidatePath('/reports');
    revalidatePath(`/patients`);

    return { success: true, reportId: report.id };
  } catch (error) {
    console.error('Error creating report:', error);
    return { error: 'An unexpected database error occurred while saving the report.' };
  }
}

import { generateReportPDF } from '@/services/pdf';
import { uploadReportPDF } from '@/lib/supabase';
import { sendReportEmail } from '@/services/email';
import { sendWhatsAppReport } from '@/services/whatsapp';

export async function completeAndSendReport(reportId: string) {
  if (!reportId) return { error: 'Report ID is required.' };

  try {
    // 1. Fetch report details along with patient and results
    const report = await prisma.report.findUnique({
      where: { id: reportId },
      include: {
        patient: true,
        results: true,
      },
    });

    if (!report) {
      return { error: 'Diagnostic report not found.' };
    }

    if (report.results.length === 0) {
      return { error: 'Report does not contain any parameter results.' };
    }

    // 2. Generate PDF Buffer via Puppeteer service
    const pdfBuffer = await generateReportPDF({
      id: report.id,
      sampleId: report.sampleId,
      collectionDate: report.collectionDate,
      patient: report.patient,
      results: report.results,
      aiSummary: report.aiSummary,
    });

    const filename = `report_${report.sampleId || report.id.substring(0, 8)}.pdf`;

    // 3. Upload/Save PDF file (Supabase Storage with disk fallback)
    const pdfUrl = await uploadReportPDF(report.id, pdfBuffer, filename);

    // 4. Send Email if patient has an email address
    let emailSent = false;
    let emailMessage = 'No email address registered for this patient.';

    if (report.patient.email && report.patient.email.trim() !== '') {
      const emailResult = await sendReportEmail({
        to: report.patient.email,
        patientName: report.patient.name,
        pdfBuffer,
        pdfFilename: filename,
      });
      emailSent = emailResult.success;
      emailMessage = emailResult.message;
    }

    // 4.5. Send WhatsApp notification if patient has a phone number
    let whatsappSent = false;
    let whatsappMessage = '';
    if (report.patient.phone && report.patient.phone.trim() !== '') {
      const waResult = await sendWhatsAppReport({
        phone: report.patient.phone,
        patientName: report.patient.name,
        pdfUrl: pdfUrl,
        sampleId: report.sampleId || report.id.substring(0, 8).toUpperCase(),
      });
      whatsappSent = waResult.success;
      whatsappMessage = waResult.message;
    }

    // 5. Update Report Status in the Database
    const updatedStatus = emailSent ? 'SENT' : 'COMPLETED';
    await prisma.report.update({
      where: { id: reportId },
      data: {
        status: updatedStatus,
        pdfUrl: pdfUrl,
        emailSentAt: emailSent ? new Date() : null,
      },
    });

    // 6. Revalidate cache
    revalidatePath('/reports');
    revalidatePath(`/reports/${reportId}`);
    revalidatePath(`/patients`);

    let statusMsg = `Report successfully completed! ${emailMessage}`;
    if (whatsappSent) {
      statusMsg += ` WhatsApp notification dispatched successfully.`;
    }

    return { 
      success: true, 
      status: updatedStatus, 
      pdfUrl, 
      emailSent,
      whatsappSent,
      message: statusMsg 
    };
  } catch (error: any) {
    console.error('Error completing and sending report:', error);
    return { error: error.message || 'An unexpected error occurred during report automation.' };
  }
}

export async function updateReport(
  reportId: string,
  sampleId: string | null,
  collectionDateStr: string,
  results: ReportResultInput[]
) {
  if (!reportId) return { error: 'Report ID is required.' };
  if (!results || results.length === 0) return { error: 'Please enter at least one parameter result.' };

  const collectionDate = collectionDateStr ? new Date(collectionDateStr) : new Date();

  try {
    const existingReport = await prisma.report.findUnique({
      where: { id: reportId },
      include: { patient: true },
    });
    if (!existingReport) return { error: 'Report details not found.' };

    const aiSummary = await generateAISummary(
      existingReport.patient.name,
      existingReport.patient.age,
      existingReport.patient.gender,
      results
    );

    const report = await prisma.$transaction(async (tx) => {
      // 1. Update Report details
      const updatedReport = await tx.report.update({
        where: { id: reportId },
        data: {
          sampleId: sampleId && sampleId.trim() !== '' ? sampleId.trim() : null,
          collectionDate,
          aiSummary,
        },
      });

      // 2. Clear old report results
      await tx.reportResult.deleteMany({
        where: { reportId },
      });

      // 3. Create new report results
      for (const res of results) {
        await tx.reportResult.create({
          data: {
            reportId,
            testName: res.testName,
            parameterName: res.parameterName,
            value: res.value.trim(),
            unit: res.unit,
            normalMin: res.normalMin,
            normalMax: res.normalMax,
            flag: res.flag,
          },
        });
      }

      return updatedReport;
    });

    revalidatePath('/reports');
    revalidatePath(`/reports/${reportId}`);
    revalidatePath(`/patients`);

    return { success: true, reportId: report.id };
  } catch (error) {
    console.error('Error updating report:', error);
    return { error: 'An unexpected database error occurred while updating the report.' };
  }
}

export async function deleteReport(reportId: string) {
  if (!reportId) return { error: 'Report ID is required.' };

  try {
    await prisma.report.delete({
      where: { id: reportId },
    });

    revalidatePath('/reports');
    revalidatePath(`/patients`);

    return { success: true };
  } catch (error) {
    console.error('Error deleting report:', error);
    return { error: 'An unexpected database error occurred while deleting the report.' };
  }
}


