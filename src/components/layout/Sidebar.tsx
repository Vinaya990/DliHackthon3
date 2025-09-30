import React from 'react';
import { 
  Calendar, 
  Users, 
  Building, 
  Settings, 
  FileText,
  BarChart3,
  ClipboardList,
  LogOut,
  Menu,
  X
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';

interface SidebarProps {
  isOpen: boolean;
  onToggle: () => void;
  currentView: string;
  onViewChange: (view: string) => void;
}

export default function Sidebar({ isOpen, onToggle, currentView, onViewChange }: SidebarProps) {
  const { profile, signOut } = useAuth();

  const adminMenuItems = [
    { key: 'dashboard', label: 'Dashboard', icon: BarChart3 },
    { key: 'leave-requests', label: 'Leave Requests', icon: ClipboardList },
    { key: 'users', label: 'User Management', icon: Users },
    { key: 'departments', label: 'Departments', icon: Building },
    { key: 'leave-policies', label: 'Leave Policies', icon: FileText },
  ];

  const managerMenuItems = [
    { key: 'dashboard', label: 'Dashboard', icon: BarChart3 },
    { key: 'team-requests', label: 'Team Requests', icon: ClipboardList },
    { key: 'team-calendar', label: 'Team Calendar', icon: Calendar },
  ];

  const employeeMenuItems = [
    { key: 'dashboard', label: 'Dashboard', icon: BarChart3 },
    { key: 'my-requests', label: 'My Requests', icon: ClipboardList },
    { key: 'request-leave', label: 'Request Leave', icon: Calendar },
  ];

  const getMenuItems = () => {
    switch (profile?.role) {
      case 'admin':
        return adminMenuItems;
      case 'manager':
        return managerMenuItems;
      case 'employee':
        return employeeMenuItems;
      default:
        return employeeMenuItems;
    }
  };

  const menuItems = getMenuItems();

  return (
    <>
      {/* Mobile overlay */}
      {isOpen && (
        <div 
          className="fixed inset-0 bg-black bg-opacity-50 z-20 lg:hidden"
          onClick={onToggle}
        />
      )}

      {/* Sidebar */}
      <div className={`
        fixed inset-y-0 left-0 z-30 w-64 bg-white border-r border-gray-200 transform transition-transform duration-200 ease-in-out
        lg:translate-x-0 lg:static lg:inset-0
        ${isOpen ? 'translate-x-0' : '-translate-x-full'}
      `}>
        <div className="flex items-center justify-between h-16 px-6 border-b border-gray-200">
          <h1 className="text-xl font-semibold text-gray-900">LeaveManager</h1>
          <button
            onClick={onToggle}
            className="p-2 rounded-md text-gray-400 hover:text-gray-600 hover:bg-gray-100 lg:hidden"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex flex-col h-full pt-6">
          <nav className="flex-1 px-6 space-y-2">
            {menuItems.map((item) => {
              const Icon = item.icon;
              const isActive = currentView === item.key;
              
              return (
                <button
                  key={item.key}
                  onClick={() => {
                    onViewChange(item.key);
                    onToggle();
                  }}
                  className={`
                    w-full flex items-center px-3 py-2.5 text-sm font-medium rounded-lg transition-colors
                    ${isActive 
                      ? 'bg-blue-100 text-blue-700 border border-blue-200' 
                      : 'text-gray-700 hover:bg-gray-100 hover:text-gray-900'
                    }
                  `}
                >
                  <Icon className="w-5 h-5 mr-3" />
                  {item.label}
                </button>
              );
            })}
          </nav>

          <div className="p-6 border-t border-gray-200">
            <div className="flex items-center mb-4">
              <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center">
                <Users className="w-5 h-5 text-blue-600" />
              </div>
              <div className="ml-3">
                <p className="text-sm font-medium text-gray-900">{profile?.username}</p>
                <p className="text-xs text-gray-500 capitalize">{profile?.role}</p>
              </div>
            </div>
            
            <button
              onClick={signOut}
              className="w-full flex items-center px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-100 hover:text-gray-900 rounded-lg transition-colors"
            >
              <LogOut className="w-5 h-5 mr-3" />
              Sign out
            </button>
          </div>
        </div>
      </div>
    </>
  );
}