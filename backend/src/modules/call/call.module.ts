import { Module } from '@nestjs/common';
import { CallService } from './call.service';
import { CallController } from './call.controller';

@Module({
    imports: [],
    controllers: [CallController],
    providers: [CallService],
    exports: [CallService],
})
export class CallModule {}
