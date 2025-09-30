// Database type definitions for the custom schema
export interface User {
  user_id: string;
  username: string;
  password_hash: string;
  name: string;
  role: 'admin' | 'manager' | 'employee';
  department_id: string | null;
  created_at: string;
}

export interface Department {
  department_id: string;
  name: string;
  manager_id: string | null;
  created_at: string;
}

export interface LeaveRequest {
  request_id: string;
  user_id: string;
  leave_type: string;
  start_date: string;
  end_date: string;
  reason: string | null;
  status: 'pending' | 'approved' | 'rejected';
  manager_id: string | null;
  created_at: string;
}

export interface LeavePolicy {
  policy_id: string;
  leave_type: string;
  accrual_rate: number;
  max_days: number;
  carry_forward: boolean;
  department_id: string | null;
  created_at: string;
}

export interface Role {
  role_id: string;
  role_name: string;
  permissions: Record<string, string[]>;
  created_at: string;
}

// Extended types with relations
export interface UserWithDepartment extends User {
  department?: Department;
}

export interface LeaveRequestWithDetails extends LeaveRequest {
  user?: User;
  manager?: User;
}

export interface DepartmentWithManager extends Department {
  manager?: User;
}

export interface LeavePolicyWithDepartment extends LeavePolicy {
  department?: Department;
}