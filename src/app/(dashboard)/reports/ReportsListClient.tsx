'use client';

import React, { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { completeAndSendReport } from './actions';
import { 
  Search, 
  FileText, 
  User, 
  Calendar, 
  Activity, 
  Send, 
  CheckCircle2, 
  Clock, 
  Eye, 
  Download,
  ClipboardList,
  Mail,
  Loader2,
  AlertCircle
} from 'lucide-react';
import Link from 'next/link';

interface Patient {
  name: string;
  phone: string;
  email: string | null;
}

interface ReportResult {
  testName: string;
}

interface Report {
  id: string;
  sampleId: string | null;
  collectionDate: Date;
  status: string; // DRAFT, COMPLETED, SENT
  pdfUrl: string | null;
  patient: Patient;
  results: ReportResult[];
}

interface ReportsListClientProps {
  initialReports: Report[];
}

export default function ReportsListClient({ initialReports }: ReportsListClientProps) {
  const router = useRouter();
  const [searchTerm, setSearchTerm] = useState('');
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  async function handleSendEmail(reportId: string) {
    setError(null);
    setSuccessMessage(null);

    startTransition(async () => {
      const result = await completeAndSendReport(reportId);
      if (result?.error) {
        setError(result.error);
      } else if (result?.success) {
        setSuccessMessage(result.message || 'Report processed and emailed successfully!');
        router.refresh();
        setTimeout(() => setSuccessMessage(null), 5000);
      }
    });
  }

  // client-side search filter
  const filteredReports = initialReports.filter(report => 
    report.patient.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    (report.sampleId && report.sampleId.toLowerCase().includes(searchTerm.toLowerCase())) ||
    report.patient.phone.includes(searchTerm) ||
    (report.results[0]?.testName && report.results[0].testName.toLowerCase().includes(searchTerm.toLowerCase()))
  );

  return (
    <div className="space-y-6">
      
      {/* Header controls */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 select-none">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">Diagnostic Reports</h1>
          <p className="text-slate-500 text-sm mt-1">
            Search, view, print, and track email notifications for diagnostic laboratory reports.
          </p>
        </div>

        <Link
          href="/patients"
          className="flex items-center gap-2 px-5 py-3 bg-blue-600 hover:bg-blue-500 active:scale-[0.98] text-white font-bold text-sm rounded-xl shadow-lg shadow-blue-500/10 cursor-pointer transition-all"
        >
          <Eye className="w-4 h-4 stroke-[3]" />
          <span>New Report (from Registry)</span>
        </Link>
      </div>

      {/* Notifications */}
      {error && (
        <div className="flex items-center gap-2.5 p-4 bg-red-50 border border-red-200 rounded-2xl text-red-700 text-xs font-semibold animate-shake select-none animate-in fade-in slide-in-from-top-4 duration-300">
          <AlertCircle className="w-4.5 h-4.5 text-red-500 flex-shrink-0" />
          <span>{error}</span>
        </div>
      )}
      {successMessage && (
        <div className="flex items-center gap-2.5 p-4 bg-emerald-50 border border-emerald-200 rounded-2xl text-emerald-700 text-xs font-semibold select-none animate-in fade-in slide-in-from-top-4 duration-300">
          <CheckCircle2 className="w-4.5 h-4.5 text-emerald-500 flex-shrink-0" />
          <span>{successMessage}</span>
        </div>
      )}

      {/* Search Bar */}
      <div className="relative max-w-md select-none">
        <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
        <input
          type="text"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          placeholder="Search by patient name, sample ID, or test..."
          className="w-full pl-11 pr-4 py-3 bg-white border border-slate-200 rounded-xl text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 shadow-sm transition-all"
        />
      </div>

      {/* Reports Table */}
      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 select-none">
                <th className="px-6 py-4.5 text-xs font-bold text-slate-500 uppercase tracking-wider">Patient Details</th>
                <th className="px-6 py-4.5 text-xs font-bold text-slate-500 uppercase tracking-wider">Test Details</th>
                <th className="px-6 py-4.5 text-xs font-bold text-slate-500 uppercase tracking-wider">Sample ID</th>
                <th className="px-6 py-4.5 text-xs font-bold text-slate-500 uppercase tracking-wider">Collection Date</th>
                <th className="px-6 py-4.5 text-xs font-bold text-slate-500 uppercase tracking-wider">Status</th>
                <th className="px-6 py-4.5 text-xs font-bold text-slate-500 uppercase tracking-wider text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredReports.length > 0 ? (
                filteredReports.map((report) => {
                  const testName = report.results[0]?.testName || 'Diagnostic Test';
                  const dateStr = new Date(report.collectionDate).toLocaleDateString('en-IN', {
                    month: 'short',
                    day: 'numeric',
                    year: 'numeric',
                  });

                  return (
                    <tr key={report.id} className="hover:bg-slate-50/40 transition-colors">
                      
                      {/* Patient Info */}
                      <td className="px-6 py-4.5">
                        <div className="flex items-center gap-3">
                          <div className="w-8.5 h-8.5 rounded-lg bg-blue-50 border border-blue-100 flex items-center justify-center text-blue-600 flex-shrink-0">
                            <User className="w-4 h-4" />
                          </div>
                          <div>
                            <div className="font-bold text-slate-800 tracking-wide text-sm">{report.patient.name}</div>
                            <div className="text-[10px] text-slate-400 font-bold tracking-wide mt-0.5">
                              PH: {report.patient.phone}
                            </div>
                          </div>
                        </div>
                      </td>

                      {/* Test Name */}
                      <td className="px-6 py-4.5">
                        <div className="flex items-center gap-2">
                          <ClipboardList className="w-4.5 h-4.5 text-slate-400 flex-shrink-0" />
                          <span className="font-bold text-slate-600 text-xs py-1 px-2.5 bg-slate-50 border border-slate-200 rounded-lg">
                            {testName}
                          </span>
                        </div>
                      </td>

                      {/* Sample ID */}
                      <td className="px-6 py-4.5">
                        {report.sampleId ? (
                          <span className="font-semibold text-slate-700 text-xs tracking-wider">
                            {report.sampleId}
                          </span>
                        ) : (
                          <span className="text-slate-400 text-xs italic">Not Set</span>
                        )}
                      </td>

                      {/* Collection Date */}
                      <td className="px-6 py-4.5">
                        <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
                          <Calendar className="w-4 h-4 text-slate-400 flex-shrink-0" />
                          <span>{dateStr}</span>
                        </div>
                      </td>

                      {/* Status */}
                      <td className="px-6 py-4.5 select-none">
                        {report.status === 'DRAFT' && (
                          <span className="inline-flex items-center gap-1 py-1 px-2.5 bg-amber-50 border border-amber-200 rounded-lg text-[9px] font-extrabold text-amber-600 uppercase tracking-widest">
                            <Clock className="w-3 h-3" />
                            <span>Draft</span>
                          </span>
                        )}
                        {report.status === 'COMPLETED' && (
                          <span className="inline-flex items-center gap-1 py-1 px-2.5 bg-indigo-50 border border-indigo-200 rounded-lg text-[9px] font-extrabold text-indigo-600 uppercase tracking-widest">
                            <CheckCircle2 className="w-3 h-3" />
                            <span>Complete</span>
                          </span>
                        )}
                        {report.status === 'SENT' && (
                          <span className="inline-flex items-center gap-1 py-1 px-2.5 bg-emerald-50 border border-emerald-200 rounded-lg text-[9px] font-extrabold text-emerald-600 uppercase tracking-widest">
                            <Send className="w-3 h-3" />
                            <span>Emailed</span>
                          </span>
                        )}
                      </td>

                      {/* Actions */}
                      <td className="px-6 py-4.5 text-right text-sm">
                        <div className="flex items-center justify-end gap-2.5">
                          {/* Quick Action: PDF Download if ready */}
                          {report.pdfUrl && (
                            <a
                              href={report.pdfUrl.startsWith('/') ? `/api/reports/${report.id}/pdf` : report.pdfUrl}
                              download
                              target="_blank"
                              rel="noopener noreferrer"
                              className="p-2 bg-slate-100 hover:bg-slate-200 border border-slate-200 text-slate-500 rounded-xl cursor-pointer transition-all"
                              title="Download PDF"
                            >
                              <Download className="w-4.5 h-4.5" />
                            </a>
                          )}

                          <button
                            onClick={() => handleSendEmail(report.id)}
                            disabled={isPending}
                            className="flex items-center gap-1.5 py-2 px-3 bg-blue-50 border border-blue-100 text-blue-600 hover:text-blue-700 hover:bg-blue-100/60 font-bold text-xs rounded-xl cursor-pointer transition-all disabled:opacity-50"
                            title={report.status === 'DRAFT' ? "Compile report PDF and dispatch WhatsApp/Email notifications" : "Resend WhatsApp/Email report to patient"}
                          >
                            {isPending ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            ) : (
                              <Send className="w-3.5 h-3.5" />
                            )}
                            <span>
                              {report.status === 'DRAFT' ? 'Verify & Send' : report.status === 'SENT' ? 'Resend Alerts' : 'Send Report'}
                            </span>
                          </button>

                          <Link
                            href={`/reports/${report.id}`}
                            className="flex items-center gap-1 py-2 px-3 bg-indigo-50 border border-indigo-100 text-indigo-600 hover:text-indigo-700 hover:bg-indigo-100/60 font-bold text-xs rounded-xl cursor-pointer transition-all"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span>View Details</span>
                          </Link>
                        </div>
                      </td>

                    </tr>
                  );
                })
              ) : (
                <tr className="select-none">
                  <td colSpan={6} className="px-6 py-12 text-center text-slate-400 text-sm italic">
                    No diagnostic reports found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

    </div>
  );
}
