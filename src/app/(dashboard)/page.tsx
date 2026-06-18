import React from 'react';
import { prisma } from '@/lib/prisma';
import { 
  Users, 
  FileText, 
  Clock, 
  Send, 
  Activity, 
  Plus, 
  Eye, 
  UserPlus, 
  Calendar,
  CheckCircle2
} from 'lucide-react';
import Link from 'next/link';

export const dynamic = 'force-dynamic';

export default async function DashboardPage() {
  // 1. Fetch statistics
  const totalPatients = await prisma.patient.count();
  const totalReports = await prisma.report.count();
  const pendingReports = await prisma.report.count({ where: { status: 'DRAFT' } });
  const completedReports = await prisma.report.count({ 
    where: { status: { in: ['COMPLETED', 'SENT'] } } 
  });

  // 2. Fetch recent patients
  const recentPatients = await prisma.patient.findMany({
    take: 5,
    orderBy: { createdAt: 'desc' },
    include: {
      _count: {
        select: { reports: true },
      },
    },
  });

  // 3. Fetch recent reports
  const recentReports = await prisma.report.findMany({
    take: 5,
    include: {
      patient: true,
      results: {
        select: {
          testName: true,
        },
        take: 1,
      },
    },
    orderBy: { createdAt: 'desc' },
  });

  return (
    <div className="space-y-8 select-none">
      
      {/* Welcome Banner */}
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">Overview Dashboard</h1>
        <p className="text-slate-500 text-sm mt-1">
          Real-time laboratory information system node status, patient statistics, and diagnostics flow.
        </p>
      </div>

      {/* 1. Statistics Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        
        {/* Stat: Patients */}
        <div className="bg-white border border-slate-200/80 rounded-3xl p-6 relative overflow-hidden flex flex-col justify-between shadow-sm hover:shadow-md transition-all duration-200">
          <div className="absolute top-[-30px] right-[-30px] w-24 h-24 rounded-full bg-blue-500/5 blur-xl pointer-events-none" />
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">
              Registered Patients
            </span>
            <div className="w-10 h-10 rounded-xl bg-blue-500/10 border border-blue-500/20 flex items-center justify-center text-blue-600">
              <Users className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-4">
            <h2 className="text-3xl font-extrabold text-slate-800 tracking-tight">{totalPatients}</h2>
            <p className="text-[10px] text-slate-400 font-semibold mt-1">Total unique subjects registered</p>
          </div>
        </div>

        {/* Stat: Reports */}
        <div className="bg-white border border-slate-200/80 rounded-3xl p-6 relative overflow-hidden flex flex-col justify-between shadow-sm hover:shadow-md transition-all duration-200">
          <div className="absolute top-[-30px] right-[-30px] w-24 h-24 rounded-full bg-indigo-500/5 blur-xl pointer-events-none" />
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">
              Total Diagnoses
            </span>
            <div className="w-10 h-10 rounded-xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-600">
              <FileText className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-4">
            <h2 className="text-3xl font-extrabold text-slate-800 tracking-tight">{totalReports}</h2>
            <p className="text-[10px] text-slate-400 font-semibold mt-1">Pathology reports compiled</p>
          </div>
        </div>

        {/* Stat: Pending */}
        <div className="bg-white border border-slate-200/80 rounded-3xl p-6 relative overflow-hidden flex flex-col justify-between shadow-sm hover:shadow-md transition-all duration-200">
          <div className="absolute top-[-30px] right-[-30px] w-24 h-24 rounded-full bg-amber-500/5 blur-xl pointer-events-none" />
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">
              Pending Drafts
            </span>
            <div className="w-10 h-10 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-600">
              <Clock className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-4">
            <h2 className="text-3xl font-extrabold text-slate-800 tracking-tight">{pendingReports}</h2>
            <p className="text-[10px] text-slate-400 font-semibold mt-1">Awaiting pathologist check</p>
          </div>
        </div>

        {/* Stat: Completed */}
        <div className="bg-white border border-slate-200/80 rounded-3xl p-6 relative overflow-hidden flex flex-col justify-between shadow-sm hover:shadow-md transition-all duration-200">
          <div className="absolute top-[-30px] right-[-30px] w-24 h-24 rounded-full bg-sky-500/5 blur-xl pointer-events-none" />
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">
              Released Reports
            </span>
            <div className="w-10 h-10 rounded-xl bg-sky-500/10 border border-sky-500/20 flex items-center justify-center text-sky-600">
              <CheckCircle2 className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-4">
            <h2 className="text-3xl font-extrabold text-slate-800 tracking-tight">{completedReports}</h2>
            <p className="text-[10px] text-slate-400 font-semibold mt-1">Verified and sent to patients</p>
          </div>
        </div>

      </div>

      {/* 2. Quick Action Panels */}
      <div className="bg-blue-50/40 border border-blue-100 rounded-3xl p-6 flex flex-col md:flex-row md:items-center justify-between gap-6 shadow-sm">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-blue-500/10 border border-blue-500/20 flex items-center justify-center text-blue-600 flex-shrink-0">
            <Activity className="w-6 h-6 animate-pulse" />
          </div>
          <div>
            <h3 className="font-extrabold text-slate-800 text-sm tracking-wide">Quick Admissions & Diagnoses</h3>
            <p className="text-xs text-slate-500 mt-0.5">Jump directly to admissions or create reports to fast-track lab operations.</p>
          </div>
        </div>
        
        <div className="flex items-center gap-3">
          <Link
            href="/patients"
            className="flex items-center gap-2 px-5 py-3 bg-white hover:bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-700 hover:text-slate-900 transition-all shadow-sm"
          >
            <UserPlus className="w-4 h-4 text-slate-500" />
            <span>Admit Subject</span>
          </Link>
          <Link
            href="/reports"
            className="flex items-center gap-2 px-5 py-3 bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs rounded-xl shadow-lg shadow-blue-600/15 transition-all active:scale-[0.98]"
          >
            <Plus className="w-4 h-4 stroke-[3]" />
            <span>Draft Report</span>
          </Link>
        </div>
      </div>

      {/* 3. Feeds Grid (Recent Activity Panels) */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        
        {/* Panel: Recent Patients */}
        <div className="bg-white border border-slate-200 rounded-3xl p-6 space-y-4 shadow-sm">
          <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider border-b border-slate-100 pb-3 flex items-center gap-2">
            <Users className="w-4.5 h-4.5 text-blue-600" />
            <span>Recently Admitted Patients</span>
          </h3>

          <div className="space-y-3">
            {recentPatients.length > 0 ? (
              recentPatients.map((patient) => (
                <div key={patient.id} className="flex items-center justify-between p-3.5 bg-slate-50/50 border border-slate-100 rounded-xl hover:border-slate-200 hover:bg-slate-50 transition-colors">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-lg bg-blue-500/10 border border-blue-500/20 flex items-center justify-center text-blue-600 flex-shrink-0">
                      <Users className="w-4 h-4" />
                    </div>
                    <div>
                      <h4 className="font-bold text-slate-800 text-xs tracking-wide">{patient.name}</h4>
                      <span className="text-[10px] font-semibold text-slate-500 uppercase mt-0.5 block">
                        {patient.age} Yrs / {patient.gender}
                      </span>
                    </div>
                  </div>

                  <Link
                    href={`/reports/new?patientId=${patient.id}`}
                    className="flex items-center gap-1 py-1.5 px-3 bg-blue-500/10 hover:bg-blue-500/20 border border-blue-500/20 text-blue-600 hover:text-blue-700 font-bold text-[10px] rounded-lg transition-colors"
                  >
                    <Plus className="w-3 h-3 stroke-[3]" />
                    <span>Diagnose</span>
                  </Link>
                </div>
              ))
            ) : (
              <div className="py-12 text-center text-slate-400 text-xs italic">
                No patients admitted yet.
              </div>
            )}
          </div>
        </div>

        {/* Panel: Recent Reports */}
        <div className="bg-white border border-slate-200 rounded-3xl p-6 space-y-4 shadow-sm">
          <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider border-b border-slate-100 pb-3 flex items-center gap-2">
            <FileText className="w-4.5 h-4.5 text-indigo-600" />
            <span>Recently Compiled Reports</span>
          </h3>

          <div className="space-y-3">
            {recentReports.length > 0 ? (
              recentReports.map((report) => {
                const testName = report.results[0]?.testName || 'Diagnostic Test';
                const dateStr = new Date(report.collectionDate).toLocaleDateString('en-IN', {
                  month: 'short',
                  day: 'numeric',
                });

                return (
                  <div key={report.id} className="flex items-center justify-between p-3.5 bg-slate-50/50 border border-slate-100 rounded-xl hover:border-slate-200 hover:bg-slate-50 transition-colors">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-lg bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-600 flex-shrink-0">
                        <FileText className="w-4 h-4" />
                      </div>
                      <div>
                        <h4 className="font-bold text-slate-800 text-xs tracking-wide">{report.patient.name}</h4>
                        <div className="flex items-center gap-2 mt-0.5 text-[9px] font-bold text-slate-400 uppercase">
                          <span>{testName}</span>
                          <span className="w-1 h-1 rounded-full bg-slate-300" />
                          <span className="flex items-center gap-1 text-slate-500">
                            <Calendar className="w-3 h-3" />
                            <span>{dateStr}</span>
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-3">
                      {/* Status */}
                      {report.status === 'DRAFT' && (
                        <span className="py-0.5 px-2 bg-amber-500/10 border border-amber-500/20 rounded text-[8px] font-extrabold text-amber-600 uppercase tracking-widest">
                          Draft
                        </span>
                      )}
                      {report.status === 'COMPLETED' && (
                        <span className="py-0.5 px-2 bg-indigo-500/10 border border-indigo-500/20 rounded text-[8px] font-extrabold text-indigo-600 uppercase tracking-widest">
                          Complete
                        </span>
                      )}
                      {report.status === 'SENT' && (
                        <span className="py-0.5 px-2 bg-emerald-500/10 border border-emerald-500/20 rounded text-[8px] font-extrabold text-emerald-600 uppercase tracking-widest">
                          Sent
                        </span>
                      )}

                      <Link
                        href={`/reports/${report.id}`}
                        className="p-1.5 bg-slate-100 hover:bg-slate-200 text-slate-500 hover:text-slate-700 rounded-lg transition-colors"
                      >
                        <Eye className="w-3.5 h-3.5" />
                      </Link>
                    </div>
                  </div>
                );
              })
            ) : (
              <div className="py-12 text-center text-slate-400 text-xs italic">
                No diagnostic reports compiled yet.
              </div>
            )}
          </div>
        </div>

      </div>

    </div>
  );
}
