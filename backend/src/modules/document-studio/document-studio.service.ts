import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import * as fs from 'fs';
import * as path from 'path';
import { PrismaService } from 'src/prisma/prisma.service';
import { CloudinaryService } from 'src/global/cloudinary/cloudinary.service';
import { EmailService } from 'src/global/email/email.service';
import { NotificationService } from '../notification/notification.service';
import { DocumentRendererService } from './document-renderer.service';
import { DocStudioData } from './types';

@Injectable()
export class DocumentStudioService {
  constructor(
    private prisma: PrismaService,
    private cloudinaryService: CloudinaryService,
    private emailService: EmailService,
    private notificationService: NotificationService,
    private renderer: DocumentRendererService,
  ) {}

  // ── Templates ──────────────────────────────────────────────────────────

  async findAllTemplates() {
    return this.prisma.documentTemplate.findMany({
      orderBy: [{ isPredefined: 'desc' }, { createdAt: 'desc' }],
      include: { createdByAdmin: { select: { adminName: true } } },
    });
  }

  async findOneTemplate(id: string) {
    const template = await this.prisma.documentTemplate.findUnique({ where: { id } });
    if (!template) throw new NotFoundException('Template not found');
    return template;
  }

  async createTemplate(data: { name: string; category: string; data: DocStudioData }, adminId: string) {
    if (!data.name?.trim()) throw new BadRequestException('Template name is required');
    if (!data.data?.pages?.length) throw new BadRequestException('A template needs at least one page');

    return this.prisma.documentTemplate.create({
      data: {
        name: data.name.trim(),
        category: data.category || 'custom',
        data: data.data as any,
        createdByAdmin: { connect: { id: adminId } },
      },
    });
  }

  async updateTemplate(id: string, data: { name?: string; category?: string; data?: DocStudioData }) {
    const template = await this.findOneTemplate(id);
    if (template.isPredefined) {
      throw new BadRequestException('Predefined templates cannot be edited — save your changes as a new template instead');
    }
    return this.prisma.documentTemplate.update({
      where: { id },
      data: {
        ...(data.name !== undefined ? { name: data.name } : {}),
        ...(data.category !== undefined ? { category: data.category } : {}),
        ...(data.data !== undefined ? { data: data.data as any } : {}),
      },
    });
  }

  async deleteTemplate(id: string) {
    const template = await this.findOneTemplate(id);
    if (template.isPredefined) {
      throw new BadRequestException('Predefined templates cannot be deleted');
    }
    return this.prisma.documentTemplate.delete({ where: { id } });
  }

  // ── Generated documents ───────────────────────────────────────────────

  async findAllDocuments(page = 1, limit = 20, search = '') {
    const skip = (page - 1) * limit;
    const where: any = search ? { name: { contains: search } } : {};

    const [data, total] = await Promise.all([
      this.prisma.generatedDocument.findMany({
        where,
        include: { createdByAdmin: { select: { adminName: true } }, template: { select: { name: true } } },
        orderBy: { updatedAt: 'desc' },
        skip,
        take: limit,
      }),
      this.prisma.generatedDocument.count({ where }),
    ]);

    return { data, pagination: { total, page, limit, totalPages: Math.ceil(total / limit) } };
  }

  async findOneDocument(id: string) {
    const document = await this.prisma.generatedDocument.findUnique({
      where: { id },
      include: { createdByAdmin: { select: { adminName: true } }, template: { select: { name: true } } },
    });
    if (!document) throw new NotFoundException('Document not found');
    return document;
  }

  async createDocument(data: { name: string; templateId?: string; data: DocStudioData }, adminId: string) {
    if (!data.name?.trim()) throw new BadRequestException('Document name is required');
    if (!data.data?.pages?.length) throw new BadRequestException('A document needs at least one page');

    return this.prisma.generatedDocument.create({
      data: {
        name: data.name.trim(),
        data: data.data as any,
        ...(data.templateId ? { template: { connect: { id: data.templateId } } } : {}),
        createdByAdmin: { connect: { id: adminId } },
      },
    });
  }

