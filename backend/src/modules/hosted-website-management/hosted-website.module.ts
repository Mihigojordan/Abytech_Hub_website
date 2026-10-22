import { Module } from '@nestjs/common';
import { HostedWebsiteController } from './hosted-website.controller';
import { HostedWebsiteService } from './hosted-website.service';
import { NotificationModule } from '../notification/notification.module';

@Module({
  imports: [NotificationModule],
  controllers: [HostedWebsiteController],
  providers: [HostedWebsiteService],
  exports: [HostedWebsiteService],
})
export class HostedWebsiteModule { }
