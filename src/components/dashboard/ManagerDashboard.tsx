import React, { useState, useEffect } from 'react';
import { Users, Clock, CheckCircle, XCircle } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';

interface TeamStats {
  teamSize: number;
  pendingRequests: number;
  approvedRequests: number;
  rejectedRequests: number;
}

export default function ManagerDashboard() {
  const [stats, setStats] = useState<TeamStats>({
    teamSize: 0,
    pendingRequests: 0,
    approvedRequests: 0,
    rejectedRequests: 0
  });
  const [loading, setLoading] = useState(true);
  const { user } = useAuth();

  useEffect(() => {
    if (user) {
      fetchTeamStats();
    }
  }, [user]);

  const fetchTeamStats = async () => {
    try {
      // Get manager's department
      const { data: department } = await supabase
        .from('departments')
        .select('id')
        .eq('manager_id', user!.id)
        .single();

      if (department) {
        const [teamCount, pendingCount, approvedCount, rejectedCount] = await Promise.all([
          supabase
            .from('user_profiles')
            .select('id', { count: 'exact' })
            .eq('department_id', department.id),
          supabase
            .from('leave_requests')
            .select('id', { count: 'exact' })
            .eq('status', 'pending')
            .eq('manager_id', user!.id),
          supabase
            .from('leave_requests')
            .select('id', { count: 'exact' })
            .eq('status', 'approved')
            .eq('manager_id', user!.id),
          supabase
            .from('leave_requests')
            .select('id', { count: 'exact' })
            .eq('status', 'rejected')
            .eq('manager_id', user!.id)
        ]);

        setStats({
          teamSize: teamCount.count || 0,
          pendingRequests: pendingCount.count || 0,
          approvedRequests: approvedCount.count || 0,
          rejectedRequests: rejectedCount.count || 0
        });
      }
    } catch (error) {
      console.error('Error fetching team stats:', error);
    } finally {
      setLoading(false);
    }
  };

  const statCards = [
    {
      title: 'Team Size',
      value: stats.teamSize,
      icon: Users,
      color: 'bg-blue-500',
      bgColor: 'bg-blue-50',
      textColor: 'text-blue-600'
    },
    {
      title: 'Pending Reviews',
      value: stats.pendingRequests,
      icon: Clock,
      color: 'bg-orange-500',
      bgColor: 'bg-orange-50',
      textColor: 'text-orange-600'
    },
    {
      title: 'Approved',
      value: stats.approvedRequests,
      icon: CheckCircle,
      color: 'bg-green-500',
      bgColor: 'bg-green-50',
      textColor: 'text-green-600'
    },
    {
      title: 'Rejected',
      value: stats.rejectedRequests,
      icon: XCircle,
      color: 'bg-red-500',
      bgColor: 'bg-red-50',
      textColor: 'text-red-600'
    }
  ];

  if (loading) {
    return (
      <div className="p-6">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="bg-white rounded-lg border border-gray-200 p-6 animate-pulse">
              <div className="flex items-center">
                <div className="w-12 h-12 bg-gray-200 rounded-lg"></div>
                <div className="ml-4 flex-1">
                  <div className="h-4 bg-gray-200 rounded w-24 mb-2"></div>
                  <div className="h-6 bg-gray-200 rounded w-16"></div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      <div>
        <h2 className="text-xl font-semibold text-gray-900 mb-2">Team Overview</h2>
        <p className="text-gray-600">Your team's leave management dashboard</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {statCards.map((card, index) => {
          const Icon = card.icon;
          return (
            <div key={index} className="bg-white rounded-lg border border-gray-200 p-6 hover:shadow-lg transition-shadow">
              <div className="flex items-center">
                <div className={`w-12 h-12 ${card.bgColor} rounded-lg flex items-center justify-center`}>
                  <Icon className={`w-6 h-6 ${card.textColor}`} />
                </div>
                <div className="ml-4">
                  <p className="text-sm text-gray-600">{card.title}</p>
                  <p className="text-2xl font-semibold text-gray-900">{card.value}</p>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-lg border border-gray-200 p-6">
          <h3 className="text-lg font-medium text-gray-900 mb-4">Upcoming Team Leave</h3>
          <div className="space-y-4">
            <p className="text-gray-500 text-center py-8">No upcoming leave scheduled</p>
          </div>
        </div>

        <div className="bg-white rounded-lg border border-gray-200 p-6">
          <h3 className="text-lg font-medium text-gray-900 mb-4">Quick Actions</h3>
          <div className="space-y-3">
            <button className="w-full text-left p-3 bg-gray-50 hover:bg-gray-100 rounded-lg transition-colors">
              <div className="font-medium text-gray-900">Review Requests</div>
              <div className="text-sm text-gray-500">Approve or reject team leave requests</div>
            </button>
            <button className="w-full text-left p-3 bg-gray-50 hover:bg-gray-100 rounded-lg transition-colors">
              <div className="font-medium text-gray-900">View Team Calendar</div>
              <div className="text-sm text-gray-500">Check team availability</div>
            </button>
            <button className="w-full text-left p-3 bg-gray-50 hover:bg-gray-100 rounded-lg transition-colors">
              <div className="font-medium text-gray-900">Generate Reports</div>
              <div className="text-sm text-gray-500">Export team leave reports</div>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}