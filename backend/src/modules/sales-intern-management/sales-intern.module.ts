import { Module } from '@nestjs/common';
import { SalesInternController } from './sales-intern.controller';
import { SalesInternService } from './sales-intern.service';

@Module({
  controllers: [SalesInternController],
  providers: [SalesInternService],
})
export class SalesInternModule {}
