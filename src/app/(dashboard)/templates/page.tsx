import React from 'react';
import { prisma } from '@/lib/prisma';
import { ClipboardList, CheckCircle2, ChevronRight } from 'lucide-react';

export const dynamic = 'force-dynamic';

export default async function TemplatesPage() {
  const templates = await prisma.test.findMany({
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

  return (
    <div className="space-y-6 select-none">
      
      {/* Header */}
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight flex items-center gap-2">
          <ClipboardList className="w-6 h-6 text-blue-600" />
          <span>LIS Test Templates Reference</span>
        </h1>
        <p className="text-slate-500 text-sm mt-1">
          Review the pre-defined diagnostic test configurations, reference intervals, and dynamic parameters.
        </p>
      </div>

      {/* Grid List */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {templates.map((test) => (
          <div key={test.id} className="bg-white border border-slate-200 rounded-3xl p-6 relative overflow-hidden flex flex-col justify-between shadow-sm">
            <div className="absolute top-[-30px] right-[-30px] w-24 h-24 rounded-full bg-slate-100 blur-xl pointer-events-none" />

            <div>
              {/* Header inside card */}
              <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-4">
                <h3 className="font-extrabold text-slate-800 text-base tracking-wide flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-blue-500 shadow-sm shadow-blue-500/40" />
                  <span>{test.name}</span>
                </h3>
                <span className="text-[10px] font-extrabold text-indigo-600 uppercase tracking-widest py-1 px-2.5 bg-indigo-50 border border-indigo-100 rounded-lg">
                  {test.code}
                </span>
              </div>

              {/* Parameters List */}
              <div className="space-y-2 max-h-[300px] overflow-y-auto pr-1">
                {test.parameters.map((param) => (
                  <div key={param.id} className="flex items-center justify-between px-3.5 py-2.5 bg-slate-50 border border-slate-100/80 rounded-xl hover:border-slate-200 hover:bg-slate-50 transition-colors">
                    <div className="flex items-center gap-2 text-xs font-bold text-slate-700">
                      <ChevronRight className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" />
                      <span>{param.name}</span>
                    </div>
                    <div className="text-right text-[10px] font-semibold text-slate-500 flex items-center gap-2">
                      <span className="text-xs font-bold text-slate-500">{param.unit}</span>
                      <span className="w-1.5 h-1.5 rounded-full bg-slate-200" />
                      <span>Ref: {param.normalRangeStr || 'Qualitative'}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between text-[10px] font-bold text-slate-500">
              <span className="flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5 text-blue-500" />
                <span>Ready to use</span>
              </span>
              <span>{test.parameters.length} Active Fields</span>
            </div>

          </div>
        ))}
      </div>

    </div>
  );
}
