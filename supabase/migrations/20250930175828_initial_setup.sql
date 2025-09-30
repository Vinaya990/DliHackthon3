/*
  # Initial Leave Management System Setup
  
  1. New Tables
    - `departments` - Company departments with manager references
    - `user_profiles` - Extended user information with roles and department links
    - `leave_types` - Available leave types (Annual, Sick, etc.)
    - `leave_balances` - Track user leave balances per type per year
    - `leave_requests` - Leave request submissions and approvals
    
  2. Security
    - Enable RLS on all tables
    - Public can read departments (for signup form)
    - Public can read leave types (for signup form)
    - Authenticated users can create their own profiles
    - Users can manage their own leave data
    - Managers and admins have elevated access
    
  3. Seed Data
    - Default departments (HR, IT, Finance, Marketing, Operations, Sales)
    - Default leave types (Annual, Sick, Maternity, Personal, Compassionate)
*/

-- Departments table
CREATE TABLE departments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  description text,
  manager_id uuid REFERENCES auth.users(id),
  created_at timestamptz DEFAULT now()
);

-- User profiles table
CREATE TABLE user_profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  username text UNIQUE NOT NULL,
  role text NOT NULL CHECK (role IN ('admin', 'manager', 'employee')),
  department_id uuid REFERENCES departments(id),
  created_at timestamptz DEFAULT now()
);

-- Leave types table
CREATE TABLE leave_types (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  description text,
  max_days_per_year integer DEFAULT 30,
  can_carry_forward boolean DEFAULT false,
  color text DEFAULT '#3B82F6',
  created_at timestamptz DEFAULT now()
);

-- Leave balances table
CREATE TABLE leave_balances (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE,
  leave_type_id uuid REFERENCES leave_types(id),
  balance numeric DEFAULT 0,
  used numeric DEFAULT 0,
  year integer DEFAULT EXTRACT(year FROM now()),
  created_at timestamptz DEFAULT now(),
  UNIQUE(user_id, leave_type_id, year)
);

-- Leave requests table
CREATE TABLE leave_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE,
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
ALTER TABLE leave_balances ENABLE ROW LEVEL SECURITY;
ALTER TABLE leave_requests ENABLE ROW LEVEL SECURITY;

-- Department policies
CREATE POLICY "Anyone can view departments"
  ON departments FOR SELECT
  USING (true);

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

-- User profiles policies
CREATE POLICY "Users can read own profile"
  ON user_profiles FOR SELECT
  TO authenticated
  USING (id = auth.uid());

CREATE POLICY "Users can insert own profile"
  ON user_profiles FOR INSERT
  TO authenticated
  WITH CHECK (id = auth.uid());

CREATE POLICY "Users can update own profile"
  ON user_profiles FOR UPDATE
  TO authenticated
  USING (id = auth.uid())
  WITH CHECK (id = auth.uid());

CREATE POLICY "Admins can read all profiles"
  ON user_profiles FOR SELECT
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
CREATE POLICY "Anyone can read leave types"
  ON leave_types FOR SELECT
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

-- Leave balances policies
CREATE POLICY "Users can read own balances"
  ON leave_balances FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());

CREATE POLICY "Users can insert own leave balances"
  ON leave_balances FOR INSERT
  TO authenticated
  WITH CHECK (user_id = auth.uid());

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
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "Managers can view team requests"
  ON leave_requests FOR SELECT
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

CREATE POLICY "Managers can update team requests"
  ON leave_requests FOR UPDATE
  TO authenticated
  USING (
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
  )
  WITH CHECK (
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

-- Insert default departments
INSERT INTO departments (name, description) VALUES
  ('Human Resources', 'HR Department - Managing people and culture'),
  ('Information Technology', 'IT Department - Technology and systems'),
  ('Finance', 'Finance Department - Financial management'),
  ('Marketing', 'Marketing Department - Brand and promotion'),
  ('Operations', 'Operations Department - Daily operations'),
  ('Sales', 'Sales Department - Revenue generation');

-- Insert default leave types
INSERT INTO leave_types (name, description, max_days_per_year, can_carry_forward, color) VALUES
  ('Annual Leave', 'Yearly vacation days', 25, true, '#10B981'),
  ('Sick Leave', 'Medical leave', 10, false, '#EF4444'),
  ('Maternity Leave', 'Maternity/Paternity leave', 90, false, '#8B5CF6'),
  ('Personal Leave', 'Personal days off', 5, false, '#F59E0B'),
  ('Compassionate Leave', 'Bereavement or family emergency', 5, false, '#6B7280');
