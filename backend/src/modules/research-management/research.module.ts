import { Module } from '@nestjs/common';
import { ResearchController } from './research.controller';
import { ResearchService } from './research.service';
import { CloudinaryService } from 'src/global/cloudinary/cloudinary.service';
import { NotificationModule } from '../notification/notification.module';

@Module({
  imports: [NotificationModule],
  controllers: [ResearchController],
  providers: [
    ResearchService,
    CloudinaryService,
  ],
  exports: [ResearchService],
})
export class ResearchModule {}
