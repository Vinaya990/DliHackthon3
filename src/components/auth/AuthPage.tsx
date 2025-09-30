import React, { useState } from 'react';
import LoginForm from './LoginForm';
import SignupForm from './SignupForm';
import ResetPasswordForm from './ResetPasswordForm';

export default function AuthPage() {
  const [currentForm, setCurrentForm] = useState<'login' | 'signup' | 'reset'>('login');

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-green-50 flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8">
      <div className="bg-white rounded-2xl shadow-xl p-8 w-full max-w-md border border-gray-100">
        {currentForm === 'login' && (
          <LoginForm 
            onToggleForm={() => setCurrentForm('signup')}
            onShowReset={() => setCurrentForm('reset')}
          />
        )}
        
        {currentForm === 'signup' && (
          <SignupForm onToggleForm={() => setCurrentForm('login')} />
        )}
        
        {currentForm === 'reset' && (
          <ResetPasswordForm onBack={() => setCurrentForm('login')} />
        )}
      </div>
    </div>
  );
}