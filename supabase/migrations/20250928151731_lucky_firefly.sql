/*
  # Custom Leave Management Database Schema

  1. New Tables
    - `users`
      - `user_id` (uuid, primary key)
      - `username` (text, unique)
      - `password_hash` (text)
      - `name` (text)
      - `role` (text)
      - `department_id` (uuid, references departments)
      - `created_at` (timestamp)
      
    - `departments`
      - `department_id` (uuid, primary key)
      - `name` (text)
      - `manager_id` (uuid, references users)
      - `created_at` (timestamp)
      
    - `leave_requests`
      - `request_id` (uuid, primary key)
      - `user_id` (uuid, references users)
      - `leave_type` (text)
      - `start_date` (date)
      - `end_date` (date)
      - `reason` (text)
      - `status` (text)
      - `manager_id` (uuid, references users)
      - `created_at` (timestamp)
      
    - `leave_policies`
      - `policy_id` (uuid, primary key)
      - `leave_type` (text)
      - `accrual_rate` (numeric)
      - `max_days` (integer)
      - `carry_forward` (boolean)
      - `department_id` (uuid, references departments)
      - `created_at` (timestamp)
      
    - `roles`
      - `role_id` (uuid, primary key)
      - `role_name` (text)
      - `permissions` (jsonb)
      - `created_at` (timestamp)

  2. Security
    - Enable RLS on all tables
    - Add policies for role-based access control
    - Create indexes for performance
*/

-- Drop existing tables if they exist (for clean migration)
DROP TABLE IF EXISTS leave_requests CASCADE;
DROP TABLE IF EXISTS leave_policies CASCADE;
DROP TABLE IF EXISTS users CASCADE;
DROP TABLE IF EXISTS departments CASCADE;
DROP TABLE IF EXISTS roles CASCADE;

-- Create roles table first
CREATE TABLE IF NOT EXISTS roles (
  role_id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  role_name text UNIQUE NOT NULL,
  permissions jsonb DEFAULT '{}',
  created_at timestamptz DEFAULT now()
);

-- Create departments table
CREATE TABLE IF NOT EXISTS departments (
  department_id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  manager_id uuid,
  created_at timestamptz DEFAULT now()
);

-- Create users table
CREATE TABLE IF NOT EXISTS users (
  user_id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  username text UNIQUE NOT NULL,
  password_hash text NOT NULL,
  name text NOT NULL,
  role text NOT NULL,
  department_id uuid REFERENCES departments(department_id),
  created_at timestamptz DEFAULT now()
);

-- Add foreign key constraint for department manager
ALTER TABLE departments 
ADD CONSTRAINT fk_departments_manager 
FOREIGN KEY (manager_id) REFERENCES users(user_id);

-- Create leave_requests table
CREATE TABLE IF NOT EXISTS leave_requests (
  request_id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users(user_id),
  leave_type text NOT NULL,
  start_date date NOT NULL,
  end_date date NOT NULL,
  reason text,
  status text DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  manager_id uuid REFERENCES users(user_id),
  created_at timestamptz DEFAULT now()
);

-- Create leave_policies table
CREATE TABLE IF NOT EXISTS leave_policies (
  policy_id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  leave_type text NOT NULL,
  accrual_rate numeric DEFAULT 2.5,
  max_days integer DEFAULT 30,
  carry_forward boolean DEFAULT false,
  department_id uuid REFERENCES departments(department_id),
  created_at timestamptz DEFAULT now()
);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_users_username ON users(username);
CREATE INDEX IF NOT EXISTS idx_users_role ON users(role);
CREATE INDEX IF NOT EXISTS idx_users_department ON users(department_id);
CREATE INDEX IF NOT EXISTS idx_leave_requests_user ON leave_requests(user_id);
CREATE INDEX IF NOT EXISTS idx_leave_requests_status ON leave_requests(status);
CREATE INDEX IF NOT EXISTS idx_leave_requests_manager ON leave_requests(manager_id);
CREATE INDEX IF NOT EXISTS idx_leave_requests_dates ON leave_requests(start_date, end_date);
CREATE INDEX IF NOT EXISTS idx_leave_policies_type ON leave_policies(leave_type);
CREATE INDEX IF NOT EXISTS idx_leave_policies_department ON leave_policies(department_id);

