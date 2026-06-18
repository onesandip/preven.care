import React from 'react';
import { Activity } from 'lucide-react';

export default function DashboardLoading() {
  return (
    <div className="min-h-[60vh] w-full flex flex-col items-center justify-center gap-4 select-none animate-pulse">
      
      {/* Pulse Logo Accent */}
      <div className="w-14 h-14 rounded-2xl bg-slate-900 border border-slate-800 flex items-center justify-center shadow-lg">
        <Activity className="w-6 h-6 text-emerald-400 animate-pulse" />
      </div>

      {/* Loading textual description */}
      <div className="text-center space-y-1.5">
        <h3 className="text-sm font-extrabold text-white tracking-wide">Syncing LIS Node...</h3>
        <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">
          Retrieving live diagnostics feed from secure records
        </p>
      </div>

      {/* Grid skeletons */}
      <div className="w-full max-w-4xl grid grid-cols-1 md:grid-cols-3 gap-4 mt-8 opacity-45">
        <div className="h-28 bg-slate-900/40 border border-slate-900 rounded-2xl" />
        <div className="h-28 bg-slate-900/40 border border-slate-900 rounded-2xl" />
        <div className="h-28 bg-slate-900/40 border border-slate-900 rounded-2xl" />
      </div>

    </div>
  );
}
