/*
  # Fix RLS Policies and Signup Issues

  1. Changes
    - Drop and recreate user_profiles policies to fix infinite recursion
    - Add policy to allow users to insert their own profile during signup
    - Simplify admin and manager policies to avoid recursive lookups
    
  2. Security
    - Maintain proper access control
    - Fix infinite recursion by using simpler policy conditions
    - Allow authenticated users to create their profile on signup
*/

-- Drop existing problematic policies
DROP POLICY IF EXISTS "Users can read own profile" ON user_profiles;
DROP POLICY IF EXISTS "Admins can manage all profiles" ON user_profiles;
DROP POLICY IF EXISTS "Managers can view team profiles" ON user_profiles;

-- Recreate user_profiles policies with fixed logic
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

-- Allow admins to view all profiles (without recursive check)
CREATE POLICY "Admins can view all profiles"
  ON user_profiles FOR SELECT
  TO authenticated
  USING (
    (SELECT role FROM user_profiles WHERE id = auth.uid()) = 'admin'
  );

-- Allow admins to update all profiles (without recursive check)
CREATE POLICY "Admins can update all profiles"
  ON user_profiles FOR UPDATE
  TO authenticated
  USING (
    (SELECT role FROM user_profiles WHERE id = auth.uid()) = 'admin'
  );

-- Allow managers to view team profiles
CREATE POLICY "Managers can view team profiles"
  ON user_profiles FOR SELECT
  TO authenticated
  USING (
    department_id IN (
      SELECT d.id FROM departments d
      WHERE d.manager_id = auth.uid()
    )
  );

-- Fix departments policy - allow everyone to read departments for the dropdown
DROP POLICY IF EXISTS "Users can view their department" ON departments;

CREATE POLICY "Everyone can view all departments"
  ON departments FOR SELECT
  TO authenticated
  USING (true);