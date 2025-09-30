import { createClient } from '@supabase/supabase-js';
import type { User, Department, LeaveRequest, LeavePolicy, Role } from './database-types';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || '';
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || '';

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

// Custom database interface for the new schema
export type CustomDatabase = {
  public: {
    Tables: {
      users: {
        Row: User;
        Insert: Omit<User, 'user_id' | 'created_at'> & {
          user_id?: string;
          created_at?: string;
        };
        Update: Partial<Omit<User, 'user_id' | 'created_at'>>;
      };
      departments: {
        Row: Department;
        Insert: Omit<Department, 'department_id' | 'created_at'> & {
          department_id?: string;
          created_at?: string;
        };
        Update: Partial<Omit<Department, 'department_id' | 'created_at'>>;
      };
      leave_requests: {
        Row: LeaveRequest;
        Insert: Omit<LeaveRequest, 'request_id' | 'created_at'> & {
          request_id?: string;
          created_at?: string;
        };
        Update: Partial<Omit<LeaveRequest, 'request_id' | 'created_at'>>;
      };
      leave_policies: {
        Row: LeavePolicy;
        Insert: Omit<LeavePolicy, 'policy_id' | 'created_at'> & {
          policy_id?: string;
          created_at?: string;
        };
        Update: Partial<Omit<LeavePolicy, 'policy_id' | 'created_at'>>;
      };
      roles: {
        Row: Role;
        Insert: Omit<Role, 'role_id' | 'created_at'> & {
          role_id?: string;
          created_at?: string;
        };
        Update: Partial<Omit<Role, 'role_id' | 'created_at'>>;
      };
    };
  };
};

// Helper functions for common database operations
export class DatabaseService {
  // User operations
  static async createUser(userData: CustomDatabase['public']['Tables']['users']['Insert']) {
    return await supabase
      .from('users')
      .insert(userData)
      .select()
      .single();
  }

  static async getUserById(userId: string) {
    return await supabase
      .from('users')
      .select(`
        *,
        department:departments(*)
      `)
      .eq('user_id', userId)
      .single();
  }

  static async getUserByUsername(username: string) {
    return await supabase
      .from('users')
      .select('*')
      .eq('username', username)
      .single();
  }

  static async getAllUsers() {
    return await supabase
      .from('users')
      .select(`
        *,
        department:departments(*)
      `)
      .order('name');
  }

  // Department operations
  static async getAllDepartments() {
    return await supabase
      .from('departments')
      .select(`
        *,
        manager:users(user_id, name, username)
      `)
      .order('name');
  }

  static async createDepartment(departmentData: CustomDatabase['public']['Tables']['departments']['Insert']) {
    return await supabase
      .from('departments')
      .insert(departmentData)
      .select()
      .single();
  }

  // Leave request operations
  static async createLeaveRequest(requestData: CustomDatabase['public']['Tables']['leave_requests']['Insert']) {
    return await supabase
      .from('leave_requests')
      .insert(requestData)
      .select()
      .single();
  }

  static async getLeaveRequestsByUser(userId: string) {
    return await supabase
      .from('leave_requests')
      .select(`
        *,
        manager:users!leave_requests_manager_id_fkey(user_id, name, username)
      `)
      .eq('user_id', userId)
      .order('created_at', { ascending: false });
  }

  static async getLeaveRequestsByManager(managerId: string) {
    return await supabase
      .from('leave_requests')
      .select(`
        *,
        user:users!leave_requests_user_id_fkey(user_id, name, username)
      `)
      .eq('manager_id', managerId)
      .order('created_at', { ascending: false });
  }

  static async updateLeaveRequestStatus(requestId: string, status: 'approved' | 'rejected', managerComments?: string) {
    return await supabase
      .from('leave_requests')
      .update({ 
        status,
        ...(managerComments && { manager_comments: managerComments })
      })
      .eq('request_id', requestId)
      .select()
      .single();
  }

  // Leave policy operations
  static async getLeavePoliciesByDepartment(departmentId: string) {
    return await supabase
      .from('leave_policies')
      .select('*')
      .eq('department_id', departmentId)
      .order('leave_type');
  }

  static async getAllLeavePolicies() {
    return await supabase
      .from('leave_policies')
      .select(`
        *,
        department:departments(*)
      `)
      .order('leave_type');
  }

  static async createLeavePolicy(policyData: CustomDatabase['public']['Tables']['leave_policies']['Insert']) {
    return await supabase
      .from('leave_policies')
      .insert(policyData)
      .select()
      .single();
  }

  // Role operations
  static async getAllRoles() {
    return await supabase
      .from('roles')
      .select('*')
      .order('role_name');
  }

  static async getRoleByName(roleName: string) {
    return await supabase
      .from('roles')
      .select('*')
      .eq('role_name', roleName)
      .single();
  }

  // Dashboard statistics
  static async getDashboardStats() {
    const [usersCount, departmentsCount, pendingRequestsCount, totalRequestsCount] = await Promise.all([
      supabase.from('users').select('user_id', { count: 'exact' }),
      supabase.from('departments').select('department_id', { count: 'exact' }),
      supabase.from('leave_requests').select('request_id', { count: 'exact' }).eq('status', 'pending'),
      supabase.from('leave_requests').select('request_id', { count: 'exact' })
    ]);

    return {
      totalUsers: usersCount.count || 0,
      totalDepartments: departmentsCount.count || 0,
      pendingRequests: pendingRequestsCount.count || 0,
      totalRequests: totalRequestsCount.count || 0
    };
  }

  // Team statistics for managers
  static async getTeamStats(managerId: string) {
    // Get manager's department
    const { data: managerDept } = await supabase
      .from('departments')
      .select('department_id')
      .eq('manager_id', managerId)
      .single();

    if (!managerDept) {
      return {
        teamSize: 0,
        pendingRequests: 0,
        approvedRequests: 0,
        rejectedRequests: 0
      };
    }

    const [teamCount, pendingCount, approvedCount, rejectedCount] = await Promise.all([
      supabase
        .from('users')
        .select('user_id', { count: 'exact' })
        .eq('department_id', managerDept.department_id),
      supabase
        .from('leave_requests')
        .select('request_id', { count: 'exact' })
        .eq('manager_id', managerId)
        .eq('status', 'pending'),
      supabase
        .from('leave_requests')
        .select('request_id', { count: 'exact' })
        .eq('manager_id', managerId)
        .eq('status', 'approved'),
      supabase
        .from('leave_requests')
        .select('request_id', { count: 'exact' })
        .eq('manager_id', managerId)
        .eq('status', 'rejected')
    ]);

    return {
      teamSize: teamCount.count || 0,
      pendingRequests: pendingCount.count || 0,
      approvedRequests: approvedCount.count || 0,
      rejectedRequests: rejectedCount.count || 0
    };
  }
}