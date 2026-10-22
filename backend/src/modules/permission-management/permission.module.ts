import { Module } from '@nestjs/common';
import { PermissionService } from './permission.service';
import { PermissionController } from './permission.controller';
import { GlobalSocketGateway } from 'src/global/socket/socket.gateway';
import { NotificationModule } from '../notification/notification.module';

@Module({
  imports: [NotificationModule],
  controllers: [PermissionController],
  providers: [PermissionService, GlobalSocketGateway],
  exports: [PermissionService],
})
export class PermissionModule { }
