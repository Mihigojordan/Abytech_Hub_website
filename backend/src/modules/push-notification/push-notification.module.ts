import { Module } from '@nestjs/common';
import { PushNotificationsService } from './push-notification.service';
import { PushNotificationsController } from './push-notification.controller';

@Module({
  providers: [PushNotificationsService],
  controllers: [PushNotificationsController],
  exports: [PushNotificationsService], // so other modules can inject it
})
export class PushNotificationsModule {}
