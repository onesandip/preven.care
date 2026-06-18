import React from 'react';
import Link from 'next/link';
import { getCurrentUser, logout } from '@/lib/auth';
import { redirect } from 'next/navigation';
import { 
  Activity, 
  Users, 
  FileText, 
  Settings, 
  LogOut, 
  User as UserIcon,
  ChevronRight,
  ClipboardList
} from 'lucide-react';

interface SidebarLinkProps {
  href: string;
  label: string;
  icon: React.ReactNode;
}

function SidebarLink({ href, label, icon }: SidebarLinkProps) {
  return (
    <Link
      href={href}
      className="flex items-center justify-between px-4 py-3 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800/50 group transition-all duration-200"
    >
      <div className="flex items-center gap-3.5">
        <span className="text-slate-500 group-hover:text-emerald-400 transition-colors">
          {icon}
        </span>
        <span className="text-sm font-semibold tracking-wide">{label}</span>
      </div>
      <ChevronRight className="w-3.5 h-3.5 opacity-0 group-hover:opacity-100 group-hover:translate-x-0.5 text-slate-500 transition-all" />
    </Link>
  );
}

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getCurrentUser();

  // Guard: if somehow user is not authenticated, redirect to login
  if (!user) {
    redirect('/login');
  }

  async function handleLogout() {
    'use server';
    await logout();
    redirect('/login');
  }

  return (
    <div className="min-h-screen flex bg-slate-50 text-slate-800 font-sans">
      {/* 1. Sidebar Container (Sleek deep navy blue) */}
      <aside className="w-72 border-r border-slate-900 bg-slate-950 flex flex-col justify-between flex-shrink-0 z-30 select-none">
        <div>
          {/* Header Branding */}
          <div className="h-20 border-b border-slate-900 px-6 flex items-center gap-3 bg-slate-900/10">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-blue-500 to-indigo-500 p-[1px] shadow-md shadow-blue-500/10 flex items-center justify-center">
              <div className="w-full h-full rounded-[11px] bg-slate-950 flex items-center justify-center">
                <Activity className="w-5 h-5 text-blue-400" />
              </div>
            </div>
            <div>
              <h2 className="text-base font-extrabold text-white tracking-tight leading-none">Preven LIS</h2>
              <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mt-0.5 block">
                Vijaya Clinical Lab
              </span>
            </div>
          </div>

          {/* Navigation Links */}
          <nav className="p-4 space-y-1.5">
            <span className="text-[10px] font-bold uppercase tracking-widest text-slate-600 px-4 mb-2 block">
              Overview & Control
            </span>
            <SidebarLink href="/" label="Overview Dashboard" icon={<Activity className="w-4.5 h-4.5" />} />
            
            <span className="text-[10px] font-bold uppercase tracking-widest text-slate-600 px-4 mt-6 mb-2 block">
              Core Modules
            </span>
            <SidebarLink href="/patients" label="Patient Registry" icon={<Users className="w-4.5 h-4.5" />} />
            <SidebarLink href="/reports" label="Diagnostic Reports" icon={<FileText className="w-4.5 h-4.5" />} />
            
            <span className="text-[10px] font-bold uppercase tracking-widest text-slate-600 px-4 mt-6 mb-2 block">
              Reference
            </span>
            <SidebarLink href="/templates" label="Test Templates" icon={<ClipboardList className="w-4.5 h-4.5" />} />
          </nav>
        </div>

        {/* Footer Profile & Logout */}
        <div className="p-4 border-t border-slate-900 bg-slate-900/10">
          <div className="flex items-center gap-3 px-3 py-2 bg-slate-900/40 rounded-xl border border-slate-800/40 mb-3">
            <div className="w-9 h-9 rounded-lg bg-blue-500/10 border border-blue-500/20 flex items-center justify-center flex-shrink-0">
              <UserIcon className="w-4.5 h-4.5 text-blue-400" />
            </div>
            <div className="overflow-hidden">
              <h4 className="text-xs font-bold text-white truncate">{user.name}</h4>
              <span className="text-[10px] font-semibold text-slate-500 uppercase tracking-wide">
                Lab Assistant
              </span>
            </div>
          </div>

          <form action={handleLogout}>
            <button
              type="submit"
              className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-red-400 hover:text-red-300 hover:bg-red-500/5 font-semibold text-sm cursor-pointer transition-all duration-200"
            >
              <LogOut className="w-4.5 h-4.5" />
              <span>Log out</span>
            </button>
          </form>
        </div>
      </aside>

      {/* 2. Main Content Area */}
      <div className="flex-1 flex flex-col min-h-screen overflow-hidden bg-slate-50">
        {/* Header Bar */}
        <header className="h-20 border-b border-slate-200 px-8 flex items-center justify-between bg-white z-20 flex-shrink-0">
          <div className="flex items-center gap-2.5">
            <span className="w-2.5 h-2.5 rounded-full bg-blue-500 animate-pulse shadow-sm shadow-blue-500/40" />
            <span className="text-xs font-bold text-slate-500 uppercase tracking-widest">
              Vijaya Laboratory System Node Online
            </span>
          </div>
          
          <div className="flex items-center gap-4 text-xs font-semibold text-slate-500 bg-slate-100 px-4 py-2 border border-slate-200 rounded-full select-none">
            <span>Server Time: {new Date().toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}</span>
          </div>
        </header>

        {/* Dynamic Page Views */}
        <main className="flex-1 overflow-y-auto bg-slate-50">
          <div className="p-8 max-w-[1600px] mx-auto">
            {children}
          </div>
        </main>
      </div>
    </div>

  );
}
