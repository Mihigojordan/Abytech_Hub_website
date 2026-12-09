import React, { lazy } from "react";
import { Navigate, Outlet } from "react-router-dom";
import { SW, PermissionRoute, SuperAdminRoute } from "./wrappers";
import ProtectPrivateAdminRoute from "../components/protectors/ProtectPrivateAdminRoute";

const DashboardLayout = lazy(() => import("../layouts/DashboardLayout"));
const DashboardHome = lazy(() => import("../pages/dashboard/DashboardHome"));
const ExpenseDashboard = lazy(() => import("../pages/dashboard/ExpenseDashboard"));
const EmployeeeDashboard = lazy(() => import("../pages/dashboard/EmployeeManagement"));
const EmployeeCreatePage = lazy(() => import("../pages/dashboard/EmployeeCreatePage"));
const ReportDashboard = lazy(() => import("../pages/dashboard/ReportManagement"));
const UpsertReportPage = lazy(() => import("../components/dashboard/report/UpsertReportPage"));
const ReportViewPage = lazy(() => import("../components/dashboard/report/ReportViewPage"));
const AdminProfilePage = lazy(() => import("../pages/dashboard/AdminProfile"));
const AdminProfileEdit = lazy(() => import("../pages/EditProfilePage"));
const PermissionManagement = lazy(() => import("../pages/dashboard/PermissionManagement"));
const ChatApp = lazy(() => import("../pages/dashboard/ChatAppPage"));
const MeetingManagement = lazy(() => import("../pages/dashboard/MeetingManagement"));
const MeetingFormPage = lazy(() => import("../pages/dashboard/MeetingFormPage"));
const MeetingViewPage = lazy(() => import("../pages/dashboard/MeetingViewPage"));
const WeeklyGoalManagement = lazy(() => import("../pages/dashboard/WeeklyGoalManagement"));
const WeeklyGoalFormPage = lazy(() => import("../pages/dashboard/WeeklyGoalFormPage"));
const WeeklyGoalViewPage = lazy(() => import("../pages/dashboard/WeeklyGoalViewPage"));
const InternshipManagement = lazy(() => import("../pages/dashboard/InternshipManagement"));
const InternManagement = lazy(() => import("../pages/dashboard/InternManagement"));
const InternshipViewPage = lazy(() => import("../pages/dashboard/InternshipViewPage"));
const HostedWebsiteManagement = lazy(() => import("../pages/dashboard/HostedWebsiteManagement"));
const DemoRequestManagement = lazy(() => import("../pages/dashboard/DemoRequestManagement"));
const CompanyRegistrationManagement = lazy(() => import("../pages/dashboard/CompanyRegistrationManagement"));
const OrganizationCreatePage = lazy(() => import("../pages/dashboard/OrganizationCreatePage"));
const OrganizationEditPage = lazy(() => import("../pages/dashboard/OrganizationEditPage"));
const ModulesAccessManagement = lazy(() => import("../pages/dashboard/ModulesAccessManagement"));
const SubscriptionPlansManagement = lazy(() => import("../pages/dashboard/SubscriptionPlansManagement"));
const SubscriptionsPaymentsManagement = lazy(() => import("../pages/dashboard/SubscriptionsPaymentsManagement"));
const PlatformAnalyticsManagement = lazy(() => import("../pages/dashboard/PlatformAnalyticsManagement"));
const ResearchManagement = lazy(() => import("../pages/dashboard/ResearchManagement"));
const ResearchFormPage = lazy(() => import("../pages/dashboard/ResearchFormPage"));
const ResearchViewPage = lazy(() => import("../pages/dashboard/ResearchViewPage"));
const SalaryManagement = lazy(() => import("../pages/dashboard/SalaryManagement"));
const DataExportPage = lazy(() => import("../pages/dashboard/DataExportPage"));
const PasswordVaultPage = lazy(() => import("../pages/dashboard/PasswordVaultPage"));
const CalendarPage = lazy(() => import("../pages/dashboard/CalendarPage"));
const AiPredictionsPage = lazy(() => import("../pages/dashboard/AiPredictionsPage"));
const SalesInternManagement = lazy(() => import("../pages/dashboard/SalesInternManagement"));
const SalesInternDetailPage = lazy(() => import("../pages/dashboard/SalesInternDetailPage"));
const DocumentStudioPage = lazy(() => import("../pages/dashboard/DocumentStudioPage"));
const DocumentStudioManagement = lazy(() => import("../pages/dashboard/DocumentStudioManagement"));
const DocumentStudioViewPage = lazy(() => import("../pages/dashboard/DocumentStudioViewPage"));

