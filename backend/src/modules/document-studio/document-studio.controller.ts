import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Param,
  Body,
  Query,
  Req,
  Res,
  UseGuards,
  HttpException,
} from '@nestjs/common';
import { Response } from 'express';
import { DocumentStudioService } from './document-studio.service';
import { AdminJwtAuthGuard } from 'src/guards/adminGuard.guard';
import { RequestWithAdmin } from 'src/common/interfaces/admin.interface';

@Controller('document-studio')
@UseGuards(AdminJwtAuthGuard)
export class DocumentStudioController {
  constructor(private readonly service: DocumentStudioService) {}

  private adminId(req: RequestWithAdmin): string {
    const id = req.admin?.id;
    if (!id) throw new HttpException('Unauthorized', 401);
    return id;
  }

  // ── Templates ──────────────────────────────────────────────────────────

  @Get('templates')
  async findAllTemplates() {
    try {
      return await this.service.findAllTemplates();
    } catch (error: any) {
      throw new HttpException(error.message, error.status || 400);
    }
  }

  @Get('templates/:id')
  async findOneTemplate(@Param('id') id: string) {
    try {
      return await this.service.findOneTemplate(id);
    } catch (error: any) {
      throw new HttpException(error.message, error.status || 400);
    }
  }

  @Post('templates')
  async createTemplate(@Body() body: any, @Req() req: RequestWithAdmin) {
    try {
      return await this.service.createTemplate(body, this.adminId(req));
    } catch (error: any) {
      throw new HttpException(error.message, error.status || 400);
    }
  }

  @Put('templates/:id')
  async updateTemplate(@Param('id') id: string, @Body() body: any) {
    try {
      return await this.service.updateTemplate(id, body);
    } catch (error: any) {
      throw new HttpException(error.message, error.status || 400);
    }
  }

  @Delete('templates/:id')
  async deleteTemplate(@Param('id') id: string) {
    try {
      return await this.service.deleteTemplate(id);
    } catch (error: any) {
      throw new HttpException(error.message, error.status || 400);
    }
  }

  // ── Generated documents ───────────────────────────────────────────────

  @Get('documents')
  async findAllDocuments(
    @Query('page') page = '1',
    @Query('limit') limit = '20',
    @Query('search') search = '',
  ) {
    try {
      return await this.service.findAllDocuments(parseInt(page, 10), parseInt(limit, 10), search);
    } catch (error: any) {
      throw new HttpException(error.message, error.status || 400);
    }
  }

  @Get('documents/:id')
  async findOneDocument(@Param('id') id: string) {
    try {
      return await this.service.findOneDocument(id);
    } catch (error: any) {
      throw new HttpException(error.message, error.status || 400);
    }
  }

  @Post('documents')
  async createDocument(@Body() body: any, @Req() req: RequestWithAdmin) {
    try {
      return await this.service.createDocument(body, this.adminId(req));
    } catch (error: any) {
      throw new HttpException(error.message, error.status || 400);
    }
  }

  @Put('documents/:id')
  async updateDocument(@Param('id') id: string, @Body() body: any) {
    try {
      return await this.service.updateDocument(id, body);
    } catch (error: any) {
      throw new HttpException(error.message, error.status || 400);
    }
  }

  @Delete('documents/:id')
  async deleteDocument(@Param('id') id: string) {
    try {
      return await this.service.deleteDocument(id);
    } catch (error: any) {
      throw new HttpException(error.message, error.status || 400);
    }
  }

  // ── PDF ────────────────────────────────────────────────────────────────

  // Render + store on Cloudinary, return the URL (used after Save, before "Send Email")
  @Post('documents/:id/pdf')
  async generatePdf(@Param('id') id: string) {
    try {
      return await this.service.generateAndStorePdf(id);
    } catch (error: any) {
      throw new HttpException(error.message, error.status || 400);
    }
  }

  // Stream a one-off PDF straight to the browser for "Download" — doesn't
  // require the document to be saved first.
  @Post('render-preview')
  async renderPreview(@Body() body: any, @Res() res: Response) {
    try {
      const buffer = await this.service.renderPdfBuffer(body.data);
      res.set({
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="${(body.name || 'document').replace(/[^a-z0-9]+/gi, '-')}.pdf"`,
      });
      res.send(buffer);
    } catch (error: any) {
      throw new HttpException(error.message, error.status || 400);
    }
  }

  @Post('documents/:id/send-email')
  async sendEmail(@Param('id') id: string, @Body() body: any, @Req() req: RequestWithAdmin) {
    try {
      return await this.service.sendDocumentByEmail(id, body, this.adminId(req));
    } catch (error: any) {
      throw new HttpException(error.message, error.status || 400);
    }
  }
}
