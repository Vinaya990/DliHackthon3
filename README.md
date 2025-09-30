# Leave Management System

A comprehensive leave management application built with React, TypeScript, Tailwind CSS, and Supabase.

## Database Schema

The application uses a custom database schema with the following tables:

### Tables

#### Users
- `user_id` (UUID, Primary Key)
- `username` (Text, Unique)
- `password_hash` (Text)
- `name` (Text)
- `role` (Text: admin, manager, employee)
- `department_id` (UUID, Foreign Key to Departments)
- `created_at` (Timestamp)

#### Departments
- `department_id` (UUID, Primary Key)
- `name` (Text)
- `manager_id` (UUID, Foreign Key to Users)
- `created_at` (Timestamp)

#### Leave Requests
- `request_id` (UUID, Primary Key)
- `user_id` (UUID, Foreign Key to Users)
- `leave_type` (Text)
- `start_date` (Date)
- `end_date` (Date)
- `reason` (Text)
- `status` (Text: pending, approved, rejected)
- `manager_id` (UUID, Foreign Key to Users)
- `created_at` (Timestamp)

#### Leave Policies
- `policy_id` (UUID, Primary Key)
- `leave_type` (Text)
- `accrual_rate` (Numeric)
- `max_days` (Integer)
- `carry_forward` (Boolean)
- `department_id` (UUID, Foreign Key to Departments)
- `created_at` (Timestamp)

#### Roles
- `role_id` (UUID, Primary Key)
- `role_name` (Text)
- `permissions` (JSONB)
- `created_at` (Timestamp)

## Features

### Authentication
- User registration with role and department selection
- Secure login with username/password
- Password reset functionality
- Role-based access control

### Dashboard Views
- **Admin Dashboard**: System-wide statistics, user management, policy configuration
- **Manager Dashboard**: Team overview, leave request approvals, team calendar
- **Employee Dashboard**: Personal leave balance, request status, quick actions

### Leave Management
- Leave request submission with type, dates, and reason
- Manager approval/rejection workflow
- Leave balance tracking and validation
- Multiple leave types (Annual, Sick, Maternity, Personal)

### User Management
- Create, update, and delete users (Admin only)
- Role assignment (Admin, Manager, Employee)
- Department assignment and management

### Department Management
- Create and manage departments
- Assign department managers
- Department-specific leave policies

## Security

The application implements Row Level Security (RLS) with the following policies:

- Users can only access their own data
- Managers can view and manage their team's data
- Admins have full system access
- All sensitive operations are properly authenticated

## Getting Started

1. Set up Supabase connection by clicking the "Supabase" button in settings
2. The database schema will be automatically applied
3. Default roles, departments, and policies will be created
4. Register your first admin user to begin managing the system

## Default Data

The system comes pre-configured with:

### Roles
- Admin (full permissions)
- Manager (team management permissions)
- Employee (self-service permissions)

### Departments
- Human Resources
- Information Technology
- Finance
- Marketing
- Operations

### Leave Types
- Annual Leave (25 days, carry forward allowed)
- Sick Leave (10 days, no carry forward)
- Maternity Leave (90 days, no carry forward)
- Personal Leave (5 days, no carry forward)

## Technology Stack

- **Frontend**: React 18, TypeScript, Tailwind CSS
- **Backend**: Supabase (PostgreSQL, Authentication, Real-time)
- **Icons**: Lucide React
- **Build Tool**: Vite
- **Styling**: Tailwind CSS with custom design system

## Architecture

The application follows a modular architecture with:

- **Context-based state management** for authentication
- **Component-based UI** with reusable elements
- **Service layer** for database operations
- **Type-safe** database interactions
- **Responsive design** for all screen sizes