-- Enable RLS on all tables
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE departments ENABLE ROW LEVEL SECURITY;
ALTER TABLE leave_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE leave_policies ENABLE ROW LEVEL SECURITY;
ALTER TABLE roles ENABLE ROW LEVEL SECURITY;

-- RLS Policies for users table
CREATE POLICY "Users can read own data"
  ON users FOR SELECT
  TO authenticated
  USING (user_id = auth.uid()::uuid);

CREATE POLICY "Admins can manage all users"
  ON users FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM users u
      WHERE u.user_id = auth.uid()::uuid 
      AND u.role = 'admin'
    )
  );

CREATE POLICY "Managers can view team users"
  ON users FOR SELECT
  TO authenticated
  USING (
    department_id IN (
      SELECT d.department_id FROM departments d
      WHERE d.manager_id = auth.uid()::uuid
    )
  );

-- RLS Policies for departments table
CREATE POLICY "Everyone can read departments"
  ON departments FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Admins can manage departments"
  ON departments FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM users u
      WHERE u.user_id = auth.uid()::uuid 
      AND u.role = 'admin'
    )
  );

-- RLS Policies for leave_requests table
CREATE POLICY "Users can manage own requests"
  ON leave_requests FOR ALL
  TO authenticated
  USING (user_id = auth.uid()::uuid);

CREATE POLICY "Managers can view and manage team requests"
  ON leave_requests FOR ALL
  TO authenticated
  USING (
    user_id = auth.uid()::uuid OR
    manager_id = auth.uid()::uuid OR
    EXISTS (
      SELECT 1 FROM users u, departments d
      WHERE u.user_id = auth.uid()::uuid 
      AND u.role IN ('manager', 'admin')
      AND d.manager_id = u.user_id
      AND leave_requests.user_id IN (
        SELECT u2.user_id FROM users u2 
        WHERE u2.department_id = d.department_id
      )
    ) OR
    EXISTS (
      SELECT 1 FROM users u
      WHERE u.user_id = auth.uid()::uuid 
      AND u.role = 'admin'
    )
  );

-- RLS Policies for leave_policies table
CREATE POLICY "Everyone can read leave policies"
  ON leave_policies FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Admins can manage leave policies"
  ON leave_policies FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM users u
      WHERE u.user_id = auth.uid()::uuid 
      AND u.role = 'admin'
    )
  );

-- RLS Policies for roles table
CREATE POLICY "Everyone can read roles"
  ON roles FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Admins can manage roles"
  ON roles FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM users u
      WHERE u.user_id = auth.uid()::uuid 
      AND u.role = 'admin'
    )
  );

-- Insert default roles
INSERT INTO roles (role_name, permissions) VALUES
  ('admin', '{"users": ["create", "read", "update", "delete"], "departments": ["create", "read", "update", "delete"], "leave_requests": ["create", "read", "update", "delete"], "leave_policies": ["create", "read", "update", "delete"]}'),
  ('manager', '{"users": ["read"], "departments": ["read"], "leave_requests": ["read", "update"], "leave_policies": ["read"]}'),
  ('employee', '{"users": ["read_own"], "departments": ["read"], "leave_requests": ["create", "read_own"], "leave_policies": ["read"]}')
ON CONFLICT (role_name) DO NOTHING;

-- Insert default departments
INSERT INTO departments (name) VALUES
  ('Human Resources'),
  ('Information Technology'),
  ('Finance'),
  ('Marketing'),
  ('Operations')
ON CONFLICT DO NOTHING;

-- Insert default leave policies
INSERT INTO leave_policies (leave_type, accrual_rate, max_days, carry_forward, department_id) 
SELECT 
  leave_type,
  accrual_rate,
  max_days,
  carry_forward,
  d.department_id
FROM (
  VALUES 
    ('Annual Leave', 2.5, 25, true),
    ('Sick Leave', 1.0, 10, false),
    ('Maternity Leave', 0, 90, false),
    ('Personal Leave', 0.5, 5, false)
) AS policies(leave_type, accrual_rate, max_days, carry_forward)
CROSS JOIN departments d
ON CONFLICT DO NOTHING;