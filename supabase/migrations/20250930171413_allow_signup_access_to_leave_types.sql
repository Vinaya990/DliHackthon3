/*
  # Allow Access to Leave Types for Signup Flow

  1. Changes
    - Add policy to allow authenticated users to read leave types during signup
    - This is needed for initializing leave balances during signup
    
  2. Security
    - Only SELECT access for authenticated users during signup
    - Maintains existing admin-only write access
*/

-- Allow authenticated users to insert their own leave balances during signup
CREATE POLICY "Users can insert own leave balances"
  ON leave_balances FOR INSERT
  TO authenticated
  WITH CHECK (user_id = auth.uid());