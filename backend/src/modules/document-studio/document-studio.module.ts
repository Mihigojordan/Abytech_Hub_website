import { Module } from '@nestjs/common';
import { DocumentStudioController } from './document-studio.controller';
import { DocumentStudioService } from './document-studio.service';
import { DocumentRendererService } from './document-renderer.service';
import { CloudinaryModule } from 'src/global/cloudinary/cloudinary.module';
import { NotificationModule } from '../notification/notification.module';

@Module({
  imports: [CloudinaryModule, NotificationModule],
  controllers: [DocumentStudioController],
  providers: [DocumentStudioService, DocumentRendererService],
})
export class DocumentStudioModule {}
