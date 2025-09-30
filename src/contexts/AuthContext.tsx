import React, { createContext, useContext, useEffect, useState } from 'react';
import { User } from '@supabase/supabase-js';
import { supabase } from '../lib/supabase';

interface UserProfile {
  id: string;
  username: string;
  role: 'admin' | 'manager' | 'employee';
  department_id: string | null;
  created_at: string;
}

interface AuthContextType {
  user: User | null;
  profile: UserProfile | null;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<{ error: any }>;
  signUp: (email: string, password: string, username: string, role: string, departmentId: string) => Promise<{ error: any }>;
  signOut: () => Promise<void>;
  resetPassword: (email: string) => Promise<{ error: any }>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Get initial session
    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null);
      if (session?.user) {
        fetchProfile(session.user.id);
      } else {
        setLoading(false);
      }
    });

    // Listen for auth changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event, session) => {
      setUser(session?.user ?? null);
      if (session?.user) {
        await fetchProfile(session.user.id);
      } else {
        setProfile(null);
        setLoading(false);
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  const fetchProfile = async (userId: string) => {
    try {
      const { data, error } = await supabase
        .from('user_profiles')
        .select('*')
        .eq('id', userId)
        .maybeSingle();

      if (error) {
        console.error('Error fetching profile:', error);
      }

      if (data) {
        setProfile(data);
      } else {
        console.log('No profile found for user:', userId);
        setProfile(null);
      }
    } catch (error) {
      console.error('Exception fetching profile:', error);
    } finally {
      setLoading(false);
    }
  };

  const signIn = async (email: string, password: string) => {
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    return { error };
  };

  const signUp = async (email: string, password: string, username: string, role: string, departmentId: string) => {
    try {
      const { data, error } = await supabase.auth.signUp({ email, password });

      if (error) {
        console.error('Signup error:', error);
        return { error };
      }

      if (!data.user) {
        return { error: new Error('User creation failed') };
      }

      console.log('User created:', data.user.id);

      const { error: profileError } = await supabase
        .from('user_profiles')
        .insert({
          id: data.user.id,
          username,
          role: role as 'admin' | 'manager' | 'employee',
          department_id: departmentId || null
        });

      if (profileError) {
        console.error('Error creating profile:', profileError);
        return { error: profileError };
      }

      console.log('Profile created successfully');

      const { data: leaveTypes, error: leaveTypesError } = await supabase
        .from('leave_types')
        .select('id, max_days_per_year');

      if (leaveTypesError) {
        console.error('Error fetching leave types:', leaveTypesError);
      } else if (leaveTypes && leaveTypes.length > 0) {
        const balances = leaveTypes.map(type => ({
          user_id: data.user.id,
          leave_type_id: type.id,
          balance: type.max_days_per_year,
          used: 0,
          year: new Date().getFullYear()
        }));

        const { error: balancesError } = await supabase
          .from('leave_balances')
          .insert(balances);

        if (balancesError) {
          console.error('Error creating leave balances:', balancesError);
        } else {
          console.log('Leave balances initialized');
        }
      }

      await fetchProfile(data.user.id);

      return { error: null };
    } catch (err) {
      console.error('Exception during signup:', err);
      return { error: err };
    }
  };

  const signOut = async () => {
    await supabase.auth.signOut();
  };

  const resetPassword = async (email: string) => {
    const { error } = await supabase.auth.resetPasswordForEmail(email);
    return { error };
  };

  const value = {
    user,
    profile,
    loading,
    signIn,
    signUp,
    signOut,
    resetPassword
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}