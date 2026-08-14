import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import axios from 'axios';
import { 
  Calendar, CheckSquare, Plus, Clock, MessageSquare, 
  Sparkles, User, Loader2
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

interface TaskBoardProps {
  projectId: string;
  onOpenTaskDetails: (task: Task) => void;
  onOpenCreateTask: () => void;
}

const COLUMNS: { id: Task['status']; title: string; color: string; border: string; glow: string }[] = [
  { id: 'TODO', title: 'To Do', color: 'text-slate-400 bg-slate-900/30', border: 'border-slate-850', glow: 'group-hover:bg-slate-400/5' },
  { id: 'IN_PROGRESS', title: 'In Progress', color: 'text-blue-400 bg-blue-500/5', border: 'border-blue-950/40', glow: 'group-hover:bg-blue-500/5' },
  { id: 'IN_REVIEW', title: 'In Review', color: 'text-purple-400 bg-purple-500/5', border: 'border-purple-950/40', glow: 'group-hover:bg-purple-500/5' },
  { id: 'BLOCKED', title: 'Blocked', color: 'text-red-400 bg-red-500/5', border: 'border-red-950/40', glow: 'group-hover:bg-red-500/5' },
  { id: 'COMPLETED', title: 'Completed', color: 'text-emerald-400 bg-emerald-500/5', border: 'border-emerald-950/40', glow: 'group-hover:bg-emerald-500/5' },
];

export const TaskBoard: React.FC<TaskBoardProps> = ({ 
  projectId, 
  onOpenTaskDetails,
  onOpenCreateTask 
}) => {
  const queryClient = useQueryClient();
  const [activeDragId, setActiveDragId] = useState<string | null>(null);

  // Fetch tasks
  const { data, isLoading } = useQuery<{ tasks: Task[] }>({
    queryKey: ['tasks', projectId],
    queryFn: async () => {
      const res = await axios.get(`/api/projects/${projectId}/tasks`);
      return res.data;
    }
  });

  const tasks = data?.tasks || [];

  // Update task status mutation (for drag & drop)
  const updateTaskStatusMutation = useMutation({
    mutationFn: async ({ taskId, status }: { taskId: string; status: Task['status'] }) => {
      const res = await axios.patch(`/api/projects/${projectId}/tasks/${taskId}`, { status });
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tasks', projectId] });
      queryClient.invalidateQueries({ queryKey: ['activities', projectId] });
    }
  });

  // HTML5 Drag and Drop handlers
  const handleDragStart = (e: React.DragEvent, taskId: string) => {
    e.dataTransfer.setData('text/plain', taskId);
    setActiveDragId(taskId);
  };

  const handleDragEnd = () => {
    setActiveDragId(null);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
  };

  const handleDrop = (e: React.DragEvent, targetStatus: Task['status']) => {
    e.preventDefault();
    const taskId = e.dataTransfer.getData('text/plain');
    if (taskId) {
      const draggedTask = tasks.find(t => t.id === taskId);
      if (draggedTask && draggedTask.status !== targetStatus) {
        updateTaskStatusMutation.mutate({ taskId, status: targetStatus });
      }
    }
    setActiveDragId(null);
  };

  const getPriorityColor = (priority: Task['priority']) => {
    switch (priority) {
      case 'CRITICAL': return 'bg-red-500/10 text-red-400 border-red-500/25';
      case 'HIGH': return 'bg-amber-500/10 text-amber-400 border-amber-500/25';
      case 'MEDIUM': return 'bg-blue-500/10 text-blue-400 border-blue-500/25';
      case 'LOW': return 'bg-slate-500/10 text-slate-400 border-slate-800';
      default: return 'bg-slate-500/10 text-slate-400 border-slate-800';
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

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center py-20 space-y-4 bg-slate-900/10 border border-slate-900/60 rounded-3xl">
        <Loader2 className="w-8 h-8 text-purple-500 animate-spin" />
        <p className="text-slate-500 text-sm animate-pulse">Loading board tasks...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Board Header Actions */}
      <div className="flex items-center justify-between pb-4 border-b border-slate-900">
        <div className="flex items-center space-x-2">
          <CheckSquare className="w-5 h-5 text-purple-400" />
          <h3 className="text-md font-bold text-white">Project Tasks</h3>
        </div>
        <button
          onClick={onOpenCreateTask}
          className="flex items-center justify-center space-x-1.5 bg-slate-900 hover:bg-slate-850 hover:text-white border border-slate-850 text-slate-300 px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer active:scale-95"
        >
          <Plus className="w-4 h-4" />
          <span>Add Task</span>
        </button>
      </div>

      {/* Board Columns Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-4.5 items-start">
        {COLUMNS.map((column) => {
          const columnTasks = tasks.filter(t => t.status === column.id);

          return (
            <div 
              key={column.id}
              onDragOver={handleDragOver}
              onDrop={(e) => handleDrop(e, column.id)}
              className={`rounded-2xl border border-slate-900/80 bg-slate-900/10 flex flex-col max-h-[700px] shadow-sm`}
            >
              {/* Column Header */}
              <div className={`p-4 border-b border-slate-900/80 flex items-center justify-between`}>
                <div className="flex items-center space-x-2">
                  <span className={`w-2 h-2 rounded-full ${
                    column.id === 'TODO' ? 'bg-slate-400' :
                    column.id === 'IN_PROGRESS' ? 'bg-blue-400' :
                    column.id === 'IN_REVIEW' ? 'bg-purple-400' :
                    column.id === 'BLOCKED' ? 'bg-red-400' : 'bg-emerald-400'
                  }`} />
                  <h4 className="text-xs font-bold text-slate-300">{column.title}</h4>
                </div>
                <span className="text-[10px] font-bold text-slate-500 bg-slate-950 border border-slate-900/80 px-2 py-0.5 rounded-md">
                  {columnTasks.length}
                </span>
              </div>

              {/* Cards List Container */}
              <div className="p-3.5 space-y-3.5 overflow-y-auto min-h-[250px] max-h-[600px] custom-scrollbar">
                {columnTasks.length === 0 ? (
                  <div className="text-center py-10 border border-dashed border-slate-900/40 rounded-xl text-slate-600 text-[10px] uppercase font-bold tracking-wider select-none">
                    Empty Column
                  </div>
                ) : (
                  columnTasks.map((task) => (
                    <div
                      key={task.id}
                      draggable
                      onDragStart={(e) => handleDragStart(e, task.id)}
                      onDragEnd={handleDragEnd}
                      onClick={() => onOpenTaskDetails(task)}
                      className={`bg-slate-900/50 border border-slate-900 rounded-xl p-4 shadow hover:border-slate-800 transition-all duration-200 cursor-grab active:cursor-grabbing relative overflow-hidden group ${
                        activeDragId === task.id ? 'opacity-30 border-dashed border-purple-500/50' : ''
                      }`}
                    >
                      {/* Interactive Column Hover Glow */}
                      <div className={`absolute top-0 right-0 w-24 h-24 rounded-full blur-2xl pointer-events-none transition-all duration-500 ${column.glow}`}></div>

                      <div className="relative z-10 space-y-3">
                        <div className="flex items-center justify-between">
                          <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded border uppercase tracking-wider ${getPriorityColor(task.priority)}`}>
                            {task.priority}
                          </span>
                          
                          {/* Assignee Avatar */}
                          {task.assignee ? (
                            <div 
                              className="w-5.5 h-5.5 rounded-full bg-slate-950 border border-slate-850 flex items-center justify-center font-bold text-[9px] text-slate-300"
                              title={`Assigned to ${task.assignee.name}`}
                            >
                              {getInitials(task.assignee.name)}
                            </div>
                          ) : (
                            <div className="w-5.5 h-5.5 rounded-full border border-dashed border-slate-850 flex items-center justify-center text-slate-600" title="Unassigned">
                              <User className="w-3 h-3" />
                            </div>
                          )}
                        </div>

                        {/* Title & tags */}
                        <div className="space-y-1">
                          <h5 className="text-xs font-bold text-slate-200 group-hover:text-purple-400 transition-colors leading-snug">
                            {task.title}
                          </h5>
                          {task.tags && (
                            <div className="flex flex-wrap gap-1">
                              {task.tags.split(',').map((tag, idx) => (
                                <span key={idx} className="text-[8px] font-semibold text-slate-500 bg-slate-950 px-1.5 py-0.5 rounded border border-slate-900">
                                  #{tag.trim()}
                                </span>
                              ))}
                            </div>
                          )}
                        </div>

                        {/* Bottom Metadata Indicators */}
                        <div className="pt-2.5 border-t border-slate-950 flex items-center justify-between text-[9px] text-slate-500">
                          <div className="flex items-center space-x-2">
                            {task.dueDate && (
                              <div className="flex items-center space-x-1">
                                <Calendar className="w-3 h-3 text-slate-550" />
                                <span>{new Date(task.dueDate).toLocaleDateString(undefined, {month: 'short', day: 'numeric'})}</span>
                              </div>
                            )}
                            {task.estimatedHours && (
                              <div className="flex items-center space-x-1">
                                <Clock className="w-3 h-3 text-slate-550" />
                                <span>{task.estimatedHours}h</span>
                              </div>
                            )}
                          </div>
                          <div className="flex items-center space-x-2.5">
                            {task.dependencies.length > 0 && (
                              <div className="flex items-center space-x-0.5" title={`${task.dependencies.length} dependencies`}>
                                <Sparkles className="w-3 h-3 text-purple-500/80" />
                                <span className="font-bold text-[9px]">{task.dependencies.length}</span>
                              </div>
                            )}
                            {task.comments.length > 0 && (
                              <div className="flex items-center space-x-0.5" title={`${task.comments.length} comments`}>
                                <MessageSquare className="w-3 h-3 text-slate-550" />
                                <span className="font-bold text-[9px]">{task.comments.length}</span>
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
