/*
  # Leave Management System Database Schema

  1. New Tables
    - `departments`
      - `id` (uuid, primary key)
      - `name` (text)
      - `description` (text)
      - `manager_id` (uuid, references auth.users)
      - `created_at` (timestamp)
      
    - `user_profiles`
      - `id` (uuid, primary key, references auth.users)
      - `username` (text, unique)
      - `role` (text - admin, manager, employee)
      - `department_id` (uuid, references departments)
      - `created_at` (timestamp)
      
    - `leave_types`
      - `id` (uuid, primary key)
      - `name` (text)
      - `description` (text)
      - `max_days_per_year` (integer)
      - `can_carry_forward` (boolean)
      - `color` (text)
      - `created_at` (timestamp)
      
    - `leave_policies`
      - `id` (uuid, primary key)
      - `department_id` (uuid, references departments)
      - `leave_type_id` (uuid, references leave_types)
      - `accrual_rate` (numeric)
      - `max_accrual` (integer)
      - `created_at` (timestamp)
      
    - `leave_balances`
      - `id` (uuid, primary key)
      - `user_id` (uuid, references auth.users)
      - `leave_type_id` (uuid, references leave_types)
      - `balance` (numeric)
      - `used` (numeric)
      - `year` (integer)
      - `created_at` (timestamp)
      
    - `leave_requests`
      - `id` (uuid, primary key)
      - `user_id` (uuid, references auth.users)
      - `leave_type_id` (uuid, references leave_types)
      - `start_date` (date)
      - `end_date` (date)
      - `days_requested` (numeric)
      - `reason` (text)
      - `status` (text - pending, approved, rejected)
      - `manager_id` (uuid, references auth.users)
      - `manager_comments` (text)
      - `approved_at` (timestamp)
      - `created_at` (timestamp)

  2. Security
    - Enable RLS on all tables
    - Add policies for role-based access control
*/

-- Departments table
CREATE TABLE IF NOT EXISTS departments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  description text,
  manager_id uuid REFERENCES auth.users(id),
  created_at timestamptz DEFAULT now()
);

-- User profiles table
CREATE TABLE IF NOT EXISTS user_profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id),
  username text UNIQUE NOT NULL,
  role text NOT NULL CHECK (role IN ('admin', 'manager', 'employee')),
  department_id uuid REFERENCES departments(id),
  created_at timestamptz DEFAULT now()
);

-- Leave types table
CREATE TABLE IF NOT EXISTS leave_types (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  description text,
  max_days_per_year integer DEFAULT 30,
  can_carry_forward boolean DEFAULT false,
  color text DEFAULT '#3B82F6',
  created_at timestamptz DEFAULT now()
);

-- Leave policies table
CREATE TABLE IF NOT EXISTS leave_policies (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  department_id uuid REFERENCES departments(id),
  leave_type_id uuid REFERENCES leave_types(id),
  accrual_rate numeric DEFAULT 2.5,
  max_accrual integer DEFAULT 30,
  created_at timestamptz DEFAULT now()
);

-- Leave balances table
CREATE TABLE IF NOT EXISTS leave_balances (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id),
  leave_type_id uuid REFERENCES leave_types(id),
  balance numeric DEFAULT 0,
  used numeric DEFAULT 0,
  year integer DEFAULT EXTRACT(year FROM now()),
  created_at timestamptz DEFAULT now(),
  UNIQUE(user_id, leave_type_id, year)
);

-- Leave requests table
CREATE TABLE IF NOT EXISTS leave_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id),
  leave_type_id uuid REFERENCES leave_types(id),
  start_date date NOT NULL,
  end_date date NOT NULL,
  days_requested numeric NOT NULL,
  reason text,
  status text DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  manager_id uuid REFERENCES auth.users(id),
  manager_comments text,
  approved_at timestamptz,
  created_at timestamptz DEFAULT now()
);

-- Enable RLS
ALTER TABLE departments ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE leave_types ENABLE ROW LEVEL SECURITY;
ALTER TABLE leave_policies ENABLE ROW LEVEL SECURITY;
ALTER TABLE leave_balances ENABLE ROW LEVEL SECURITY;
ALTER TABLE leave_requests ENABLE ROW LEVEL SECURITY;

