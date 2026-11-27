import {
  Body,
  Controller,
  Delete,
  Get,
  HttpException,
  Param,
  Post,
  Put,
  Req,
  UseGuards,
} from '@nestjs/common';
import { SalesInternService } from './sales-intern.service';
import { AdminJwtAuthGuard } from 'src/guards/adminGuard.guard';
import { RequestWithAdmin } from 'src/common/interfaces/admin.interface';

// Replaces the "Digital Factory SaaS Sales Intern Reporting Workbook" — admin
// dashboard only, every route needs a logged-in admin (consistent with the
// nav's `sales_intern_management` permission gate on the frontend).
@Controller('sales-intern')
@UseGuards(AdminJwtAuthGuard)
export class SalesInternController {
  constructor(private readonly salesInternService: SalesInternService) {}

  // ─── Evaluations ───────────────────────────────────────────────────────

  @Get('evaluations')
  async findAll() {
    return this.salesInternService.findAllEvaluations();
  }

  @Get('evaluations/:id')
  async findOne(@Param('id') id: string) {
    try {
      return await this.salesInternService.findOneEvaluation(id);
    } catch (error) {
      throw new HttpException(error.message, error.status || 400);
    }
  }

  @Post('evaluations')
  async create(@Body() body: any, @Req() req: RequestWithAdmin) {
    const adminId = req.admin?.id;
    if (!adminId) throw new HttpException('Unauthorized admin', 401);
    try {
      return await this.salesInternService.createEvaluation(body, adminId);
    } catch (error) {
      throw new HttpException(error.message, error.status || 400);
    }
  }

  @Put('evaluations/:id')
  async update(@Param('id') id: string, @Body() body: any) {
    try {
      return await this.salesInternService.updateEvaluation(id, body);
    } catch (error) {
      throw new HttpException(error.message, error.status || 400);
    }
  }

  @Delete('evaluations/:id')
  async remove(@Param('id') id: string) {
    try {
      return await this.salesInternService.deleteEvaluation(id);
    } catch (error) {
      throw new HttpException(error.message, error.status || 400);
    }
  }

  // ─── Daily activity ────────────────────────────────────────────────────

  @Post('evaluations/:id/daily-activities')
  async addDailyActivity(@Param('id') id: string, @Body() body: any) {
    try {
      return await this.salesInternService.addDailyActivity(id, body);
    } catch (error) {
      throw new HttpException(error.message, error.status || 400);
    }
  }

  @Put('daily-activities/:id')
  async updateDailyActivity(@Param('id') id: string, @Body() body: any) {
    try {
      return await this.salesInternService.updateDailyActivity(id, body);
    } catch (error) {
      throw new HttpException(error.message, error.status || 400);
    }
  }

  @Delete('daily-activities/:id')
  async deleteDailyActivity(@Param('id') id: string) {
    try {
      return await this.salesInternService.deleteDailyActivity(id);
    } catch (error) {
      throw new HttpException(error.message, error.status || 400);
    }
  }

  // ─── Lead register ─────────────────────────────────────────────────────

  @Post('evaluations/:id/leads')
  async addLead(@Param('id') id: string, @Body() body: any) {
    try {
      return await this.salesInternService.addLead(id, body);
    } catch (error) {
      throw new HttpException(error.message, error.status || 400);
    }
  }

  @Put('leads/:id')
  async updateLead(@Param('id') id: string, @Body() body: any) {
    try {
      return await this.salesInternService.updateLead(id, body);
    } catch (error) {
      throw new HttpException(error.message, error.status || 400);
    }
  }

  @Delete('leads/:id')
  async deleteLead(@Param('id') id: string) {
    try {
      return await this.salesInternService.deleteLead(id);
    } catch (error) {
      throw new HttpException(error.message, error.status || 400);
    }
  }

  // ─── Sales pipeline ────────────────────────────────────────────────────

  @Post('evaluations/:id/pipeline')
  async addPipelineEntry(@Param('id') id: string, @Body() body: any) {
    try {
      return await this.salesInternService.addPipelineEntry(id, body);
    } catch (error) {
      throw new HttpException(error.message, error.status || 400);
    }
  }

  @Put('pipeline/:id')
  async updatePipelineEntry(@Param('id') id: string, @Body() body: any) {
    try {
      return await this.salesInternService.updatePipelineEntry(id, body);
    } catch (error) {
      throw new HttpException(error.message, error.status || 400);
    }
  }

  @Delete('pipeline/:id')
  async deletePipelineEntry(@Param('id') id: string) {
    try {
      return await this.salesInternService.deletePipelineEntry(id);
    } catch (error) {
      throw new HttpException(error.message, error.status || 400);
    }
  }
}