  async updateDocument(id: string, data: { name?: string; data?: DocStudioData }) {
    await this.findOneDocument(id);
    return this.prisma.generatedDocument.update({
      where: { id },
      data: {
        ...(data.name !== undefined ? { name: data.name } : {}),
        ...(data.data !== undefined ? { data: data.data as any, status: 'DRAFT', pdfUrl: null, pdfPublicId: null } : {}),
      },
    });
  }

  async deleteDocument(id: string) {
    const document = await this.findOneDocument(id);
    if (document.pdfPublicId) {
      await this.cloudinaryService.deleteImage(document.pdfPublicId).catch(() => null);
    }
    return this.prisma.generatedDocument.delete({ where: { id } });
  }

  // ── PDF generation ─────────────────────────────────────────────────────

  async renderPdfBuffer(docData: DocStudioData): Promise<Buffer> {
    return this.renderer.renderToPdfBuffer(docData);
  }

  async generateAndStorePdf(id: string) {
    const document = await this.findOneDocument(id);
    const buffer = await this.renderer.renderToPdfBuffer(document.data as any);

    const tempDir = path.join(process.cwd(), 'uploads', 'generated_documents');
    fs.mkdirSync(tempDir, { recursive: true });
    const tempPath = path.join(tempDir, `doc-${id}-${Date.now()}.pdf`);
    fs.writeFileSync(tempPath, buffer);

    // Remove the previous PDF from Cloudinary before uploading the new one
    if (document.pdfPublicId) {
      await this.cloudinaryService.deleteImage(document.pdfPublicId).catch(() => null);
    }

    const uploadResult = await this.cloudinaryService.uploadDocument(tempPath);

    const updated = await this.prisma.generatedDocument.update({
      where: { id },
      data: {
        pdfUrl: uploadResult.secure_url,
        pdfPublicId: uploadResult.public_id,
        status: document.status === 'SENT' ? 'SENT' : 'FINAL',
      },
    });

    return { pdfUrl: updated.pdfUrl, document: updated };
  }

  // ── Email ───────────────────────────────────────────────────────────────

  async sendDocumentByEmail(
    id: string,
    body: { to: string; recipientName?: string; subject?: string; message?: string },
    adminId: string,
  ) {
    if (!body.to?.trim()) throw new BadRequestException('Recipient email is required');

    let document = await this.findOneDocument(id);
    if (!document.pdfUrl) {
      const result = await this.generateAndStorePdf(id);
      document = result.document as any;
    }

    const buffer = await this.renderer.renderToPdfBuffer(document.data as any);
    const admin = await this.prisma.admin.findUnique({ where: { id: adminId }, select: { adminName: true } });
    const now = new Date();

    await this.emailService.sendEmailWithAttachment(
      body.to.trim(),
      body.subject || `${document.name} from Abytech Hub`,
      'Document-sent-notification',
      {
        documentName: document.name,
        recipientName: body.recipientName || '',
        senderName: admin?.adminName || 'Abytech Hub',
        message: body.message || 'Please find the attached document.',
        date: now.toLocaleDateString(),
        year: now.getFullYear(),
      },
      [{ content: buffer, filename: `${document.name.replace(/[^a-z0-9]+/gi, '-')}.pdf` }],
    );

    const updated = await this.prisma.generatedDocument.update({
      where: { id },
      data: { status: 'SENT', sentToEmail: body.to.trim(), sentAt: now },
    });

    const admins = await this.prisma.admin.findMany({
      where: {
        OR: [
          { isSuperAdmin: true },
          { permissions: { some: { permission: { name: 'document_studio_management' } } } },
        ],
      },
      select: { id: true },
    });

    this.notificationService
      .createNotification({
        recipients: admins.map((a) => ({ id: a.id, type: 'ADMIN' as const, read: a.id === adminId, link: '/admin/dashboard/document-studio' })),
        senderId: adminId,
        senderType: 'ADMIN',
        title: 'Document Sent',
        message: `${admin?.adminName || 'An admin'} sent "${document.name}" to ${body.to.trim()}`,
      })
      .catch((err) => console.error('Failed to send document notification:', err));

    return updated;
  }
}
