import React, { useState, useEffect } from 'react';
import { Calendar, Plus } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';

interface LeaveType {
  id: string;
  name: string;
  color: string;
  max_days_per_year: number;
}

interface LeaveBalance {
  balance: number;
  leave_type_id: string;
}

export default function LeaveRequestForm() {
  const [leaveTypes, setLeaveTypes] = useState<LeaveType[]>([]);
  const [balances, setBalances] = useState<LeaveBalance[]>([]);
  const [formData, setFormData] = useState({
    leave_type_id: '',
    start_date: '',
    end_date: '',
    reason: ''
  });
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState('');
  const [error, setError] = useState('');
  
  const { user } = useAuth();

  useEffect(() => {
    fetchLeaveTypes();
    fetchBalances();
  }, []);

  const fetchLeaveTypes = async () => {
    const { data } = await supabase
      .from('leave_types')
      .select('*')
      .order('name');
    
    if (data) {
      setLeaveTypes(data);
      if (data.length > 0 && !formData.leave_type_id) {
        setFormData(prev => ({ ...prev, leave_type_id: data[0].id }));
      }
    }
  };

  const fetchBalances = async () => {
    if (!user) return;
    
    const { data } = await supabase
      .from('leave_balances')
      .select('balance, leave_type_id')
      .eq('user_id', user.id)
      .eq('year', new Date().getFullYear());
    
    if (data) {
      setBalances(data);
    }
  };

  const calculateDays = (start: string, end: string): number => {
    if (!start || !end) return 0;
    const startDate = new Date(start);
    const endDate = new Date(end);
    const diffTime = Math.abs(endDate.getTime() - startDate.getTime());
    return Math.ceil(diffTime / (1000 * 60 * 60 * 24)) + 1;
  };

  const getAvailableBalance = (leaveTypeId: string): number => {
    const balance = balances.find(b => b.leave_type_id === leaveTypeId);
    return balance?.balance || 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    setLoading(true);
    setError('');
    setSuccess('');

    const daysRequested = calculateDays(formData.start_date, formData.end_date);
    const availableBalance = getAvailableBalance(formData.leave_type_id);

    if (daysRequested > availableBalance) {
      setError(`Insufficient leave balance. You have ${availableBalance} days available.`);
      setLoading(false);
      return;
    }

    // Get manager for the user's department
    const { data: profile } = await supabase
      .from('user_profiles')
      .select('department_id')
      .eq('id', user.id)
      .single();

    if (profile?.department_id) {
      const { data: department } = await supabase
        .from('departments')
        .select('manager_id')
        .eq('id', profile.department_id)
        .single();

      const { error } = await supabase
        .from('leave_requests')
        .insert({
          user_id: user.id,
          leave_type_id: formData.leave_type_id,
          start_date: formData.start_date,
          end_date: formData.end_date,
          days_requested: daysRequested,
          reason: formData.reason,
          manager_id: department?.manager_id
        });

      if (error) {
        setError(error.message);
      } else {
        setSuccess('Leave request submitted successfully!');
        setFormData({
          leave_type_id: leaveTypes[0]?.id || '',
          start_date: '',
          end_date: '',
          reason: ''
        });
      }
    } else {
      setError('Unable to find your manager. Please contact HR.');
    }

    setLoading(false);
  };

  const selectedLeaveType = leaveTypes.find(lt => lt.id === formData.leave_type_id);
  const availableBalance = getAvailableBalance(formData.leave_type_id);
  const requestedDays = calculateDays(formData.start_date, formData.end_date);

  return (
    <div className="p-6">
      <div className="max-w-2xl">
        <div className="flex items-center mb-6">
          <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center mr-4">
            <Plus className="w-5 h-5 text-blue-600" />
          </div>
          <div>
            <h2 className="text-2xl font-semibold text-gray-900">Request Leave</h2>
            <p className="text-gray-600">Submit a new leave request</p>
          </div>
        </div>

        <div className="bg-white rounded-lg border border-gray-200 p-6">
          <form onSubmit={handleSubmit} className="space-y-6">
            {error && (
              <div className="bg-red-50 border border-red-200 text-red-600 px-4 py-3 rounded-lg text-sm">
                {error}
              </div>
            )}

            {success && (
              <div className="bg-green-50 border border-green-200 text-green-600 px-4 py-3 rounded-lg text-sm">
                {success}
              </div>
            )}

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Leave Type
              </label>
              <select
                value={formData.leave_type_id}
                onChange={(e) => setFormData(prev => ({ ...prev, leave_type_id: e.target.value }))}
                required
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                {leaveTypes.map((type) => (
                  <option key={type.id} value={type.id}>
                    {type.name}
                  </option>
                ))}
              </select>
              {selectedLeaveType && (
                <div className="mt-2 flex items-center text-sm text-gray-600">
                  <div 
                    className="w-3 h-3 rounded-full mr-2"
                    style={{ backgroundColor: selectedLeaveType.color }}
                  ></div>
                  Available: {availableBalance} days
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Start Date
                </label>
                <input
                  type="date"
                  value={formData.start_date}
                  onChange={(e) => setFormData(prev => ({ ...prev, start_date: e.target.value }))}
                  required
                  min={new Date().toISOString().split('T')[0]}
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  End Date
                </label>
                <input
                  type="date"
                  value={formData.end_date}
                  onChange={(e) => setFormData(prev => ({ ...prev, end_date: e.target.value }))}
                  required
                  min={formData.start_date || new Date().toISOString().split('T')[0]}
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>
            </div>

            {formData.start_date && formData.end_date && (
              <div className="bg-blue-50 border border-blue-200 p-4 rounded-lg">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-blue-700">Days requested:</span>
                  <span className="font-semibold text-blue-900">{requestedDays} days</span>
                </div>
                {requestedDays > availableBalance && (
                  <div className="mt-2 text-red-600 text-sm">
                    ⚠️ Insufficient balance ({availableBalance} days available)
                  </div>
                )}
              </div>
            )}

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Reason
              </label>
              <textarea
                value={formData.reason}
                onChange={(e) => setFormData(prev => ({ ...prev, reason: e.target.value }))}
                rows={4}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="Please provide a reason for your leave request..."
              />
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={loading || requestedDays > availableBalance}
                className="bg-blue-600 hover:bg-blue-700 disabled:bg-gray-400 text-white font-medium py-3 px-6 rounded-lg transition-colors focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
              >
                {loading ? 'Submitting...' : 'Submit Request'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}