-- Department policies
CREATE POLICY "Admins can manage all departments"
  ON departments FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM user_profiles 
      WHERE user_profiles.id = auth.uid() 
      AND user_profiles.role = 'admin'
    )
  );

CREATE POLICY "Users can view their department"
  ON departments FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM user_profiles 
      WHERE user_profiles.id = auth.uid() 
      AND user_profiles.department_id = departments.id
    )
  );

-- User profiles policies
CREATE POLICY "Users can read own profile"
  ON user_profiles FOR SELECT
  TO authenticated
  USING (id = auth.uid());

CREATE POLICY "Admins can manage all profiles"
  ON user_profiles FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM user_profiles up
      WHERE up.id = auth.uid() 
      AND up.role = 'admin'
    )
  );

CREATE POLICY "Managers can view team profiles"
  ON user_profiles FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM user_profiles manager, departments d
      WHERE manager.id = auth.uid() 
      AND manager.role = 'manager'
      AND d.manager_id = manager.id
      AND user_profiles.department_id = d.id
    )
  );

-- Leave types policies
CREATE POLICY "Everyone can read leave types"
  ON leave_types FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Admins can manage leave types"
  ON leave_types FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM user_profiles 
      WHERE user_profiles.id = auth.uid() 
      AND user_profiles.role = 'admin'
    )
  );

-- Leave policies access
CREATE POLICY "Everyone can read leave policies"
  ON leave_policies FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Admins can manage leave policies"
  ON leave_policies FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM user_profiles 
      WHERE user_profiles.id = auth.uid() 
      AND user_profiles.role = 'admin'
    )
  );

-- Leave balances policies
CREATE POLICY "Users can read own balances"
  ON leave_balances FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());

CREATE POLICY "Admins can manage all balances"
  ON leave_balances FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM user_profiles 
      WHERE user_profiles.id = auth.uid() 
      AND user_profiles.role = 'admin'
    )
  );

CREATE POLICY "Managers can view team balances"
  ON leave_balances FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM user_profiles manager, departments d, user_profiles emp
      WHERE manager.id = auth.uid() 
      AND manager.role = 'manager'
      AND d.manager_id = manager.id
      AND emp.id = leave_balances.user_id
      AND emp.department_id = d.id
    )
  );

-- Leave requests policies
CREATE POLICY "Users can manage own requests"
  ON leave_requests FOR ALL
  TO authenticated
  USING (user_id = auth.uid());

CREATE POLICY "Managers can view and approve team requests"
  ON leave_requests FOR ALL
  TO authenticated
  USING (
    user_id = auth.uid() OR
    EXISTS (
      SELECT 1 FROM user_profiles manager, departments d, user_profiles emp
      WHERE manager.id = auth.uid() 
      AND manager.role IN ('manager', 'admin')
      AND d.manager_id = manager.id
      AND emp.id = leave_requests.user_id
      AND emp.department_id = d.id
    ) OR
    EXISTS (
      SELECT 1 FROM user_profiles 
      WHERE user_profiles.id = auth.uid() 
      AND user_profiles.role = 'admin'
    )
  );

-- Insert default data
INSERT INTO departments (name, description) VALUES
  ('Human Resources', 'HR Department'),
  ('Information Technology', 'IT Department'),
  ('Finance', 'Finance Department'),
  ('Marketing', 'Marketing Department')
ON CONFLICT DO NOTHING;

INSERT INTO leave_types (name, description, max_days_per_year, can_carry_forward, color) VALUES
  ('Annual Leave', 'Yearly vacation days', 25, true, '#3B82F6'),
  ('Sick Leave', 'Medical leave', 10, false, '#EF4444'),
  ('Maternity Leave', 'Maternity/Paternity leave', 90, false, '#8B5CF6'),
  ('Personal Leave', 'Personal days off', 5, false, '#F59E0B')
ON CONFLICT DO NOTHING;