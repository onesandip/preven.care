import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { generateReportPDF } from '@/services/pdf';

interface RouteParams {
  params: Promise<{
    id: string;
  }>;
}

export async function GET(
  request: NextRequest,
  { params }: RouteParams
) {
  const { id } = await params;

  if (!id) {
    return NextResponse.json({ error: 'Report ID is required.' }, { status: 400 });
  }

  try {
    // 1. Fetch report details along with patient and parameter results
    const report = await prisma.report.findUnique({
      where: { id },
      include: {
        patient: true,
        results: true,
      },
    });

    if (!report) {
      return NextResponse.json({ error: 'Diagnostic report not found.' }, { status: 404 });
    }

    if (report.results.length === 0) {
      return NextResponse.json({ error: 'This report does not contain any parameter results yet.' }, { status: 400 });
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

    // 3. Return the compiled PDF directly as a download
    return new NextResponse(new Uint8Array(pdfBuffer), {
      status: 200,
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="report_${report.sampleId || report.id.substring(0, 8)}.pdf"`,
        'Content-Length': pdfBuffer.length.toString(),
      },
    });
  } catch (error) {
    console.error('Error generating PDF download:', error);
    return NextResponse.json(
      { error: 'A server error occurred while compiling the PDF pathology report.' },
      { status: 500 }
    );
  }
}
