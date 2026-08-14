import React from 'react';
import { useQuery } from '@tanstack/react-query';
import axios from 'axios';
import { 
  Activity, CheckSquare, Folder, Users, MessageSquare,
  Loader2, AlertCircle, Clock
} from 'lucide-react';

interface ProjectActivity {
  id: string;
  type: string;
  description: string;
  createdAt: string;
  userId: string;
  user: {
    id: string;
    name: string;
    email: string;
  };
}

interface ActivityFeedProps {
  projectId: string;
}

export const ActivityFeed: React.FC<ActivityFeedProps> = ({ projectId }) => {
  const { data, isLoading, error } = useQuery<{ activities: ProjectActivity[] }>({
    queryKey: ['activities', projectId],
    queryFn: async () => {
      const res = await axios.get(`/api/projects/${projectId}/activities`);
      return res.data;
    }
  });

  const activities = data?.activities || [];

  const getActivityIcon = (type: string) => {
    const classes = "w-4 h-4";
    if (type.startsWith('task_')) {
      return <CheckSquare className={`${classes} text-purple-400`} />;
    }
    if (type.startsWith('project_')) {
      return <Folder className={`${classes} text-blue-400`} />;
    }
    if (type.startsWith('member_')) {
      return <Users className={`${classes} text-indigo-400`} />;
    }
    if (type.startsWith('comment_')) {
      return <MessageSquare className={`${classes} text-emerald-400`} />;
    }
    return <Activity className={`${classes} text-slate-400`} />;
  };

  const getRelativeTime = (dateStr: string) => {
    const date = new Date(dateStr);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    return `${diffDays}d ago`;
  };

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center py-10 space-y-2">
        <Loader2 className="w-6 h-6 text-purple-500 animate-spin" />
        <p className="text-slate-500 text-[10px] animate-pulse">Loading updates...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center space-x-2 text-xs text-red-400 py-4">
        <AlertCircle className="w-4 h-4 flex-shrink-0" />
        <span>Failed to load activities</span>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center space-x-2 pb-3 border-b border-slate-900">
        <Activity className="w-4.5 h-4.5 text-purple-400" />
        <h4 className="text-xs font-bold text-white uppercase tracking-wider">Workspace Activity</h4>
      </div>

      {activities.length === 0 ? (
        <p className="text-[10px] text-slate-600 italic py-2">No activity recorded yet.</p>
      ) : (
        <div className="relative pl-4 space-y-5 border-l border-slate-900 py-1.5 max-h-[500px] overflow-y-auto custom-scrollbar">
          {activities.map((activity) => (
            <div key={activity.id} className="relative space-y-1">
              
              {/* Event node icon */}
              <div className="absolute -left-[24.5px] top-0.5 bg-slate-950 border border-slate-900 p-1 rounded-lg">
                {getActivityIcon(activity.type)}
              </div>

              <div className="pl-2 space-y-0.5">
                <p className="text-[11px] text-slate-300 font-medium leading-relaxed font-sans">
                  {activity.description}
                </p>
                <div className="flex items-center space-x-1 text-[9px] text-slate-550">
                  <Clock className="w-2.5 h-2.5 flex-shrink-0" />
                  <span>{getRelativeTime(activity.createdAt)}</span>
                  <span>•</span>
                  <span>by {activity.user.name}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
