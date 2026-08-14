import React, { useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import { 
  Calendar, GitBranch, Loader2, AlertCircle, 
  Trash2, Edit, Plus, Users, UserMinus, ArrowLeft, X, LogOut, CheckCircle
} from 'lucide-react';
import { TaskBoard } from '../components/TaskBoard';
import { CreateTaskModal, TaskDetailsDrawer } from '../components/TaskDialogs';
import { ActivityFeed } from '../components/ActivityFeed';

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

export const ProjectDetail: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const queryClient = useQueryClient();

  // Modals / forms states
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [selectedTask, setSelectedTask] = useState<any>(null);
  const [isCreateTaskOpen, setIsCreateTaskOpen] = useState(false);

  // Edit form states
  const [editName, setEditName] = useState('');
  const [editDescription, setEditDescription] = useState('');
  const [editStatus, setEditStatus] = useState<'PLANNING' | 'ACTIVE' | 'ON_HOLD' | 'COMPLETED' | 'ARCHIVED'>('PLANNING');
  const [editStartDate, setEditStartDate] = useState('');
  const [editDeadline, setEditDeadline] = useState('');
  const [editRepositoryUrl, setEditRepositoryUrl] = useState('');
  const [editError, setEditError] = useState<string | null>(null);

  // Member form states
  const [memberEmail, setMemberEmail] = useState('');
  const [memberRole, setMemberRole] = useState<'ADMIN' | 'MEMBER' | 'VIEWER'>('MEMBER');
  const [memberError, setMemberError] = useState<string | null>(null);
  const [memberSuccess, setMemberSuccess] = useState<string | null>(null);

  // Fetch project details
  const { data, isLoading, error } = useQuery<{ project: Project }>({
    queryKey: ['project', id],
    queryFn: async () => {
      const res = await axios.get(`/api/projects/${id}`);
      return res.data;
    },
    enabled: !!id,
  });

  const project = data?.project;

  // Fetch tasks (for existing tasks dependencies input)
  const { data: tasksData } = useQuery({
    queryKey: ['tasks', id],
    queryFn: async () => {
      const res = await axios.get(`/api/projects/${id}/tasks`);
      return res.data;
    },
    enabled: !!id,
  });

  const tasks = tasksData?.tasks || [];

  // Initialize edit form when opening modal
  const openEditModal = () => {
    if (project) {
      setEditName(project.name);
      setEditDescription(project.description || '');
      setEditStatus(project.status);
      setEditStartDate(project.startDate ? project.startDate.split('T')[0] : '');
      setEditDeadline(project.deadline ? project.deadline.split('T')[0] : '');
      setEditRepositoryUrl(project.repositoryUrl || '');
      setEditError(null);
      setIsEditModalOpen(true);
    }
  };

  // Mutations
  const updateProjectMutation = useMutation({
    mutationFn: async (updatedData: any) => {
      const res = await axios.patch(`/api/projects/${id}`, updatedData);
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['project', id] });
      queryClient.invalidateQueries({ queryKey: ['projects'] });
      setIsEditModalOpen(false);
    },
    onError: (err: any) => {
      setEditError(err.response?.data?.error || 'Failed to update project.');
    }
  });

  const deleteProjectMutation = useMutation({
    mutationFn: async () => {
      const res = await axios.delete(`/api/projects/${id}`);
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['projects'] });
      navigate('/projects', { replace: true });
    }
  });

  const addMemberMutation = useMutation({
    mutationFn: async (newMember: any) => {
      const res = await axios.post(`/api/projects/${id}/members`, newMember);
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['project', id] });
      setMemberEmail('');
      setMemberRole('MEMBER');
      setMemberSuccess('Member added successfully!');
      setTimeout(() => setMemberSuccess(null), 3000);
    },
    onError: (err: any) => {
      setMemberError(err.response?.data?.error || 'Failed to add member.');
      setTimeout(() => setMemberError(null), 4000);
    }
  });

  const removeMemberMutation = useMutation({
    mutationFn: async (memberUserId: string) => {
      const res = await axios.delete(`/api/projects/${id}/members/${memberUserId}`);
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['project', id] });
    }
  });

  const handleEditSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setEditError(null);

    if (!editName.trim()) {
      setEditError('Project name is required.');
      return;
    }

    updateProjectMutation.mutate({
      name: editName,
      description: editDescription || null,
      status: editStatus,
      startDate: editStartDate || null,
      deadline: editDeadline || null,
      repositoryUrl: editRepositoryUrl || null
    });
  };

  const handleAddMemberSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setMemberError(null);
    setMemberSuccess(null);

    if (!memberEmail.trim()) {
      setMemberError('Email address is required.');
      return;
    }

    addMemberMutation.mutate({
      email: memberEmail,
      role: memberRole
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
      <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold border ${classes[status] || classes.PLANNING}`}>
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

  if (isLoading) {
    return (
      <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col items-center justify-center space-y-4">
        <Loader2 className="w-10 h-10 text-purple-500 animate-spin" />
        <p className="text-slate-400 text-sm animate-pulse">Loading project details...</p>
      </div>
    );
  }

  if (error || !project) {
    return (
      <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col justify-center items-center p-6">
        <div className="bg-red-500/10 border border-red-500/20 rounded-2xl p-6 flex flex-col items-center space-y-4 max-w-md text-center">
          <AlertCircle className="w-10 h-10 text-red-400" />
          <div>
            <h4 className="text-red-400 font-bold text-lg">Project not found</h4>
            <p className="text-slate-400 text-sm mt-1">You may not have permission to view this project, or it was deleted.</p>
          </div>
          <Link to="/projects" className="bg-slate-800 hover:bg-slate-700 text-slate-200 px-4 py-2 rounded-xl text-sm font-semibold transition-colors">
            Back to Projects
          </Link>
        </div>
      </div>
    );
  }

  const isOwner = project.ownerId === user?.id;
  const userMember = project.members.find(m => m.user.id === user?.id);
  const userRole = isOwner ? 'OWNER' : userMember?.role || 'MEMBER';
  const canManage = isOwner || userRole === 'ADMIN';

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans relative overflow-hidden">
      
      {/* Navigation */}
      <header className="border-b border-slate-900 bg-slate-900/40 backdrop-blur-md sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
          <Link to="/projects" className="flex items-center space-x-3 group">
            <div className="bg-slate-900 p-2.5 rounded-xl border border-slate-850 group-hover:bg-slate-805 transition-colors">
              <ArrowLeft className="w-5 h-5 text-slate-400" />
            </div>
            <div>
              <h1 className="text-xl font-bold tracking-tight text-white">{project.name}</h1>
              <p className="text-xs text-slate-500 font-medium">Workspace View</p>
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
            </button>
          </div>
        </div>
      </header>

      {/* Main Workspace Layout */}
      <main className="max-w-7xl mx-auto px-6 py-10 flex-grow w-full grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Left Columns (Project details & task board) */}
        <div className="lg:col-span-2 space-y-8">
          
          {/* Main Info Card */}
          <div className="bg-slate-900/40 border border-slate-900 rounded-3xl p-6.5 relative overflow-hidden group shadow-xl">
            <div className="relative z-10 space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-4">
                {getStatusBadge(project.status)}
                
                {/* Actions */}
                {canManage && (
                  <div className="flex items-center space-x-2">
                    <button
                      onClick={openEditModal}
                      className="flex items-center space-x-1.5 bg-slate-850 hover:bg-slate-800 border border-slate-800 text-slate-300 hover:text-white px-3.5 py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer"
                    >
                      <Edit className="w-3.5 h-3.5" />
                      <span>Edit details</span>
                    </button>
                    {isOwner && (
                      <button
                        onClick={() => setIsDeleteModalOpen(true)}
                        className="flex items-center space-x-1.5 bg-red-500/10 hover:bg-red-500/20 border border-red-500/20 text-red-400 px-3.5 py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Delete Project</span>
                      </button>
                    )}
                  </div>
                )}
              </div>

              <div className="space-y-2">
                <h2 className="text-2xl md:text-3xl font-extrabold text-white">{project.name}</h2>
                <p className="text-slate-400 text-sm leading-relaxed whitespace-pre-line">
                  {project.description || 'No description provided.'}
                </p>
              </div>

              {/* Grid Metadata */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4 border-t border-slate-900/60">
                <div className="bg-slate-950/60 border border-slate-900 rounded-xl p-4.5 space-y-1.5">
                  <span className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider block">Timelines</span>
                  <div className="flex items-center space-x-2 text-xs text-slate-300 font-medium">
                    <Calendar className="w-4 h-4 text-purple-400" />
                    <span>
                      {project.startDate ? new Date(project.startDate).toLocaleDateString() : 'Not Set'}
                      {' - '}
                      {project.deadline ? new Date(project.deadline).toLocaleDateString() : 'Not Set'}
                    </span>
                  </div>
                </div>

                <div className="bg-slate-950/60 border border-slate-900 rounded-xl p-4.5 space-y-1.5">
                  <span className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider block">Source Control</span>
                  {project.repositoryUrl ? (
                    <div className="flex items-center space-x-2 text-xs text-slate-300 font-medium truncate">
                      <GitBranch className="w-4 h-4 text-indigo-400 flex-shrink-0" />
                      <a 
                        href={project.repositoryUrl} 
                        target="_blank" 
                        rel="noreferrer"
                        className="hover:underline text-indigo-400 truncate"
                      >
                        {project.repositoryUrl}
                      </a>
                    </div>
                  ) : (
                    <div className="flex items-center space-x-2 text-xs text-slate-500">
                      <GitBranch className="w-4 h-4" />
                      <span>No repository connected.</span>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Interactive Tasks Kanban Board */}
          <div className="bg-slate-900/10 border border-slate-900 rounded-3xl p-6 shadow-xl">
            <TaskBoard
              projectId={project.id}
              onOpenTaskDetails={setSelectedTask}
              onOpenCreateTask={() => setIsCreateTaskOpen(true)}
            />
          </div>
        </div>

        {/* Right Column (Members, Invites, and Activity Feed) */}
        <div className="space-y-6">
          {/* Project Members Panel */}
          <div className="bg-slate-900/50 border border-slate-900 rounded-3xl p-6 shadow-xl space-y-6">
            <div className="flex items-center justify-between pb-4 border-b border-slate-900/80">
              <div className="flex items-center space-x-2.5">
                <Users className="w-5 h-5 text-purple-400" />
                <h3 className="text-md font-bold text-white">Project Members</h3>
              </div>
              <span className="bg-slate-950 border border-slate-850 px-2 py-0.5 rounded-md text-[10px] font-bold text-slate-400">
                {project.members.length} total
              </span>
            </div>

            {/* Invite Form */}
            {canManage && (
              <form onSubmit={handleAddMemberSubmit} className="space-y-3.5">
                <div className="space-y-1.5">
                  <label className="block text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                    Invite Member by Email
                  </label>
                  <input
                    type="email"
                    required
                    value={memberEmail}
                    onChange={(e) => setMemberEmail(e.target.value)}
                    placeholder="teammate@example.com"
                    className="block w-full px-3.5 py-2 bg-slate-950 border border-slate-850 rounded-xl text-slate-100 placeholder-slate-600 focus:outline-none focus:ring-1.5 focus:ring-purple-500/40 focus:border-purple-500 text-xs"
                  />
                </div>

                <div className="flex items-center gap-3">
                  <div className="flex-grow">
                    <select
                      value={memberRole}
                      onChange={(e: any) => setMemberRole(e.target.value)}
                      className="block w-full px-3 py-2 bg-slate-950 border border-slate-850 rounded-xl text-slate-100 focus:outline-none focus:ring-1.5 focus:ring-purple-500/40 focus:border-purple-500 text-xs cursor-pointer"
                    >
                      <option value="MEMBER">Teammate (MEMBER)</option>
                      <option value="ADMIN">Administrator (ADMIN)</option>
                      <option value="VIEWER">Observer (VIEWER)</option>
                    </select>
                  </div>
                  <button
                    type="submit"
                    disabled={addMemberMutation.isPending}
                    className="bg-purple-600 hover:bg-purple-500 disabled:opacity-50 text-white px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center space-x-1 flex-shrink-0 cursor-pointer"
                  >
                    {addMemberMutation.isPending ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <>
                        <Plus className="w-3.5 h-3.5" />
                        <span>Add</span>
                      </>
                    )}
                  </button>
                </div>

                {memberError && (
                  <div className="bg-red-500/10 border border-red-500/25 text-red-400 text-[11px] p-2.5 rounded-lg flex items-center space-x-2">
                    <AlertCircle className="w-4 h-4 flex-shrink-0" />
                    <span>{memberError}</span>
                  </div>
                )}
                {memberSuccess && (
                  <div className="bg-emerald-500/10 border border-emerald-500/25 text-emerald-400 text-[11px] p-2.5 rounded-lg flex items-center space-x-2">
                    <CheckCircle className="w-4 h-4 flex-shrink-0" />
                    <span>{memberSuccess}</span>
                  </div>
                )}
              </form>
            )}

            {/* Members List */}
            <div className="space-y-3 pt-2 max-h-[220px] overflow-y-auto custom-scrollbar">
              {project.members.map((member) => {
                const memberIsOwner = project.ownerId === member.user.id;
                return (
                  <div 
                    key={member.id} 
                    className="flex items-center justify-between p-3 bg-slate-950/60 border border-slate-900 rounded-xl hover:border-slate-850 transition-colors"
                  >
                    <div className="flex items-center space-x-3 truncate">
                      <div className="w-8 h-8 rounded-full bg-slate-900 border border-slate-800 flex items-center justify-center font-semibold text-xs text-slate-300">
                        {getInitials(member.user.name)}
                      </div>
                      <div className="truncate">
                        <h4 className="text-xs font-bold text-slate-200 truncate">{member.user.name}</h4>
                        <p className="text-[10px] text-slate-500 truncate">{member.user.email}</p>
                      </div>
                    </div>

                    <div className="flex items-center space-x-2">
                      <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded border uppercase tracking-wider ${
                        memberIsOwner 
                          ? 'bg-purple-500/10 text-purple-400 border-purple-500/20' 
                          : member.role === 'ADMIN'
                          ? 'bg-blue-500/10 text-blue-400 border-blue-500/20'
                          : 'bg-slate-900 text-slate-400 border-slate-800'
                      }`}>
                        {memberIsOwner ? 'OWNER' : member.role}
                      </span>

                      {/* Remove member option */}
                      {canManage && !memberIsOwner && member.user.id !== user?.id && (
                        <button
                          onClick={() => {
                            if (window.confirm(`Are you sure you want to remove ${member.user.name} from the project?`)) {
                              removeMemberMutation.mutate(member.user.id);
                            }
                          }}
                          disabled={removeMemberMutation.isPending}
                          className="text-slate-500 hover:text-red-400 p-1 hover:bg-slate-900 rounded-lg transition-colors cursor-pointer disabled:opacity-50"
                          title="Remove user from project"
                        >
                          <UserMinus className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Project Activity Log Audit Trail */}
          <div className="bg-slate-900/50 border border-slate-900 rounded-3xl p-6 shadow-xl">
            <ActivityFeed projectId={project.id} />
          </div>
        </div>
      </main>

      {/* Edit Details Modal */}
      {isEditModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md animate-fade-in">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl w-full max-w-lg shadow-2xl overflow-hidden relative animate-scale-up">
            
            {/* Modal Header */}
            <div className="px-6 py-5 border-b border-slate-800 flex items-center justify-between">
              <div className="flex items-center space-x-2.5">
                <Edit className="w-5 h-5 text-purple-500" />
                <h3 className="text-lg font-bold text-white">Edit Project Details</h3>
              </div>
              <button 
                onClick={() => setIsEditModalOpen(false)}
                className="text-slate-400 hover:text-white hover:bg-slate-800 p-1.5 rounded-lg transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Form */}
            <form onSubmit={handleEditSubmit} className="p-6 space-y-5">
              {editError && (
                <div className="bg-red-500/10 border border-red-500/25 rounded-xl p-3.5 flex items-start space-x-3 text-xs text-red-400">
                  <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
                  <span className="font-semibold">{editError}</span>
                </div>
              )}

              <div className="space-y-1.5">
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Project Name *
                </label>
                <input
                  type="text"
                  required
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="block w-full px-4 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-slate-100 focus:outline-none focus:ring-2 focus:ring-purple-500/40 focus:border-purple-500 transition-all text-sm"
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Description
                </label>
                <textarea
                  value={editDescription}
                  onChange={(e) => setEditDescription(e.target.value)}
                  rows={3}
                  className="block w-full px-4 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-slate-100 focus:outline-none focus:ring-2 focus:ring-purple-500/40 focus:border-purple-500 transition-all text-sm resize-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400">
                    Start Date
                  </label>
                  <input
                    type="date"
                    value={editStartDate}
                    onChange={(e) => setEditStartDate(e.target.value)}
                    className="block w-full px-4 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-slate-100 focus:outline-none focus:ring-2 focus:ring-purple-500/45 text-sm"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400">
                    Deadline
                  </label>
                  <input
                    type="date"
                    value={editDeadline}
                    onChange={(e) => setEditDeadline(e.target.value)}
                    className="block w-full px-4 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-slate-100 focus:outline-none focus:ring-2 focus:ring-purple-500/45 text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400">
                    Project Status
                  </label>
                  <select
                    value={editStatus}
                    onChange={(e: any) => setEditStatus(e.target.value)}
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
                    value={editRepositoryUrl}
                    onChange={(e) => setEditRepositoryUrl(e.target.value)}
                    className="block w-full px-4 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-slate-100 focus:outline-none focus:ring-2 focus:ring-purple-500/40 focus:border-purple-500 transition-all text-sm"
                  />
                </div>
              </div>

              {/* Action Buttons */}
              <div className="pt-4 border-t border-slate-800 flex items-center justify-end space-x-3">
                <button
                  type="button"
                  onClick={() => setIsEditModalOpen(false)}
                  className="bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white px-5 py-2.5 rounded-xl font-semibold text-sm transition-all cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={updateProjectMutation.isPending}
                  className="bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white px-5 py-2.5 rounded-xl font-bold text-sm transition-all shadow-md shadow-purple-600/10 cursor-pointer active:scale-95 flex items-center space-x-2"
                >
                  {updateProjectMutation.isPending ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Saving...</span>
                    </>
                  ) : (
                    <span>Save Changes</span>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Project Confirmation Modal */}
      {isDeleteModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md animate-fade-in">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl w-full max-w-md shadow-2xl p-6 relative animate-scale-up space-y-6">
            <div className="flex flex-col items-center text-center space-y-4">
              <div className="bg-red-500/10 text-red-400 p-4 rounded-full border border-red-500/25">
                <Trash2 className="w-8 h-8" />
              </div>
              <div className="space-y-1.5">
                <h3 className="text-lg font-bold text-white">Delete Project?</h3>
                <p className="text-slate-400 text-xs leading-relaxed max-w-xs">
                  Are you sure you want to delete **{project.name}**? This action cannot be undone. All tasks, milestones, and audit trails will be permanently deleted.
                </p>
              </div>
            </div>

            <div className="flex gap-3">
              <button
                onClick={() => setIsDeleteModalOpen(false)}
                className="flex-1 bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white py-3 rounded-xl font-semibold text-xs transition-all cursor-pointer"
              >
                No, cancel
              </button>
              <button
                onClick={() => deleteProjectMutation.mutate()}
                disabled={deleteProjectMutation.isPending}
                className="flex-1 bg-red-650 hover:bg-red-500 text-white py-3 rounded-xl font-bold text-xs transition-all flex items-center justify-center space-x-1.5 cursor-pointer active:scale-95"
              >
                {deleteProjectMutation.isPending ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <span>Yes, delete project</span>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Task Creation & Detail Dialog Overlays */}
      {isCreateTaskOpen && (
        <CreateTaskModal
          projectId={project.id}
          members={project.members}
          existingTasks={tasks}
          onClose={() => setIsCreateTaskOpen(false)}
        />
      )}

      {selectedTask && (
        <TaskDetailsDrawer
          projectId={project.id}
          taskId={selectedTask.id}
          members={project.members}
          existingTasks={tasks}
          onClose={() => setSelectedTask(null)}
        />
      )}
    </div>
  );
};
