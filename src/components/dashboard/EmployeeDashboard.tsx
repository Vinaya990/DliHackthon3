import React, { useState, useEffect } from 'react';
import { Calendar, Clock, CheckCircle, XCircle } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';

interface EmployeeStats {
  totalBalance: number;
  usedLeave: number;
  pendingRequests: number;
  approvedRequests: number;
}

interface LeaveBalance {
  leave_type: {
    name: string;
    color: string;
  };
  balance: number;
  used: number;
}

export default function EmployeeDashboard() {
  const [stats, setStats] = useState<EmployeeStats>({
    totalBalance: 0,
    usedLeave: 0,
    pendingRequests: 0,
    approvedRequests: 0
  });
  const [leaveBalances, setLeaveBalances] = useState<LeaveBalance[]>([]);
  const [loading, setLoading] = useState(true);
  const { user } = useAuth();

  useEffect(() => {
    if (user) {
      fetchEmployeeStats();
      fetchLeaveBalances();
    }
  }, [user]);

  const fetchEmployeeStats = async () => {
    try {
      const [balanceQuery, pendingCount, approvedCount] = await Promise.all([
        supabase
          .from('leave_balances')
          .select('balance, used')
          .eq('user_id', user!.id)
          .eq('year', new Date().getFullYear()),
        supabase
          .from('leave_requests')
          .select('id', { count: 'exact' })
          .eq('user_id', user!.id)
          .eq('status', 'pending'),
        supabase
          .from('leave_requests')
          .select('id', { count: 'exact' })
          .eq('user_id', user!.id)
          .eq('status', 'approved')
      ]);

      const balances = balanceQuery.data || [];
      const totalBalance = balances.reduce((sum, b) => sum + b.balance, 0);
      const totalUsed = balances.reduce((sum, b) => sum + b.used, 0);

      setStats({
        totalBalance,
        usedLeave: totalUsed,
        pendingRequests: pendingCount.count || 0,
        approvedRequests: approvedCount.count || 0
      });
    } catch (error) {
      console.error('Error fetching employee stats:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchLeaveBalances = async () => {
    try {
      const { data } = await supabase
        .from('leave_balances')
        .select(`
          balance,
          used,
          leave_types (
            name,
            color
          )
        `)
        .eq('user_id', user!.id)
        .eq('year', new Date().getFullYear());

      if (data) {
        setLeaveBalances(data.map(item => ({
          leave_type: {
            name: item.leave_types?.name || 'Unknown',
            color: item.leave_types?.color || '#3B82F6'
          },
          balance: item.balance,
          used: item.used
        })));
      }
    } catch (error) {
      console.error('Error fetching leave balances:', error);
    }
  };

  const statCards = [
    {
      title: 'Available Leave',
      value: stats.totalBalance,
      icon: Calendar,
      color: 'bg-blue-500',
      bgColor: 'bg-blue-50',
      textColor: 'text-blue-600'
    },
    {
      title: 'Used This Year',
      value: stats.usedLeave,
      icon: CheckCircle,
      color: 'bg-green-500',
      bgColor: 'bg-green-50',
      textColor: 'text-green-600'
    },
    {
      title: 'Pending Requests',
      value: stats.pendingRequests,
      icon: Clock,
      color: 'bg-orange-500',
      bgColor: 'bg-orange-50',
      textColor: 'text-orange-600'
    },
    {
      title: 'Approved This Year',
      value: stats.approvedRequests,
      icon: CheckCircle,
      color: 'bg-purple-500',
      bgColor: 'bg-purple-50',
      textColor: 'text-purple-600'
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
        <h2 className="text-xl font-semibold text-gray-900 mb-2">My Dashboard</h2>
        <p className="text-gray-600">Overview of your leave balance and requests</p>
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
          <h3 className="text-lg font-medium text-gray-900 mb-4">Leave Balance Breakdown</h3>
          <div className="space-y-4">
            {leaveBalances.map((balance, index) => (
              <div key={index} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                <div className="flex items-center">
                  <div 
                    className="w-4 h-4 rounded-full mr-3"
                    style={{ backgroundColor: balance.leave_type.color }}
                  ></div>
                  <span className="font-medium text-gray-900">{balance.leave_type.name}</span>
                </div>
                <div className="text-right">
                  <div className="font-semibold text-gray-900">{balance.balance} days</div>
                  <div className="text-sm text-gray-500">{balance.used} used</div>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white rounded-lg border border-gray-200 p-6">
          <h3 className="text-lg font-medium text-gray-900 mb-4">Quick Actions</h3>
          <div className="space-y-3">
            <button className="w-full text-left p-3 bg-gray-50 hover:bg-gray-100 rounded-lg transition-colors">
              <div className="font-medium text-gray-900">Request Leave</div>
              <div className="text-sm text-gray-500">Submit a new leave request</div>
            </button>
            <button className="w-full text-left p-3 bg-gray-50 hover:bg-gray-100 rounded-lg transition-colors">
              <div className="font-medium text-gray-900">View My Requests</div>
              <div className="text-sm text-gray-500">Check status of your applications</div>
            </button>
            <button className="w-full text-left p-3 bg-gray-50 hover:bg-gray-100 rounded-lg transition-colors">
              <div className="font-medium text-gray-900">Leave Calendar</div>
              <div className="text-sm text-gray-500">View your scheduled time off</div>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}