const adminRoutes = [
  {
    path: "/admin",
    element: <ProtectPrivateAdminRoute><Outlet /></ProtectPrivateAdminRoute>,
    children: [
      { index: true, element: <Navigate to="/admin/dashboard" replace /> },
      {
        path: "dashboard",
        element: <SW><DashboardLayout /></SW>,
        children: [
          { index: true, element: <SW><DashboardHome /></SW> },
          { path: "expense", element: <PermissionRoute permission="expense_management"><SW><ExpenseDashboard /></SW></PermissionRoute> },
          { path: "employee", element: <PermissionRoute permission="employee_management"><SW><EmployeeeDashboard /></SW></PermissionRoute> },
          { path: "employee/new", element: <SuperAdminRoute><SW><EmployeeCreatePage /></SW></SuperAdminRoute> },
          { path: "interns", element: <PermissionRoute permission="internship_management"><SW><InternManagement /></SW></PermissionRoute> },
          { path: "calendar", element: <SW><CalendarPage /></SW> },
          { path: "ai-predictions", element: <SuperAdminRoute><SW><AiPredictionsPage /></SW></SuperAdminRoute> },
          { path: "report", element: <SW><ReportDashboard /></SW> },
          { path: "report/create", element: <SW><UpsertReportPage /></SW> },
          { path: "report/edit/:id", element: <SW><UpsertReportPage /></SW> },
          { path: "report/view/:id", element: <SW><ReportViewPage /></SW> },
          { path: "profile/:id", element: <SW><AdminProfilePage /></SW> },
          { path: "edit-profile/:id", element: <SW><AdminProfileEdit /></SW> },
          { path: "permissions", element: <SuperAdminRoute><SW><PermissionManagement /></SW></SuperAdminRoute> },
          { path: "chat", element: <PermissionRoute permission="chat_management"><SW><ChatApp /></SW></PermissionRoute> },
          { path: "chat/:conversationId", element: <PermissionRoute permission="chat_management"><SW><ChatApp /></SW></PermissionRoute> },
          { path: "weekly-goals", element: <PermissionRoute permission="weekly_management"><SW><WeeklyGoalManagement /></SW></PermissionRoute> },
          { path: "weekly-goals/new", element: <PermissionRoute permission="weekly_management"><SW><WeeklyGoalFormPage /></SW></PermissionRoute> },
          { path: "weekly-goals/edit/:id", element: <PermissionRoute permission="weekly_management"><SW><WeeklyGoalFormPage /></SW></PermissionRoute> },
          { path: "weekly-goals/view/:id", element: <PermissionRoute permission="weekly_management"><SW><WeeklyGoalViewPage /></SW></PermissionRoute> },
          { path: "internships", element: <PermissionRoute permission="internship_management"><SW><InternshipManagement /></SW></PermissionRoute> },
          { path: "internships/view/:id", element: <PermissionRoute permission="internship_management"><SW><InternshipViewPage /></SW></PermissionRoute> },
          { path: "hosted-website", element: <PermissionRoute permission="hosted_website"><SW><HostedWebsiteManagement /></SW></PermissionRoute> },
          { path: "demo-request", element: <SW><DemoRequestManagement /></SW> },
          { path: "company-registrations", element: <PermissionRoute permission="company_registration_management"><SW><CompanyRegistrationManagement /></SW></PermissionRoute> },
          { path: "organizations/new", element: <PermissionRoute permission="company_registration_management"><SW><OrganizationCreatePage /></SW></PermissionRoute> },
          { path: "organizations/:id/edit", element: <PermissionRoute permission="company_registration_management"><SW><OrganizationEditPage /></SW></PermissionRoute> },
          { path: "modules-access", element: <PermissionRoute permission="module_access_management"><SW><ModulesAccessManagement /></SW></PermissionRoute> },
          { path: "subscription-plans", element: <PermissionRoute permission="subscription_plan_management"><SW><SubscriptionPlansManagement /></SW></PermissionRoute> },
          { path: "subscriptions-payments", element: <PermissionRoute permission="subscription_billing_management"><SW><SubscriptionsPaymentsManagement /></SW></PermissionRoute> },
          { path: "platform-analytics", element: <PermissionRoute permission="platform_analytics_management"><SW><PlatformAnalyticsManagement /></SW></PermissionRoute> },
          { path: "meetings", element: <PermissionRoute permission="meeting_management"><SW><MeetingManagement /></SW></PermissionRoute> },
          { path: "meetings/create", element: <PermissionRoute permission="meeting_management"><SW><MeetingFormPage /></SW></PermissionRoute> },
          { path: "meetings/edit/:id", element: <PermissionRoute permission="meeting_management"><SW><MeetingFormPage /></SW></PermissionRoute> },
          { path: "meetings/view/:id", element: <PermissionRoute permission="meeting_management"><SW><MeetingViewPage /></SW></PermissionRoute> },
          { path: "research", element: <PermissionRoute permission="research_management"><SW><ResearchManagement /></SW></PermissionRoute> },
          { path: "research/create", element: <PermissionRoute permission="research_management"><SW><ResearchFormPage /></SW></PermissionRoute> },
          { path: "research/edit/:id", element: <PermissionRoute permission="research_management"><SW><ResearchFormPage /></SW></PermissionRoute> },
          { path: "research/view/:id", element: <PermissionRoute permission="research_management"><SW><ResearchViewPage /></SW></PermissionRoute> },
          { path: "salary", element: <PermissionRoute permission="salary_management"><SW><SalaryManagement /></SW></PermissionRoute> },
          { path: "sales-interns", element: <PermissionRoute permission="sales_intern_management"><SW><SalesInternManagement /></SW></PermissionRoute> },
          { path: "sales-interns/:id", element: <PermissionRoute permission="sales_intern_management"><SW><SalesInternDetailPage /></SW></PermissionRoute> },
          // Personal, per-admin locker — every admin gets their own vault.
          { path: "password-locker", element: <SW><PasswordVaultPage /></SW> },
          { path: "data-export", element: <PermissionRoute permission="data_export_management"><SW><DataExportPage /></SW></PermissionRoute> },
          { path: "document-studio", element: <PermissionRoute permission="document_studio_management"><SW><DocumentStudioManagement /></SW></PermissionRoute> },
          { path: "document-studio/create", element: <PermissionRoute permission="document_studio_management"><SW><DocumentStudioPage /></SW></PermissionRoute> },
          { path: "document-studio/edit/:id", element: <PermissionRoute permission="document_studio_management"><SW><DocumentStudioPage /></SW></PermissionRoute> },
          { path: "document-studio/view/:id", element: <PermissionRoute permission="document_studio_management"><SW><DocumentStudioViewPage /></SW></PermissionRoute> },
        ],
      },
    ],
  },
];

export default adminRoutes;
