import { useQuery } from '@tanstack/react-query';
import axios from 'axios';
import { Activity, Server, Shield, CheckCircle2, AlertCircle, RefreshCw } from 'lucide-react';

interface HealthResponse {
  status: string;
  service: string;
}

function App() {
  const { data, error, isLoading, isFetching, refetch } = useQuery<HealthResponse>({
    queryKey: ['health'],
    queryFn: async () => {
      const response = await axios.get('http://localhost:5000/api/health');
      return response.data;
    },
  });

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col justify-between font-sans selection:bg-purple-500 selection:text-white">
      {/* Header */}
      <header className="border-b border-slate-800/80 bg-slate-900/40 backdrop-blur-md sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="bg-gradient-to-tr from-purple-600 to-indigo-600 p-2.5 rounded-xl shadow-lg shadow-purple-500/20">
              <Activity className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-xl font-bold tracking-tight bg-gradient-to-r from-white via-slate-200 to-slate-400 bg-clip-text text-transparent">
                Antigravity Project Manager
              </h1>
              <p className="text-xs text-slate-500 font-medium">Step 01: Project Initialization</p>
            </div>
          </div>
          <div className="flex items-center space-x-2">
            <span className="relative flex h-2.5 w-2.5">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500"></span>
            </span>
            <span className="text-xs font-semibold text-emerald-400 uppercase tracking-wider">Monorepo Active</span>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-4xl mx-auto px-6 py-16 flex-grow flex flex-col justify-center w-full">
        <div className="text-center space-y-6 mb-12">
          <div className="inline-flex items-center space-x-2 bg-purple-500/10 text-purple-400 px-3.5 py-1.5 rounded-full text-xs font-semibold tracking-wide border border-purple-500/20 backdrop-blur-sm">
            <Shield className="w-3.5 h-3.5" />
            <span>Connection Verification Page</span>
          </div>
          <h2 className="text-4xl md:text-5xl font-extrabold tracking-tight text-white leading-tight">
            Frontend & Backend <br />
            <span className="bg-gradient-to-r from-purple-400 via-indigo-400 to-blue-400 bg-clip-text text-transparent">
              Communication Portal
            </span>
          </h2>
          <p className="text-slate-400 text-base md:text-lg max-w-lg mx-auto leading-relaxed">
            This module verifies that your Vite React application is communicating successfully with the Node.js/TypeScript backend API.
          </p>
        </div>

        {/* Card Status */}
        <div className="bg-slate-900/60 border border-slate-800 rounded-3xl p-8 md:p-10 shadow-2xl backdrop-blur-xl relative overflow-hidden group">
          {/* Subtle decorative glow */}
          <div className="absolute -top-40 -right-40 w-80 h-80 bg-purple-600/10 rounded-full blur-3xl group-hover:bg-purple-600/15 transition-all duration-700"></div>
          <div className="absolute -bottom-40 -left-40 w-80 h-80 bg-indigo-600/10 rounded-full blur-3xl group-hover:bg-indigo-600/15 transition-all duration-700"></div>

          <div className="relative z-10 space-y-8">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 pb-6 border-b border-slate-800/80">
              <div className="flex items-center space-x-4">
                <div className="bg-slate-800/80 p-3 rounded-2xl border border-slate-700/50">
                  <Server className="w-6 h-6 text-slate-300" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-white">Backend Health Check</h3>
                  <p className="text-sm text-slate-400">Endpoint: <code className="text-purple-300 bg-slate-950/80 px-2 py-0.5 rounded text-xs">/api/health</code></p>
                </div>
              </div>

              <button
                onClick={() => refetch()}
                disabled={isLoading || isFetching}
                className="flex items-center justify-center space-x-2 bg-slate-800 hover:bg-slate-700 active:scale-95 text-slate-200 hover:text-white px-4.5 py-2.5 rounded-xl font-medium text-sm transition-all duration-200 border border-slate-700/80 shadow-md disabled:opacity-50"
              >
                <RefreshCw className={`w-4 h-4 ${isFetching ? 'animate-spin' : ''}`} />
                <span>{isFetching ? 'Checking...' : 'Refresh Status'}</span>
              </button>
            </div>

            {/* Status indicators */}
            {isLoading ? (
              <div className="flex flex-col items-center justify-center py-10 space-y-4">
                <div className="w-10 h-10 border-4 border-purple-500/30 border-t-purple-500 rounded-full animate-spin"></div>
                <p className="text-slate-400 text-sm animate-pulse">Establishing connection...</p>
              </div>
            ) : error ? (
              <div className="bg-red-500/10 border border-red-500/20 rounded-2xl p-6 flex items-start space-x-4">
                <div className="bg-red-500/20 p-2 rounded-lg text-red-400 mt-0.5">
                  <AlertCircle className="w-6 h-6" />
                </div>
                <div className="space-y-1">
                  <h4 className="text-red-400 font-bold text-base">Connection Failed</h4>
                  <p className="text-slate-400 text-sm leading-relaxed">
                    Could not connect to the backend server. Make sure the backend is running on <span className="text-slate-200 font-semibold">port 5000</span> and CORS is configured correctly.
                  </p>
                </div>
              </div>
            ) : (
              <div className="space-y-6">
                <div className="bg-emerald-500/10 border border-emerald-500/20 rounded-2xl p-6 flex items-start space-x-4">
                  <div className="bg-emerald-500/20 p-2 rounded-lg text-emerald-400 mt-0.5">
                    <CheckCircle2 className="w-6 h-6" />
                  </div>
                  <div className="space-y-1">
                    <h4 className="text-emerald-400 font-bold text-base">Connection Successful!</h4>
                    <p className="text-slate-400 text-sm leading-relaxed">
                      Frontend is successfully talking to the API service. Communication validated.
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="bg-slate-950/60 border border-slate-800/80 rounded-xl p-5 space-y-2">
                    <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Service Name</span>
                    <p className="text-slate-200 font-bold text-lg">{data?.service}</p>
                  </div>
                  <div className="bg-slate-950/60 border border-slate-800/80 rounded-xl p-5 space-y-2">
                    <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Response Status</span>
                    <p className="text-slate-200 font-bold text-lg flex items-center space-x-2">
                      <span className="inline-block w-2.5 h-2.5 rounded-full bg-emerald-500"></span>
                      <span>{data?.status?.toUpperCase()}</span>
                    </p>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-900 bg-slate-950/80 py-8 px-6 text-center text-xs text-slate-500 font-medium">
        <p>© 2026 AI Project Live Tracker & Manager. Built with React, TypeScript, Express, and Tailwind CSS.</p>
      </footer>
    </div>
  );
}

export default App;
