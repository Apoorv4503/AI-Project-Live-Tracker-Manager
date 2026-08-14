import React, { useState, useEffect } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import { 
  X, Calendar, Clock, AlertTriangle, MessageSquare, Plus, Trash2, 
  User, Tag, Loader2, AlertCircle, Sparkles, Send, Edit, Save, CheckSquare
} from 'lucide-react';

interface Task {
  id: string;
  title: string;
  description: string | null;
  status: 'TODO' | 'IN_PROGRESS' | 'IN_REVIEW' | 'BLOCKED' | 'COMPLETED';
  priority: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  dueDate: string | null;
  estimatedHours: number | null;
  actualHours: number | null;
  tags: string;
  createdAt: string;
  projectId: string;
  assigneeId: string | null;
  assignee: {
    id: string;
    name: string;
    email: string;
  } | null;
  dependencies: {
    id: string;
    title: string;
  }[];
  comments: any[];
}

interface CreateTaskModalProps {
  projectId: string;
  members: any[];
  existingTasks: Task[];
  onClose: () => void;
}

export const CreateTaskModal: React.FC<CreateTaskModalProps> = ({ 
  projectId, 
  members, 
  existingTasks, 
  onClose 
}) => {
  const queryClient = useQueryClient();

  // Form states
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [status, setStatus] = useState<Task['status']>('TODO');
  const [priority, setPriority] = useState<Task['priority']>('MEDIUM');
  const [dueDate, setDueDate] = useState('');
  const [estimatedHours, setEstimatedHours] = useState('');
  const [tags, setTags] = useState('');
  const [assigneeId, setAssigneeId] = useState('');
  const [dependencyIds, setDependencyIds] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);

  const createTaskMutation = useMutation({
    mutationFn: async (newTask: any) => {
      const res = await axios.post(`/api/projects/${projectId}/tasks`, newTask);
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tasks', projectId] });
      queryClient.invalidateQueries({ queryKey: ['activities', projectId] });
      onClose();
    },
    onError: (err: any) => {
      setError(err.response?.data?.error || 'Failed to create task.');
    }
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!title.trim()) {
      setError('Task title is required.');
      return;
    }

    createTaskMutation.mutate({
      title,
      description: description || null,
      status,
      priority,
      dueDate: dueDate || null,
      estimatedHours: estimatedHours ? parseFloat(estimatedHours) : null,
      tags: tags || '',
      assigneeId: assigneeId || null,
      dependencyIds
    });
  };

  const handleDependencyChange = (taskId: string) => {
    setDependencyIds(prev => 
      prev.includes(taskId) ? prev.filter(id => id !== taskId) : [...prev, taskId]
    );
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-md animate-fade-in">
      <div className="bg-slate-900 border border-slate-800 rounded-3xl w-full max-w-lg shadow-2xl overflow-hidden animate-scale-up">
        <div className="px-6 py-5 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center space-x-2.5">
            <Plus className="w-5 h-5 text-purple-500" />
            <h3 className="text-lg font-bold text-white">Create New Task</h3>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-white hover:bg-slate-850 p-1.5 rounded-lg transition-colors cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4 max-h-[75vh] overflow-y-auto custom-scrollbar">
          {error && (
            <div className="bg-red-500/10 border border-red-500/25 rounded-xl p-3 flex items-start space-x-2 text-xs text-red-400">
              <AlertCircle className="w-4.5 h-4.5 flex-shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div className="space-y-1.5">
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400">Task Title *</label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="block w-full px-4 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-slate-100 focus:outline-none focus:ring-1.5 focus:ring-purple-500/45 text-sm"
              placeholder="e.g. Design Dashboard Prototypes"
            />
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400">Description</label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={2}
              className="block w-full px-4 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-slate-100 focus:outline-none focus:ring-1.5 focus:ring-purple-500/45 text-sm resize-none"
              placeholder="Describe the task instructions or target outcome..."
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400">Assignee</label>
              <select
                value={assigneeId}
                onChange={(e) => setAssigneeId(e.target.value)}
                className="block w-full px-4 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-slate-100 text-sm focus:outline-none"
              >
                <option value="">Unassigned</option>
                {members.map((member) => (
                  <option key={member.user.id} value={member.user.id}>
                    {member.user.name} ({member.user.email})
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400">Tags (comma-separated)</label>
              <input
                type="text"
                value={tags}
                onChange={(e) => setTags(e.target.value)}
                placeholder="frontend, design"
                className="block w-full px-4 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-slate-100 text-sm focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400">Priority</label>
              <select
                value={priority}
                onChange={(e: any) => setPriority(e.target.value)}
                className="block w-full px-4 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-slate-100 text-sm focus:outline-none"
              >
                <option value="LOW">Low</option>
                <option value="MEDIUM">Medium</option>
                <option value="HIGH">High</option>
                <option value="CRITICAL">Critical</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400">Status</label>
              <select
                value={status}
                onChange={(e: any) => setStatus(e.target.value)}
                className="block w-full px-4 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-slate-100 text-sm focus:outline-none"
              >
                <option value="TODO">To Do</option>
                <option value="IN_PROGRESS">In Progress</option>
                <option value="IN_REVIEW">In Review</option>
                <option value="BLOCKED">Blocked</option>
                <option value="COMPLETED">Completed</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400">Due Date</label>
              <input
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="block w-full px-4 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-slate-100 text-sm focus:outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400">Estimated Hours</label>
              <input
                type="number"
                step="0.5"
                value={estimatedHours}
                onChange={(e) => setEstimatedHours(e.target.value)}
                placeholder="e.g. 4.5"
                className="block w-full px-4 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-slate-100 text-sm focus:outline-none"
              />
            </div>
          </div>

          {/* Dependencies Multi-select */}
          {existingTasks.length > 0 && (
            <div className="space-y-2 pt-2 border-t border-slate-800">
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400">Prerequisite Tasks (Dependencies)</label>
              <div className="grid grid-cols-2 gap-2 bg-slate-950 border border-slate-850 p-3 rounded-xl max-h-[120px] overflow-y-auto custom-scrollbar">
                {existingTasks.map((t) => (
                  <label key={t.id} className="flex items-center space-x-2 text-xs text-slate-355 cursor-pointer hover:text-white select-none">
                    <input
                      type="checkbox"
                      checked={dependencyIds.includes(t.id)}
                      onChange={() => handleDependencyChange(t.id)}
                      className="rounded border-slate-800 text-purple-600 focus:ring-0 cursor-pointer"
                    />
                    <span className="truncate">{t.title}</span>
                  </label>
                ))}
              </div>
            </div>
          )}

          {/* Buttons */}
          <div className="pt-4 border-t border-slate-850 flex items-center justify-end space-x-3">
            <button
              type="button"
              onClick={onClose}
              className="bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white px-4.5 py-2.5 rounded-xl font-semibold text-xs transition-all cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={createTaskMutation.isPending}
              className="bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white px-4.5 py-2.5 rounded-xl font-bold text-xs transition-all flex items-center space-x-1.5 cursor-pointer active:scale-95 disabled:opacity-50"
            >
              {createTaskMutation.isPending ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <span>Create Task</span>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};


interface TaskDetailsDrawerProps {
  projectId: string;
  taskId: string;
  members: any[];
  existingTasks: Task[];
  onClose: () => void;
}

export const TaskDetailsDrawer: React.FC<TaskDetailsDrawerProps> = ({
  projectId,
  taskId,
  members,
  existingTasks,
  onClose
}) => {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const [isEditing, setIsEditing] = useState(false);
  const [commentText, setCommentText] = useState('');
  const [comments, setComments] = useState<any[]>([]);

  // Form states (for editing)
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [status, setStatus] = useState<Task['status']>('TODO');
  const [priority, setPriority] = useState<Task['priority']>('MEDIUM');
  const [dueDate, setDueDate] = useState('');
  const [estimatedHours, setEstimatedHours] = useState('');
  const [actualHours, setActualHours] = useState('');
  const [tags, setTags] = useState('');
  const [assigneeId, setAssigneeId] = useState('');
  const [dependencyIds, setDependencyIds] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);

  // Fetch specific task details to ensure fresh data
  const [task, setTask] = useState<Task | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchTaskDetails = async () => {
    try {
      const res = await axios.get(`/api/projects/${projectId}/tasks`);
      const matched = res.data.tasks.find((t: Task) => t.id === taskId);
      if (matched) {
        setTask(matched);
        setComments(matched.comments || []);
        // Seed edit form
        setTitle(matched.title);
        setDescription(matched.description || '');
        setStatus(matched.status);
        setPriority(matched.priority);
        setDueDate(matched.dueDate ? matched.dueDate.split('T')[0] : '');
        setEstimatedHours(matched.estimatedHours ? matched.estimatedHours.toString() : '');
        setActualHours(matched.actualHours ? matched.actualHours.toString() : '');
        setTags(matched.tags);
        setAssigneeId(matched.assigneeId || '');
        setDependencyIds(matched.dependencies.map((d: any) => d.id));
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTaskDetails();
  }, [taskId]);

  // Mutations
  const updateTaskMutation = useMutation({
    mutationFn: async (updatedData: any) => {
      const res = await axios.patch(`/api/projects/${projectId}/tasks/${taskId}`, updatedData);
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tasks', projectId] });
      queryClient.invalidateQueries({ queryKey: ['activities', projectId] });
      setIsEditing(false);
      fetchTaskDetails();
    },
    onError: (err: any) => {
      setError(err.response?.data?.error || 'Failed to update task.');
    }
  });

  const deleteTaskMutation = useMutation({
    mutationFn: async () => {
      await axios.delete(`/api/projects/${projectId}/tasks/${taskId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tasks', projectId] });
      queryClient.invalidateQueries({ queryKey: ['activities', projectId] });
      onClose();
    }
  });

  const postCommentMutation = useMutation({
    mutationFn: async (content: string) => {
      const res = await axios.post(`/api/projects/${projectId}/tasks/${taskId}/comments`, { content });
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tasks', projectId] });
      setCommentText('');
      fetchTaskDetails();
    }
  });

  const deleteCommentMutation = useMutation({
    mutationFn: async (commentId: string) => {
      await axios.delete(`/api/projects/${projectId}/tasks/${taskId}/comments/${commentId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tasks', projectId] });
      fetchTaskDetails();
    }
  });

  const handleEditSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!title.trim()) {
      setError('Task title is required.');
      return;
    }

    updateTaskMutation.mutate({
      title,
      description: description || null,
      status,
      priority,
      dueDate: dueDate || null,
      estimatedHours: estimatedHours ? parseFloat(estimatedHours) : null,
      actualHours: actualHours ? parseFloat(actualHours) : null,
      tags: tags || '',
      assigneeId: assigneeId || null,
      dependencyIds
    });
  };

  const handleCommentSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!commentText.trim()) return;
    postCommentMutation.mutate(commentText);
  };

  const handleDependencyChange = (tId: string) => {
    setDependencyIds(prev => 
      prev.includes(tId) ? prev.filter(id => id !== tId) : [...prev, tId]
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

  if (loading) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-end bg-slate-950/80 backdrop-blur-sm">
        <div className="w-full max-w-lg bg-slate-900 h-full p-6 flex flex-col justify-center items-center space-y-3">
          <Loader2 className="w-8 h-8 text-purple-500 animate-spin" />
          <p className="text-slate-500 text-xs">Loading task details...</p>
        </div>
      </div>
    );
  }

  if (!task) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-end bg-slate-950/80 backdrop-blur-sm animate-fade-in">
      <div className="w-full max-w-xl bg-slate-900 border-l border-slate-800 h-full flex flex-col justify-between shadow-2xl animate-slide-in relative">
        
        {/* Header */}
        <div className="px-6 py-5 border-b border-slate-800 flex items-center justify-between flex-shrink-0">
          <div className="flex items-center space-x-2.5">
            <CheckSquare className="w-5 h-5 text-purple-400" />
            <span className="text-xs font-semibold text-slate-400 bg-slate-950 px-2.5 py-0.5 rounded border border-slate-850">
              Task Workspace
            </span>
          </div>
          <div className="flex items-center space-x-2">
            {!isEditing && (
              <button 
                onClick={() => setIsEditing(true)}
                className="text-slate-400 hover:text-white hover:bg-slate-800 p-1.5 rounded-lg transition-colors cursor-pointer"
                title="Edit task"
              >
                <Edit className="w-4.5 h-4.5" />
              </button>
            )}
            <button 
              onClick={() => {
                if (window.confirm('Delete this task permanently?')) {
                  deleteTaskMutation.mutate();
                }
              }}
              className="text-slate-500 hover:text-red-400 hover:bg-red-500/10 p-1.5 rounded-lg transition-colors cursor-pointer"
              title="Delete task"
            >
              <Trash2 className="w-4.5 h-4.5" />
            </button>
            <button onClick={onClose} className="text-slate-400 hover:text-white hover:bg-slate-800 p-1.5 rounded-lg transition-colors cursor-pointer">
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="flex-grow overflow-y-auto p-6 space-y-6 custom-scrollbar">
          {isEditing ? (
            /* Editing Mode Form */
            <form onSubmit={handleEditSubmit} className="space-y-4">
              {error && (
                <div className="bg-red-500/10 border border-red-500/25 rounded-xl p-3 flex items-start space-x-2 text-xs text-red-400">
                  <AlertCircle className="w-4.5 h-4.5 flex-shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              <div className="space-y-1.5">
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 font-sans">Task Title *</label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="block w-full px-3.5 py-2 bg-slate-950 border border-slate-800 rounded-xl text-slate-100 focus:outline-none focus:ring-1.5 focus:ring-purple-500/40 text-xs"
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400">Description</label>
                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  rows={2}
                  className="block w-full px-3.5 py-2 bg-slate-950 border border-slate-800 rounded-xl text-slate-100 focus:outline-none focus:ring-1.5 focus:ring-purple-500/40 text-xs resize-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400">Assignee</label>
                  <select
                    value={assigneeId}
                    onChange={(e) => setAssigneeId(e.target.value)}
                    className="block w-full px-3.5 py-2 bg-slate-950 border border-slate-800 rounded-xl text-slate-100 text-xs focus:outline-none"
                  >
                    <option value="">Unassigned</option>
                    {members.map((member) => (
                      <option key={member.user.id} value={member.user.id}>
                        {member.user.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400">Tags</label>
                  <input
                    type="text"
                    value={tags}
                    onChange={(e) => setTags(e.target.value)}
                    className="block w-full px-3.5 py-2 bg-slate-950 border border-slate-800 rounded-xl text-slate-100 text-xs focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400">Priority</label>
                  <select
                    value={priority}
                    onChange={(e: any) => setPriority(e.target.value)}
                    className="block w-full px-3.5 py-2 bg-slate-950 border border-slate-800 rounded-xl text-slate-100 text-xs focus:outline-none"
                  >
                    <option value="LOW">Low</option>
                    <option value="MEDIUM">Medium</option>
                    <option value="HIGH">High</option>
                    <option value="CRITICAL">Critical</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400">Status</label>
                  <select
                    value={status}
                    onChange={(e: any) => setStatus(e.target.value)}
                    className="block w-full px-3.5 py-2 bg-slate-950 border border-slate-800 rounded-xl text-slate-100 text-xs focus:outline-none"
                  >
                    <option value="TODO">To Do</option>
                    <option value="IN_PROGRESS">In Progress</option>
                    <option value="IN_REVIEW">In Review</option>
                    <option value="BLOCKED">Blocked</option>
                    <option value="COMPLETED">Completed</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div className="space-y-1.5">
                  <label className="block text-[10px] font-semibold uppercase tracking-wider text-slate-400">Due Date</label>
                  <input
                    type="date"
                    value={dueDate}
                    onChange={(e) => setDueDate(e.target.value)}
                    className="block w-full px-2.5 py-2 bg-slate-950 border border-slate-800 rounded-xl text-slate-105 text-xs"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="block text-[10px] font-semibold uppercase tracking-wider text-slate-400">Est. Hours</label>
                  <input
                    type="number"
                    step="0.5"
                    value={estimatedHours}
                    onChange={(e) => setEstimatedHours(e.target.value)}
                    className="block w-full px-2.5 py-2 bg-slate-950 border border-slate-800 rounded-xl text-slate-105 text-xs"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="block text-[10px] font-semibold uppercase tracking-wider text-slate-400">Act. Hours</label>
                  <input
                    type="number"
                    step="0.5"
                    value={actualHours}
                    onChange={(e) => setActualHours(e.target.value)}
                    className="block w-full px-2.5 py-2 bg-slate-950 border border-slate-800 rounded-xl text-slate-105 text-xs"
                  />
                </div>
              </div>

              {/* Dependencies Checkboxes */}
              {existingTasks.length > 1 && (
                <div className="space-y-2 pt-2 border-t border-slate-800">
                  <label className="block text-[10px] font-semibold uppercase tracking-wider text-slate-400">Task Dependencies</label>
                  <div className="grid grid-cols-2 gap-2 bg-slate-950 border border-slate-850 p-3 rounded-xl max-h-[100px] overflow-y-auto custom-scrollbar">
                    {existingTasks
                      .filter(t => t.id !== taskId)
                      .map((t) => (
                        <label key={t.id} className="flex items-center space-x-2 text-xs text-slate-355 cursor-pointer hover:text-white select-none">
                          <input
                            type="checkbox"
                            checked={dependencyIds.includes(t.id)}
                            onChange={() => handleDependencyChange(t.id)}
                            className="rounded border-slate-800 text-purple-650"
                          />
                          <span className="truncate">{t.title}</span>
                        </label>
                      ))}
                  </div>
                </div>
              )}

              <div className="pt-4 border-t border-slate-850 flex items-center justify-end space-x-2">
                <button
                  type="button"
                  onClick={() => setIsEditing(false)}
                  className="bg-slate-800 hover:bg-slate-700 text-slate-300 py-2 px-4 rounded-xl text-xs font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={updateTaskMutation.isPending}
                  className="bg-gradient-to-r from-purple-600 to-indigo-600 text-white py-2 px-4 rounded-xl text-xs font-bold flex items-center space-x-1.5 cursor-pointer"
                >
                  {updateTaskMutation.isPending ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <>
                      <Save className="w-3.5 h-3.5" />
                      <span>Save Changes</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          ) : (
            /* Read-only View details */
            <div className="space-y-6">
              <div className="space-y-2">
                <h3 className="text-xl font-extrabold text-white leading-tight">{task.title}</h3>
                <p className="text-slate-400 text-xs leading-relaxed">
                  {task.description || 'No description provided.'}
                </p>
              </div>

              {/* Statuses Metadata */}
              <div className="grid grid-cols-2 gap-4">
                <div className="bg-slate-950/60 border border-slate-900 rounded-xl p-4.5 space-y-1.5">
                  <span className="text-[9px] font-semibold text-slate-500 uppercase block tracking-wider">Timeline</span>
                  <div className="flex items-center space-x-2 text-xs font-medium text-slate-300">
                    <Calendar className="w-4 h-4 text-purple-400" />
                    <span>{task.dueDate ? new Date(task.dueDate).toLocaleDateString() : 'No Deadline'}</span>
                  </div>
                </div>

                <div className="bg-slate-950/60 border border-slate-900 rounded-xl p-4.5 space-y-1.5">
                  <span className="text-[9px] font-semibold text-slate-500 uppercase block tracking-wider">Assignee</span>
                  <div className="flex items-center space-x-2 text-xs font-medium text-slate-300">
                    <User className="w-4 h-4 text-indigo-400" />
                    <span>{task.assignee ? task.assignee.name : 'Unassigned'}</span>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="bg-slate-950/60 border border-slate-900 rounded-xl p-4.5 space-y-1.5">
                  <span className="text-[9px] font-semibold text-slate-500 uppercase block tracking-wider">Est. vs Actual Hours</span>
                  <div className="flex items-center space-x-2 text-xs font-medium text-slate-300">
                    <Clock className="w-4 h-4 text-blue-400" />
                    <span>{task.estimatedHours || 0} hrs / {task.actualHours || 0} hrs</span>
                  </div>
                </div>

                <div className="bg-slate-950/60 border border-slate-900 rounded-xl p-4.5 space-y-1.5">
                  <span className="text-[9px] font-semibold text-slate-500 uppercase block tracking-wider">Priority / Status</span>
                  <div className="flex items-center space-x-2 text-xs font-bold text-slate-300">
                    <AlertTriangle className="w-4 h-4 text-amber-500" />
                    <span>{task.priority} / {task.status.replace('_', ' ')}</span>
                  </div>
                </div>
              </div>

              {/* Tags */}
              {task.tags && (
                <div className="space-y-1.5">
                  <span className="text-[9px] font-semibold text-slate-500 uppercase tracking-wider block">Associated Tags</span>
                  <div className="flex flex-wrap gap-1.5">
                    {task.tags.split(',').map((t, idx) => (
                      <span key={idx} className="text-xs font-bold text-purple-400 bg-purple-500/10 border border-purple-500/20 px-2.5 py-0.5 rounded-full flex items-center space-x-1">
                        <Tag className="w-3 h-3 flex-shrink-0" />
                        <span>{t.trim()}</span>
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* Dependencies List */}
              {task.dependencies.length > 0 && (
                <div className="space-y-1.5">
                  <span className="text-[9px] font-semibold text-slate-500 uppercase tracking-wider block">Prerequisites (Dependencies)</span>
                  <div className="space-y-2">
                    {task.dependencies.map((d) => (
                      <div key={d.id} className="flex items-center space-x-2 text-xs font-semibold text-slate-300 bg-slate-950/80 border border-slate-850 p-2.5 rounded-xl">
                        <Sparkles className="w-3.5 h-3.5 text-purple-400" />
                        <span className="truncate">{d.title}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Comments Panel Thread */}
          <div className="pt-6 border-t border-slate-850 space-y-4">
            <h4 className="text-xs font-bold text-white flex items-center space-x-2">
              <MessageSquare className="w-4 h-4 text-slate-400" />
              <span>Discussion ({comments.length})</span>
            </h4>

            {/* Comment input box */}
            <form onSubmit={handleCommentSubmit} className="flex items-center gap-2">
              <input
                type="text"
                required
                value={commentText}
                onChange={(e) => setCommentText(e.target.value)}
                placeholder="Write a reply..."
                className="flex-grow px-4 py-2.5 bg-slate-950 border border-slate-850 rounded-xl text-slate-100 text-xs focus:outline-none focus:ring-1.5 focus:ring-purple-500/40"
              />
              <button
                type="submit"
                disabled={postCommentMutation.isPending}
                className="bg-purple-600 hover:bg-purple-500 disabled:opacity-50 text-white p-2.5 rounded-xl cursor-pointer transition-colors"
              >
                {postCommentMutation.isPending ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Send className="w-4 h-4" />
                )}
              </button>
            </form>

            {/* Comments List */}
            <div className="space-y-3.5">
              {comments.length === 0 ? (
                <p className="text-[10px] text-slate-600 italic py-2">No comments posted yet. Start the discussion!</p>
              ) : (
                comments.map((comment) => {
                  const isAuthor = comment.authorId === user?.id;
                  return (
                    <div 
                      key={comment.id}
                      className="bg-slate-950/50 border border-slate-900 rounded-xl p-3.5 space-y-2 flex flex-col justify-between"
                    >
                      <div className="flex items-center justify-between text-[10px] text-slate-500">
                        <div className="flex items-center space-x-2 font-bold text-slate-300">
                          <div className="w-6.5 h-6.5 rounded-full bg-slate-900 border border-slate-800 flex items-center justify-center font-bold text-[9px] text-slate-400">
                            {getInitials(comment.author.name)}
                          </div>
                          <span>{comment.author.name}</span>
                        </div>
                        <div className="flex items-center space-x-2">
                          <span>{new Date(comment.createdAt).toLocaleString(undefined, {month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit'})}</span>
                          {isAuthor && (
                            <button
                              onClick={() => {
                                if (window.confirm('Delete your comment?')) {
                                  deleteCommentMutation.mutate(comment.id);
                                }
                              }}
                              className="text-slate-650 hover:text-red-400 p-0.5 rounded transition-colors cursor-pointer"
                              title="Delete comment"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          )}
                        </div>
                      </div>
                      <p className="text-xs text-slate-350 leading-relaxed font-sans pl-8">{comment.content}</p>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
