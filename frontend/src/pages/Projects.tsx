import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import axios from 'axios';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { 
  FolderPlus, Folder, Calendar, GitBranch, 
  Loader2, AlertCircle, Plus, X, Users, ArrowRight, LogOut 
} from 'lucide-react';

interface ProjectMember {
  id: string;
  role: string;
  user: {
    id: string;
    name: string;
    email: string;
  };
}

interface Project {
  id: string;
  name: string;
  description: string | null;
  status: 'PLANNING' | 'ACTIVE' | 'ON_HOLD' | 'COMPLETED' | 'ARCHIVED';
  startDate: string | null;
  deadline: string | null;
  repositoryUrl: string | null;
  createdAt: string;
  ownerId: string;
  owner: {
    id: string;
    name: string;
    email: string;
  };
  members: ProjectMember[];
}

export const Projects: React.FC = () => {
  const { user, logout } = useAuth();
  const queryClient = useQueryClient();
  const [isModalOpen, setIsModalOpen] = useState(false);

  // Form states
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [status, setStatus] = useState<'PLANNING' | 'ACTIVE' | 'ON_HOLD' | 'COMPLETED' | 'ARCHIVED'>('PLANNING');
  const [startDate, setStartDate] = useState('');
  const [deadline, setDeadline] = useState('');
  const [repositoryUrl, setRepositoryUrl] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  // Fetch projects
  const { data, isLoading, error } = useQuery<{ projects: Project[] }>({
    queryKey: ['projects'],
    queryFn: async () => {
      const res = await axios.get('/api/projects');
      return res.data;
    }
  });

  // Create project mutation
  const createProjectMutation = useMutation({
    mutationFn: async (newProject: any) => {
      const res = await axios.post('/api/projects', newProject);
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['projects'] });
      setIsModalOpen(false);
      resetForm();
    },
    onError: (err: any) => {
      setFormError(err.response?.data?.error || 'Failed to create project.');
    }
  });

  const resetForm = () => {
    setName('');
    setDescription('');
    setStatus('PLANNING');
    setStartDate('');
    setDeadline('');
    setRepositoryUrl('');
    setFormError(null);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!name.trim()) {
      setFormError('Project name is required.');
      return;
    }

    createProjectMutation.mutate({
      name,
      description: description || null,
      status,
      startDate: startDate || null,
      deadline: deadline || null,
      repositoryUrl: repositoryUrl || null
    });
  };

  const getStatusBadge = (status: string) => {
    const classes: Record<string, string> = {
      PLANNING: 'bg-blue-500/10 text-blue-400 border-blue-500/25',
      ACTIVE: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/25',
      ON_HOLD: 'bg-amber-500/10 text-amber-400 border-amber-500/25',
      COMPLETED: 'bg-purple-500/10 text-purple-400 border-purple-500/25',
      ARCHIVED: 'bg-slate-500/10 text-slate-400 border-slate-500/25',
    };
    return (
      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border ${classes[status] || classes.PLANNING}`}>
        {status}
      </span>
    );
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
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans relative overflow-hidden">
      {/* Background Glow */}
      <div className="absolute top-[-30%] right-[-10%] w-[600px] h-[600px] bg-purple-600/5 rounded-full blur-[140px] pointer-events-none"></div>
      <div className="absolute bottom-[-30%] left-[-10%] w-[600px] h-[600px] bg-indigo-600/5 rounded-full blur-[140px] pointer-events-none"></div>

      {/* Navigation */}
      <header className="border-b border-slate-900 bg-slate-900/40 backdrop-blur-md sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
          <Link to="/dashboard" className="flex items-center space-x-3 group">
            <div className="bg-gradient-to-tr from-purple-600 to-indigo-600 p-2.5 rounded-xl shadow-lg shadow-purple-500/20 group-hover:scale-105 transition-transform duration-200">
              <Folder className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-xl font-bold tracking-tight bg-gradient-to-r from-white to-slate-400 bg-clip-text text-transparent">
                Antigravity Project Manager
              </h1>
              <p className="text-xs text-slate-500 font-medium">Prompt 04: Project Management</p>
            </div>
          </Link>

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
              onClick={() => logout()}
              className="flex items-center justify-center space-x-2 text-slate-400 hover:text-red-400 px-3.5 py-2 rounded-xl text-sm font-medium hover:bg-red-500/10 transition-all cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              <span className="hidden sm:inline">Sign Out</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Container */}
      <main className="max-w-7xl mx-auto px-6 py-10 flex-grow w-full space-y-8 relative z-10">
        {/* Header Action Section */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-slate-900">
          <div>
            <h2 className="text-2xl font-extrabold tracking-tight text-white">Your Projects</h2>
            <p className="text-slate-400 text-sm">Create and organize your active software codebases and teams.</p>
          </div>
          <button
            onClick={() => setIsModalOpen(true)}
            className="flex items-center justify-center space-x-2 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white px-5 py-3 rounded-xl font-bold text-sm transition-all shadow-lg shadow-purple-600/15 cursor-pointer hover:shadow-purple-600/25 active:scale-[0.98]"
          >
            <Plus className="w-4.5 h-4.5" />
            <span>New Project</span>
          </button>
        </div>

        {/* Loading / Error States */}
        {isLoading ? (
          <div className="flex flex-col items-center justify-center py-20 space-y-4">
            <Loader2 className="w-10 h-10 text-purple-500 animate-spin" />
            <p className="text-slate-400 text-sm animate-pulse">Loading projects...</p>
          </div>
        ) : error ? (
          <div className="bg-red-500/10 border border-red-500/20 rounded-2xl p-6 flex items-start space-x-4 max-w-2xl mx-auto">
            <AlertCircle className="w-6 h-6 text-red-400 flex-shrink-0 mt-0.5" />
            <div>
              <h4 className="text-red-400 font-bold">Failed to load projects</h4>
              <p className="text-slate-400 text-sm mt-1">Please try refreshing the page or check your connection.</p>
            </div>
          </div>
        ) : !data?.projects || data.projects.length === 0 ? (
          <div className="bg-slate-900/40 border border-slate-900 rounded-3xl p-16 text-center max-w-2xl mx-auto space-y-6">
            <div className="bg-slate-950 border border-slate-850 p-4 w-16 h-16 rounded-2xl flex items-center justify-center mx-auto text-slate-500 shadow-inner">
              <Folder className="w-8 h-8" />
            </div>
            <div className="space-y-1">
              <h3 className="text-xl font-bold text-white">No projects found</h3>
              <p className="text-slate-400 text-sm max-w-sm mx-auto">You aren't associated with any projects yet. Create one to get started!</p>
            </div>
            <button
              onClick={() => setIsModalOpen(true)}
              className="inline-flex items-center space-x-2 bg-slate-800 hover:bg-slate-700 text-slate-200 hover:text-white px-5 py-2.5 rounded-xl font-semibold text-sm transition-all border border-slate-750 cursor-pointer"
            >
              <span>Get Started</span>
              <ArrowRight className="w-4.5 h-4.5" />
            </button>
          </div>
        ) : (
          /* Projects Grid */
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {data.projects.map((project) => {
              const isOwner = project.ownerId === user?.id;
              const userMember = project.members.find(m => m.user.id === user?.id);
              const userRole = isOwner ? 'OWNER' : userMember?.role || 'MEMBER';

              return (
                <div 
                  key={project.id} 
                  className="bg-slate-900/50 border border-slate-900 rounded-2xl p-6 shadow-xl backdrop-blur-sm relative overflow-hidden group hover:border-slate-800 hover:shadow-2xl transition-all duration-300 flex flex-col justify-between"
                >
                  <div className="absolute top-0 right-0 w-32 h-32 bg-purple-600/5 rounded-full blur-2xl group-hover:bg-purple-600/10 transition-all duration-500 pointer-events-none"></div>

                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      {getStatusBadge(project.status)}
                      <span className="text-[10px] font-semibold text-slate-500 bg-slate-950 border border-slate-850 px-2 py-0.5 rounded-md tracking-wider">
                        {userRole}
                      </span>
                    </div>

                    <div className="space-y-1.5">
                      <h3 className="text-lg font-bold text-white group-hover:text-purple-400 transition-colors">
                        {project.name}
                      </h3>
                      <p className="text-slate-400 text-xs line-clamp-2 leading-relaxed">
                        {project.description || 'No description provided.'}
                      </p>
                    </div>

                    {/* Metadata Items */}
                    <div className="pt-2 space-y-2 border-t border-slate-900/80 text-[11px] text-slate-400">
                      {(project.startDate || project.deadline) && (
                        <div className="flex items-center space-x-2">
                          <Calendar className="w-3.5 h-3.5 text-slate-500" />
                          <span>
                            {project.startDate ? new Date(project.startDate).toLocaleDateString() : 'TBD'} 
                            {' - '}
                            {project.deadline ? new Date(project.deadline).toLocaleDateString() : 'TBD'}
                          </span>
                        </div>
                      )}
                      {project.repositoryUrl && (
                        <div className="flex items-center space-x-2">
                          <GitBranch className="w-3.5 h-3.5 text-slate-500" />
                          <span className="truncate max-w-[200px]">{project.repositoryUrl}</span>
                        </div>
                      )}
                      <div className="flex items-center space-x-2">
                        <Users className="w-3.5 h-3.5 text-slate-500" />
                        <span>{project.members.length} {project.members.length === 1 ? 'member' : 'members'}</span>
                      </div>
                    </div>
                  </div>

                  <div className="pt-6">
                    <Link
                      to={`/projects/${project.id}`}
                      className="w-full flex items-center justify-center space-x-2 bg-slate-950 hover:bg-purple-900/20 border border-slate-850 hover:border-purple-500/20 text-slate-300 hover:text-purple-400 py-2.5 rounded-xl text-xs font-bold transition-all"
                    >
                      <span>Enter Workspace</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>

      {/* Creation Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md animate-fade-in">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl w-full max-w-lg shadow-2xl overflow-hidden relative animate-scale-up">
            
            {/* Modal Header */}
            <div className="px-6 py-5 border-b border-slate-800 flex items-center justify-between">
              <div className="flex items-center space-x-2.5">
                <FolderPlus className="w-5 h-5 text-purple-500" />
                <h3 className="text-lg font-bold text-white">Create New Project</h3>
              </div>
              <button 
                onClick={() => setIsModalOpen(false)}
                className="text-slate-400 hover:text-white hover:bg-slate-800 p-1.5 rounded-lg transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Form */}
            <form onSubmit={handleSubmit} className="p-6 space-y-5">
              {formError && (
                <div className="bg-red-500/10 border border-red-500/25 rounded-xl p-3.5 flex items-start space-x-3 text-xs text-red-400">
                  <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
                  <span className="font-semibold">{formError}</span>
                </div>
              )}

              <div className="space-y-1.5">
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Project Name *
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="block w-full px-4 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-slate-100 placeholder-slate-650 focus:outline-none focus:ring-2 focus:ring-purple-500/40 focus:border-purple-500 transition-all text-sm"
                  placeholder="e.g. Project Tracker System"
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Description
                </label>
                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  rows={3}
                  className="block w-full px-4 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-slate-100 placeholder-slate-650 focus:outline-none focus:ring-2 focus:ring-purple-500/40 focus:border-purple-500 transition-all text-sm resize-none"
                  placeholder="Summarize the project scope, goals, and key technologies..."
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400">
                    Start Date
                  </label>
                  <input
                    type="date"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    className="block w-full px-4 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-slate-100 focus:outline-none focus:ring-2 focus:ring-purple-500/40 focus:border-purple-500 transition-all text-sm"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400">
                    Deadline
                  </label>
                  <input
                    type="date"
                    value={deadline}
                    onChange={(e) => setDeadline(e.target.value)}
                    className="block w-full px-4 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-slate-100 focus:outline-none focus:ring-2 focus:ring-purple-500/40 focus:border-purple-500 transition-all text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400">
                    Initial Status
                  </label>
                  <select
                    value={status}
                    onChange={(e: any) => setStatus(e.target.value)}
                    className="block w-full px-4 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-slate-100 focus:outline-none focus:ring-2 focus:ring-purple-500/40 focus:border-purple-500 transition-all text-sm"
                  >
                    <option value="PLANNING">Planning</option>
                    <option value="ACTIVE">Active</option>
                    <option value="ON_HOLD">On Hold</option>
                    <option value="COMPLETED">Completed</option>
                    <option value="ARCHIVED">Archived</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400">
                    Repository URL
                  </label>
                  <input
                    type="text"
                    value={repositoryUrl}
                    onChange={(e) => setRepositoryUrl(e.target.value)}
                    className="block w-full px-4 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-slate-100 placeholder-slate-650 focus:outline-none focus:ring-2 focus:ring-purple-500/40 focus:border-purple-500 transition-all text-sm"
                    placeholder="https://github.com/user/repo"
                  />
                </div>
              </div>

              {/* Action Buttons */}
              <div className="pt-4 border-t border-slate-800 flex items-center justify-end space-x-3">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white px-5 py-2.5 rounded-xl font-semibold text-sm transition-all cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={createProjectMutation.isPending}
                  className="bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white px-5 py-2.5 rounded-xl font-bold text-sm transition-all shadow-md shadow-purple-600/10 cursor-pointer active:scale-95 flex items-center space-x-2"
                >
                  {createProjectMutation.isPending ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Creating...</span>
                    </>
                  ) : (
                    <span>Create Project</span>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
