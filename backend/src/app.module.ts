import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AdminModule } from './modules/admin-management/admin.module';
import { PrismaModule } from './prisma/prisma.module';
import { EmailModule } from './global/email/email.module';
import { ExpenseModule } from './modules/expense-managment/expense.module';
import { ReportModule } from './modules/report-management/report.module';
import { DriveModule } from './global/googleDriveService/driver.module';

import { ChatModule } from './modules/chat/chat.module';
import { UserAuthModule } from './modules/user-auth/user-auth.module';
import { MeetingModule } from './modules/meeting-management/meeting.module';
import { InternshipModule } from './modules/internship-management/internship.module';
import { HostedWebsiteModule } from './modules/hosted-website-management/hosted-website.module';
import { DemoRequestModule } from './modules/demo-request-management/demo-request.module';
import { WeeklyGoalModule } from './modules/weekly-goal-management/weekly-goal.module';
import { NotificationModule } from './modules/notification/notification.module';
import { PushNotificationsModule } from './modules/push-notification/push-notification.module';
import { ResearchModule } from './modules/research-management/research.module';
import { SalaryModule } from './modules/salary-management/salary.module';
import { PermissionModule } from './modules/permission-management/permission.module';
import { ContactModule } from './modules/contact/contact.module';

import { CallModule } from './modules/call/call.module';
import { DataExportModule } from './modules/data-export/data-export.module';
import { CookieCheckModule } from './modules/cookie-check/cookie-check.module';
import { AbydashIntegrationModule } from './modules/abydash-integration/abydash-integration.module';
import { VaultModule } from './modules/password-vault/vault.module';
import { CalendarModule } from './modules/calendar-management/calendar.module';
import { AiInsightsModule } from './modules/ai-insights/ai-insights.module';
import { SalesInternModule } from './modules/sales-intern-management/sales-intern.module';
import { DocumentStudioModule } from './modules/document-studio/document-studio.module';

@Module({
  imports: [
    AdminModule,
    PrismaModule,
    ExpenseModule,
    ReportModule,
    DriveModule,
    ChatModule,
    UserAuthModule,
    MeetingModule,
    ResearchModule,
    InternshipModule,
    HostedWebsiteModule,
    DemoRequestModule,
    WeeklyGoalModule,
    NotificationModule,
    PushNotificationsModule,
    SalaryModule,
    PermissionModule,
    ContactModule,
    CallModule,
    DataExportModule,
    CookieCheckModule,
    AbydashIntegrationModule,
    VaultModule,
    CalendarModule,
    AiInsightsModule,
    SalesInternModule,
    DocumentStudioModule,
  ],
  controllers: [AppController],
})
export class AppModule { }
