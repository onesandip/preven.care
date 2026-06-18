'use client';

import React, { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { completeAndSendReport } from '../actions';
import { 
  FileText, 
  User, 
  Calendar, 
  Activity, 
  Download, 
  Printer, 
  Mail, 
  Send, 
  CheckCircle2, 
  AlertCircle, 
  Loader2,
  ChevronLeft,
  Clock,
  ExternalLink
} from 'lucide-react';
import Link from 'next/link';

interface ReportResult {
  id: string;
  testName: string;
  parameterName: string;
  value: string;
  unit: string;
  normalMin: number | null;
  normalMax: number | null;
  flag: string;
}

interface Patient {
  name: string;
  age: number;
  gender: string;
  phone: string;
  email: string | null;
}

interface Report {
  id: string;
  patientId: string;
  sampleId: string | null;
  collectionDate: Date;
  status: string; // DRAFT, COMPLETED, SENT
  pdfUrl: string | null;
  emailSentAt: Date | null;
  aiSummary: string | null;
  createdAt: Date;
  patient: Patient;
  results: ReportResult[];
}

interface ReportDetailsClientProps {
  report: Report;
}

export default function ReportDetailsClient({ report }: ReportDetailsClientProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const collectionDateStr = new Date(report.collectionDate).toLocaleString('en-IN', {
    dateStyle: 'medium',
    timeStyle: 'short',
  });

  const emailSentAtStr = report.emailSentAt 
    ? new Date(report.emailSentAt).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })
    : null;

  async function handleCompleteAndSend() {
    setError(null);
    setSuccessMsg(null);

    startTransition(async () => {
      const result = await completeAndSendReport(report.id);
      
      if (result?.error) {
        setError(result.error);
      } else if (result?.success) {
        setSuccessMsg(result.message);
        router.refresh();
      }
    });
  }

  function handlePrint() {
    // Open the local Puppeteer PDF API endpoint in a new tab for native printing
    window.open(`/api/reports/${report.id}/pdf`, '_blank');
  }

  return (
    <div className="space-y-6">
      
      {/* 1. Header controls */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 select-none">
        <div className="flex items-center gap-3">
          <Link
            href="/reports"
            className="p-2 bg-white hover:bg-slate-100 border border-slate-200 rounded-xl text-slate-500 hover:text-slate-800 shadow-sm cursor-pointer transition-colors"
          >
            <ChevronLeft className="w-5 h-5" />
          </Link>
          <div>
            <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight flex items-center gap-2">
              <span>Report Details</span>
              <span className="text-sm font-semibold text-slate-400">
                #{report.id.substring(0, 8).toUpperCase()}
              </span>
            </h1>
            <p className="text-slate-500 text-sm mt-0.5">
              Review diagnostic values, compile verified PDF copies, and email results.
            </p>
          </div>
        </div>

        {/* Action Panel */}
        <div className="flex items-center gap-3">
          
          {/* Action: Edit Draft values */}
          {report.status === 'DRAFT' && (
            <Link
              href={`/reports/new?patientId=${report.patientId}&reportId=${report.id}`}
              className="flex items-center gap-2 px-4 py-2.5 bg-slate-100 hover:bg-slate-200 border border-slate-200 rounded-xl text-xs font-bold text-slate-700 cursor-pointer transition-all shadow-sm animate-in fade-in duration-200"
            >
              <FileText className="w-4 h-4 text-slate-500" />
              <span>Edit Values</span>
            </Link>
          )}
          
          {/* Action: Print */}
          {(report.status === 'COMPLETED' || report.status === 'SENT') && (
            <button
              onClick={handlePrint}
              className="flex items-center gap-2 px-4 py-2.5 bg-white hover:bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-600 hover:text-slate-800 cursor-pointer transition-all shadow-sm"
            >
              <Printer className="w-4 h-4 text-slate-500" />
              <span>Print Report</span>
            </button>
          )}

          {/* Action: Download PDF */}
          {report.pdfUrl ? (
            <a
              href={report.pdfUrl.startsWith('/') ? `/api/reports/${report.id}/pdf` : report.pdfUrl}
              download
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-2 px-4 py-2.5 bg-white hover:bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-600 hover:text-slate-800 cursor-pointer transition-all shadow-sm"
            >
              <Download className="w-4 h-4 text-slate-500" />
              <span>Download PDF</span>
              {report.pdfUrl.startsWith('http') && <ExternalLink className="w-3 h-3 text-slate-400" />}
            </a>
          ) : (
            <a
              href={`/api/reports/${report.id}/pdf`}
              download
              className="flex items-center gap-2 px-4 py-2.5 bg-white hover:bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-600 hover:text-slate-800 cursor-pointer transition-all shadow-sm"
            >
              <Download className="w-4 h-4 text-slate-500" />
              <span>Download PDF</span>
            </a>
          )}

          {/* Action: Automate Report (Compile + Storage + Email + WhatsApp) */}
          {report.status === 'DRAFT' ? (
            <button
              onClick={handleCompleteAndSend}
              disabled={isPending}
              className="flex items-center gap-2 px-5 py-2.5 bg-blue-600 hover:bg-blue-500 disabled:opacity-50 active:scale-[0.98] text-white font-extrabold text-xs rounded-xl shadow-lg shadow-blue-600/15 cursor-pointer transition-all"
            >
              {isPending ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Compiling & Dispatching...</span>
                </>
              ) : (
                <>
                  <Send className="w-4 h-4" />
                  <span>Verify & Send (Email + WA)</span>
                </>
              )}
            </button>
          ) : (
            <button
              onClick={handleCompleteAndSend}
              disabled={isPending}
              className="flex items-center gap-2 px-5 py-2.5 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 active:scale-[0.98] text-white font-extrabold text-xs rounded-xl shadow-lg shadow-indigo-600/15 cursor-pointer transition-all"
            >
              {isPending ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin text-white" />
                  <span>Resending Alerts...</span>
                </>
              ) : (
                <>
                  <Send className="w-4 h-4 text-indigo-200" />
                  <span>Resend Report Alerts</span>
                </>
              )}
            </button>
          )}

        </div>
      </div>

      {/* Status Banners and Alerts */}
      <div className="space-y-3.5 select-none">
        
        {/* Error notification */}
        {error && (
          <div className="flex items-center gap-2.5 p-4 bg-red-50 border border-red-200 rounded-2xl text-red-700 text-xs font-semibold animate-shake">
            <AlertCircle className="w-4.5 h-4.5 text-red-500 flex-shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Success notification */}
        {successMsg && (
          <div className="flex items-center gap-2.5 p-4 bg-emerald-50 border border-emerald-200 rounded-2xl text-emerald-700 text-xs font-semibold">
            <CheckCircle2 className="w-4.5 h-4.5 text-emerald-500 flex-shrink-0" />
            <span>{successMsg}</span>
          </div>
        )}

        {/* Status Hub Bar */}
        <div className="bg-white border border-slate-200 rounded-2xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-sm">
          <div className="flex items-center gap-4">
            
            {/* Status Badge */}
            {report.status === 'DRAFT' && (
              <span className="flex items-center gap-1.5 py-1.5 px-3 bg-amber-50 border border-amber-200 rounded-xl text-[10px] font-extrabold text-amber-600 uppercase tracking-widest">
                <Clock className="w-3.5 h-3.5" />
                <span>Draft Status</span>
              </span>
            )}
            {report.status === 'COMPLETED' && (
              <span className="flex items-center gap-1.5 py-1.5 px-3 bg-indigo-50 border border-indigo-200 rounded-xl text-[10px] font-extrabold text-indigo-600 uppercase tracking-widest">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Completed</span>
              </span>
            )}
            {report.status === 'SENT' && (
              <span className="flex items-center gap-1.5 py-1.5 px-3 bg-emerald-50 border border-emerald-200 rounded-xl text-[10px] font-extrabold text-emerald-600 uppercase tracking-widest">
                <Send className="w-3.5 h-3.5" />
                <span>Emailed to Patient</span>
              </span>
            )}

            <div className="text-xs font-semibold text-slate-500">
              {report.status === 'DRAFT' && 'This report is in draft. Complete it to render the certified PDF and dispatch Email and WhatsApp patient notifications.'}
              {report.status === 'COMPLETED' && 'PDF successfully saved and stored, and dispatched via WhatsApp. Patient email was skipped or not configured.'}
              {report.status === 'SENT' && `Verified PDF report was compiled, archived, and successfully sent to patient via Email/WhatsApp (Email sent at ${emailSentAtStr}).`}
            </div>

          </div>
        </div>

      </div>

      {/* 2. Visual WYSIWYG Pathology Sheet Preview (Realistic White Sheet Layout) */}
      <div className="bg-white border border-slate-200 rounded-3xl p-10 max-w-4xl mx-auto shadow-sm relative overflow-hidden">
        <div className="absolute top-[-30px] right-[-30px] w-24 h-24 rounded-full bg-slate-100 blur-xl pointer-events-none" />

        {/* Pathology Report Content (WYSIWYG layout mirroring generateReportPDF) */}
        <div className="space-y-6">
          
          {/* Header Lab Letterhead */}
          <div className="border-b-2 border-slate-800 pb-5 select-none">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <h2 className="text-lg font-extrabold text-slate-900 tracking-tight">VIJAYA CLINICAL LABORATORY</h2>
                <span className="text-[9px] font-bold text-blue-600 uppercase tracking-widest block mt-0.5">
                  Precision Pathology & Diagnostic Services
                </span>
              </div>
              <div className="text-right text-[10px] text-slate-500 font-semibold leading-relaxed">
                123 Main Medical Row, Bangalore - 560001<br />
                Phone: +91 80 2345 6789 | Email: contact@vijayalab.com
              </div>
            </div>
          </div>

          {/* Demographics grid */}
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-5 select-none">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-y-4 gap-x-8 text-xs font-semibold">
              <div>
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Patient Full Name</span>
                <span className="text-sm font-bold text-slate-800 mt-1 block">{report.patient.name}</span>
              </div>
              <div>
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Age / Gender</span>
                <span className="text-sm font-bold text-slate-800 mt-1 block">{report.patient.age} Yrs / {report.patient.gender}</span>
              </div>
              <div>
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Sample ID / Barcode</span>
                <span className="text-sm font-bold text-slate-800 mt-1 block">{report.sampleId || 'N/A'}</span>
              </div>
              <div>
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Contact Phone</span>
                <span className="text-sm font-bold text-slate-800 mt-1 block">{report.patient.phone}</span>
              </div>
              <div>
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Sample Collection Date</span>
                <span className="text-sm font-bold text-slate-800 mt-1 block">{collectionDateStr}</span>
              </div>
              <div>
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Report Registered Date</span>
                <span className="text-sm font-bold text-slate-800 mt-1 block">
                  {new Date(report.createdAt).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}
                </span>
              </div>
            </div>
          </div>

          {/* AI Clinical Summary (if present) */}
          {report.aiSummary && (
            <div className="bg-blue-50/50 border border-blue-200 rounded-2xl p-4.5 select-none animate-in fade-in duration-200">
              <span className="text-[10px] font-extrabold text-blue-600 uppercase tracking-widest block mb-1">
                ✨ AI Generated Diagnostic Summary
              </span>
              <p className="text-slate-700 text-xs font-semibold leading-relaxed">
                {report.aiSummary}
              </p>
            </div>
          )}

          {/* Test Header */}
          <div className="bg-slate-900 py-2.5 px-4 text-center rounded-lg text-white font-extrabold text-xs tracking-wider uppercase select-none">
            {Array.from(new Set(report.results.map(r => r.testName))).join(' & ') || 'Diagnostic Report'}
          </div>

          {/* Results table */}
          <div className="border border-slate-200 rounded-xl overflow-hidden">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 select-none">
                  <th className="px-5 py-3 font-bold text-slate-500 uppercase tracking-wider">Parameter Name</th>
                  <th className="px-5 py-3 font-bold text-slate-500 uppercase tracking-wider">Observed Value</th>
                  <th className="px-5 py-3 font-bold text-slate-500 uppercase tracking-wider">Unit</th>
                  <th className="px-5 py-3 font-bold text-slate-500 uppercase tracking-wider">Reference Interval</th>
                  <th className="px-5 py-3 font-bold text-slate-500 uppercase tracking-wider">Flag Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {report.results.map((res) => {
                  let valueColor = 'text-slate-800';
                  let flagBadge = (
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">[ Normal ]</span>
                  );

                  if (res.flag === 'LOW') {
                    valueColor = 'text-amber-600 font-extrabold';
                    flagBadge = (
                      <span className="py-0.5 px-2 bg-amber-50 border border-amber-200 rounded text-[9px] font-extrabold text-amber-600 uppercase tracking-wider">
                        [ Low ]
                      </span>
                    );
                  } else if (res.flag === 'HIGH') {
                    valueColor = 'text-red-600 font-extrabold';
                    flagBadge = (
                      <span className="py-0.5 px-2 bg-red-50 border border-red-200 rounded text-[9px] font-extrabold text-red-600 uppercase tracking-wider">
                        [ High ]
                      </span>
                    );
                  }

                  const refStr = res.normalMin !== null && res.normalMax !== null
                    ? `${res.normalMin} - ${res.normalMax}`
                    : 'Qualitative';

                  return (
                    <tr key={res.id} className="hover:bg-slate-50/50 transition-colors">
                      <td className="px-5 py-3.5 font-bold text-slate-700">{res.parameterName}</td>
                      <td className={`px-5 py-3.5 text-sm ${valueColor}`}>{res.value}</td>
                      <td className="px-5 py-3.5 text-slate-500 font-bold">{res.unit}</td>
                      <td className="px-5 py-3.5 text-slate-500 font-semibold">{refStr}</td>
                      <td className="px-5 py-3.5">{flagBadge}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Footer Sign-off and Stamp preview */}
          <div className="pt-6 border-t border-slate-200 flex items-center justify-between select-none">
            
            {/* QR Placeholder */}
            <div className="w-16 h-16 border border-slate-300 border-dashed rounded-lg flex flex-col items-center justify-center text-[7px] text-slate-400 text-center bg-slate-50">
              <span className="font-extrabold text-slate-600 text-xs mb-0.5">QR</span>
              <span>VERIFY</span>
            </div>

            {/* Doctor Sign */}
            <div className="text-right space-y-1">
              <div className="w-36 border-t border-slate-300 ml-auto mb-1.5" />
              <h4 className="text-xs font-bold text-slate-800 leading-none">Dr. Anand K. Sharma, MD</h4>
              <span className="text-[10px] font-semibold text-slate-400 block">Consultant Pathologist</span>
              <span className="text-[9px] font-bold text-slate-500 block">Reg No. MC-129482-B</span>
            </div>

          </div>

          {/* Disclaimer */}
          <div className="pt-4 border-t border-slate-200 text-center text-[8px] text-slate-400 leading-relaxed select-none">
            <b>Medical Disclaimer:</b> This report is generated programmatically on behalf of Vijaya Clinical Laboratory.
            Please correlate observed results clinically with patient presentation. The reference intervals are provided as general benchmarks.
            To verify this report programmatically, check the QR verification code placeholder.
          </div>

        </div>

      </div>

    </div>
  );
}
