/*
  # Allow Public Access to Departments for Signup

  1. Changes
    - Add policy to allow unauthenticated users to read departments
    - This is needed for the signup form to show the department dropdown
    
  2. Security
    - Only SELECT access for public/anon users
    - No INSERT, UPDATE, or DELETE access for unauthenticated users
*/

-- Allow anyone (including unauthenticated users) to read departments
CREATE POLICY "Anyone can view departments"
  ON departments FOR SELECT
  TO anon
  USING (true);