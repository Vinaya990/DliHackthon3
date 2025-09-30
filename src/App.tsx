import React, { useState } from 'react';
import { useAuth } from './contexts/AuthContext';
import AuthPage from './components/auth/AuthPage';
import Sidebar from './components/layout/Sidebar';
import Header from './components/layout/Header';
import AdminDashboard from './components/dashboard/AdminDashboard';
import ManagerDashboard from './components/dashboard/ManagerDashboard';
import EmployeeDashboard from './components/dashboard/EmployeeDashboard';
import LeaveRequestForm from './components/leaves/LeaveRequestForm';

function App() {
  const { user, profile, loading } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [currentView, setCurrentView] = useState('dashboard');

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-100 flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (!user || !profile) {
    return <AuthPage />;
  }

  const getPageTitle = () => {
    switch (currentView) {
      case 'dashboard':
        return 'Dashboard';
      case 'leave-requests':
        return 'Leave Requests';
      case 'team-requests':
        return 'Team Requests';
      case 'my-requests':
        return 'My Requests';
      case 'request-leave':
        return 'Request Leave';
      case 'team-calendar':
        return 'Team Calendar';
      case 'users':
        return 'User Management';
      case 'departments':
        return 'Departments';
      case 'leave-policies':
        return 'Leave Policies';
      default:
        return 'Dashboard';
    }
  };

  const renderContent = () => {
    switch (currentView) {
      case 'dashboard':
        if (profile.role === 'admin') return <AdminDashboard />;
        if (profile.role === 'manager') return <ManagerDashboard />;
        return <EmployeeDashboard />;
      case 'request-leave':
        return <LeaveRequestForm />;
      default:
        return (
          <div className="p-6">
            <div className="bg-white rounded-lg border border-gray-200 p-8 text-center">
              <h3 className="text-lg font-medium text-gray-900 mb-2">{getPageTitle()}</h3>
              <p className="text-gray-500">This feature is coming soon...</p>
            </div>
          </div>
        );
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 flex">
      <Sidebar 
        isOpen={sidebarOpen}
        onToggle={() => setSidebarOpen(!sidebarOpen)}
        currentView={currentView}
        onViewChange={setCurrentView}
      />
      
      <div className="flex-1 flex flex-col lg:ml-0">
        <Header 
          onSidebarToggle={() => setSidebarOpen(true)}
          title={getPageTitle()}
        />
        
        <main className="flex-1">
          {renderContent()}
        </main>
      </div>
    </div>
  );
}

export default App;