import React from 'react';
import { useAuth } from '../context/AuthContext';
import { LogOut, Folder, CheckSquare, Shield, AlertTriangle, Calendar, Clock } from 'lucide-react';

export const DashboardPlaceholder: React.FC = () => {
  const { user, logout } = useAuth();

  const handleLogout = async () => {
    try {
      await logout();
    } catch (err) {
      console.error('Logout failed:', err);
    }
  };

  const getInitials = (name: string) => {
    return name
      .split(' ')
      .map((n) => n[0])
      .slice(0, 2)
      .join('')
      .toUpperCase();
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans selection:bg-purple-500 selection:text-white">
      {/* Top Navigation */}
      <header className="border-b border-slate-900 bg-slate-900/40 backdrop-blur-md sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="bg-gradient-to-tr from-purple-600 to-indigo-600 p-2.5 rounded-xl shadow-lg shadow-purple-500/20">
              <Folder className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-xl font-bold tracking-tight bg-gradient-to-r from-white via-slate-200 to-slate-400 bg-clip-text text-transparent">
                Antigravity Project Manager
              </h1>
              <p className="text-xs text-slate-500 font-medium">Prompt 03: Authentication Active</p>
            </div>
          </div>

          <div className="flex items-center space-x-4">
            {user && (
              <div className="flex items-center space-x-3 border-r border-slate-800 pr-4">
                <div className="w-9 h-9 rounded-full bg-gradient-to-tr from-purple-500 to-indigo-500 flex items-center justify-center font-bold text-sm text-white shadow-md">
                  {getInitials(user.name)}
                </div>
                <div className="hidden sm:block">
                  <p className="text-sm font-semibold text-slate-200">{user.name}</p>
                  <p className="text-xs text-slate-500">{user.email}</p>
                </div>
              </div>
            )}
            <button
              onClick={handleLogout}
              className="flex items-center justify-center space-x-2 text-slate-400 hover:text-red-400 px-3.5 py-2 rounded-xl text-sm font-medium hover:bg-red-500/10 active:scale-95 transition-all duration-200 cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              <span className="hidden sm:inline">Sign Out</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-6 py-10 flex-grow w-full space-y-8">
        {/* Welcome Section */}
        <div className="bg-gradient-to-r from-slate-900 via-slate-900/90 to-purple-950/20 border border-slate-850 rounded-3xl p-8 relative overflow-hidden group shadow-xl">
          <div className="absolute -top-40 -right-40 w-80 h-80 bg-purple-600/10 rounded-full blur-3xl group-hover:bg-purple-600/15 transition-all duration-700 pointer-events-none"></div>
          
          <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="space-y-2.5">
              <div className="inline-flex items-center space-x-2 bg-emerald-500/10 text-emerald-400 px-3 py-1 rounded-full text-xs font-semibold border border-emerald-500/20">
                <Shield className="w-3.5 h-3.5" />
                <span>Secure User Session Verified</span>
              </div>
              <h2 className="text-2xl md:text-3xl font-extrabold text-white">
                Welcome back, {user?.name}!
              </h2>
              <p className="text-slate-400 text-sm max-w-xl leading-relaxed">
                You have successfully authenticated via JWT. Your session is now active and protected routes are accessible.
              </p>
            </div>
            <div className="bg-slate-950/80 border border-slate-850 rounded-2xl p-4.5 min-w-[240px] space-y-2">
              <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider block">Security Details</span>
              <div className="flex items-center space-x-2 text-xs">
                <Clock className="w-4 h-4 text-purple-400" />
                <span className="text-slate-400">Authenticated: </span>
                <span className="text-slate-200 font-semibold">Yes</span>
              </div>
              <div className="flex items-center space-x-2 text-xs">
                <Calendar className="w-4 h-4 text-indigo-400" />
                <span className="text-slate-400">Member Since: </span>
                <span className="text-slate-200 font-semibold">
                  {user ? new Date(user.createdAt).toLocaleDateString() : ''}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Feature Preview Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Card 1 */}
          <div className="bg-slate-900/40 border border-slate-900 rounded-2xl p-6 space-y-4 hover:border-slate-800 transition-colors">
            <div className="bg-purple-500/10 text-purple-400 w-12 h-12 rounded-xl flex items-center justify-center border border-purple-500/20">
              <Folder className="w-6 h-6" />
            </div>
            <div className="space-y-1">
              <h3 className="text-lg font-bold text-white">Project CRUD</h3>
              <p className="text-slate-400 text-sm leading-relaxed">
                Manage, configure and connect your team's codebases. Update and track deadlines.
              </p>
            </div>
            <span className="inline-block text-xs font-semibold text-purple-400/80 bg-purple-500/5 px-2.5 py-1 rounded-md border border-purple-500/10 uppercase tracking-wider">
              Pending Prompt 04
            </span>
          </div>

          {/* Card 2 */}
          <div className="bg-slate-900/40 border border-slate-900 rounded-2xl p-6 space-y-4 hover:border-slate-800 transition-colors">
            <div className="bg-indigo-500/10 text-indigo-400 w-12 h-12 rounded-xl flex items-center justify-center border border-indigo-500/20">
              <CheckSquare className="w-6 h-6" />
            </div>
            <div className="space-y-1">
              <h3 className="text-lg font-bold text-white">Task Boards</h3>
              <p className="text-slate-400 text-sm leading-relaxed">
                Visual Kanban board supporting drag-and-drop workflow status updates and audit logs.
              </p>
            </div>
            <span className="inline-block text-xs font-semibold text-indigo-400/80 bg-indigo-500/5 px-2.5 py-1 rounded-md border border-indigo-500/10 uppercase tracking-wider">
              Pending Prompt 05
            </span>
          </div>

          {/* Card 3 */}
          <div className="bg-slate-900/40 border border-slate-900 rounded-2xl p-6 space-y-4 hover:border-slate-800 transition-colors">
            <div className="bg-amber-500/10 text-amber-400 w-12 h-12 rounded-xl flex items-center justify-center border border-amber-500/20">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <div className="space-y-1">
              <h3 className="text-lg font-bold text-white">AI Risk Detection</h3>
              <p className="text-slate-400 text-sm leading-relaxed">
                Automatic AI analysis of blockers, overdue items, workload imbalances and milestones.
              </p>
            </div>
            <span className="inline-block text-xs font-semibold text-amber-400/80 bg-amber-500/5 px-2.5 py-1 rounded-md border border-amber-500/10 uppercase tracking-wider">
              Pending Prompt 14
            </span>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-900 bg-slate-950/80 py-8 px-6 text-center text-xs text-slate-500 font-medium">
        <p>© 2026 AI Project Live Tracker & Manager. Protected User Dashboard.</p>
      </footer>
    </div>
  );
};
