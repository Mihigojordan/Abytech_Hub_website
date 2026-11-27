import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common';
import { PrismaService } from 'src/prisma/prisma.service';

const PASSING_SCORE = 7;

@Injectable()
export class SalesInternService {
  constructor(private prisma: PrismaService) {}

  // ─── Dashboard computation (replaces the workbook's "Weekly Dashboard" formulas) ──

  private computeDashboard(evaluation: {
    targetQualifiedLeads: number;
    targetSignedContracts: number;
    targetBusinessContacts: number;
    targetProductDemos: number;
    productKnowledgeScore: number | null;
    leadGenScore: number | null;
    salesConversionScore: number | null;
    dailyActivities: {
      businessesContacted: number;
      qualifiedLeads: number;
      productDemos: number;
      followUps: number;
      contractsSigned: number;
      salesValue: number;
    }[];
  }) {
    const totals = evaluation.dailyActivities.reduce(
      (acc, d) => ({
        businessesContacted: acc.businessesContacted + d.businessesContacted,
        qualifiedLeads: acc.qualifiedLeads + d.qualifiedLeads,
        productDemos: acc.productDemos + d.productDemos,
        followUps: acc.followUps + d.followUps,
        contractsSigned: acc.contractsSigned + d.contractsSigned,
        salesValue: acc.salesValue + d.salesValue,
      }),
      { businessesContacted: 0, qualifiedLeads: 0, productDemos: 0, followUps: 0, contractsSigned: 0, salesValue: 0 },
    );

    const achievement = (actual: number, target: number) => (target > 0 ? Math.round((actual / target) * 100) : 0);

    const kpis = [
      { key: 'qualifiedLeads', label: 'Qualified leads', target: evaluation.targetQualifiedLeads, actual: totals.qualifiedLeads },
      { key: 'signedContracts', label: 'Signed contracts', target: evaluation.targetSignedContracts, actual: totals.contractsSigned },
      { key: 'businessContacts', label: 'Business contacts', target: evaluation.targetBusinessContacts, actual: totals.businessesContacted },
      { key: 'productDemos', label: 'Product demos', target: evaluation.targetProductDemos, actual: totals.productDemos },
    ].map((k) => ({
      ...k,
      achievement: achievement(k.actual, k.target),
      status: k.actual >= k.target ? 'Completed' : 'In progress',
    }));

    const scores = [evaluation.productKnowledgeScore, evaluation.leadGenScore, evaluation.salesConversionScore];
    const hasAllScores = scores.every((s) => s !== null && s !== undefined);
    const totalScore = hasAllScores ? (scores as number[]).reduce((a, b) => a + b, 0) : null;
    const finalResult = totalScore === null ? 'PENDING' : totalScore >= PASSING_SCORE ? 'PASSED' : 'NOT_PASSED';

    return { totals, kpis, totalScore, passingScore: PASSING_SCORE, finalResult };
  }

  // ─── Evaluations ───────────────────────────────────────────────────────

  async findAllEvaluations() {
    const evaluations = await this.prisma.salesInternEvaluation.findMany({
      include: {
        dailyActivities: true,
        _count: { select: { leads: true, pipeline: true } },
        createdByAdmin: { select: { adminName: true } },
      },
      orderBy: { periodStart: 'desc' },
    });

    return evaluations.map(({ dailyActivities, _count, createdByAdmin, ...evaluation }) => ({
      ...evaluation,
      createdByAdminName: createdByAdmin?.adminName || null,
      leadCount: _count.leads,
      pipelineCount: _count.pipeline,
      dashboard: this.computeDashboard({ ...evaluation, dailyActivities }),
    }));
  }

  async findOneEvaluation(id: string) {
    const evaluation = await this.prisma.salesInternEvaluation.findUnique({
      where: { id },
      include: {
        dailyActivities: { orderBy: { date: 'asc' } },
        leads: { orderBy: { createdAt: 'asc' } },
        pipeline: { orderBy: { createdAt: 'asc' } },
        createdByAdmin: { select: { adminName: true } },
      },
    });
    if (!evaluation) throw new NotFoundException('Evaluation not found');

    const { createdByAdmin, ...rest } = evaluation;
    return {
      ...rest,
      createdByAdminName: createdByAdmin?.adminName || null,
      dashboard: this.computeDashboard(evaluation),
    };
  }

  private async assertEvaluationExists(id: string) {
    const exists = await this.prisma.salesInternEvaluation.findUnique({ where: { id }, select: { id: true } });
    if (!exists) throw new NotFoundException('Evaluation not found');
  }

  async createEvaluation(data: any, adminId: string) {
    if (!data?.internName?.trim()) throw new BadRequestException('Intern name is required');
    if (!data?.periodStart || !data?.periodEnd) throw new BadRequestException('Period start and end dates are required');

    const evaluation = await this.prisma.salesInternEvaluation.create({
      data: {
        internName: data.internName.trim(),
        supervisorName: data.supervisorName || null,
        periodStart: new Date(data.periodStart),
        periodEnd: new Date(data.periodEnd),
        targetQualifiedLeads: data.targetQualifiedLeads ?? 20,
        targetSignedContracts: data.targetSignedContracts ?? 2,
        targetBusinessContacts: data.targetBusinessContacts ?? 50,
        targetProductDemos: data.targetProductDemos ?? 10,
        createdByAdmin: { connect: { id: adminId } },
      },
    });
    return { message: 'Evaluation created successfully', evaluation };
  }

  async updateEvaluation(id: string, data: any) {
    await this.assertEvaluationExists(id);

    const update: any = {};
    const passthroughStrings = ['internName', 'supervisorName', 'evaluationComments', 'supervisorRecommendation'];
    for (const key of passthroughStrings) if (data[key] !== undefined) update[key] = data[key] || null;

    const passthroughInts = [
      'targetQualifiedLeads', 'targetSignedContracts', 'targetBusinessContacts', 'targetProductDemos',
      'productKnowledgeScore', 'leadGenScore', 'salesConversionScore',
    ];
    for (const key of passthroughInts) {
      if (data[key] !== undefined) update[key] = data[key] === null || data[key] === '' ? null : parseInt(data[key], 10);
    }

    if (data.periodStart !== undefined) update.periodStart = new Date(data.periodStart);
    if (data.periodEnd !== undefined) update.periodEnd = new Date(data.periodEnd);
    if (data.evaluationDate !== undefined) update.evaluationDate = data.evaluationDate ? new Date(data.evaluationDate) : null;

    const evaluation = await this.prisma.salesInternEvaluation.update({ where: { id }, data: update });
    return { message: 'Evaluation updated successfully', evaluation };
  }

  async deleteEvaluation(id: string) {
    await this.assertEvaluationExists(id);
    await this.prisma.salesInternEvaluation.delete({ where: { id } });
    return { message: 'Evaluation deleted successfully' };
  }

  // ─── Daily activity ────────────────────────────────────────────────────

  private normalizeActivity(data: any) {
    if (!data?.date) throw new BadRequestException('Date is required');
    const numeric = ['businessesContacted', 'qualifiedLeads', 'productDemos', 'followUps', 'contractsSigned'];
    const result: any = { date: new Date(data.date), notes: data.notes || null };
    for (const key of numeric) result[key] = parseInt(data[key], 10) || 0;
    result.salesValue = parseFloat(data.salesValue) || 0;
    return result;
  }

  async addDailyActivity(evaluationId: string, data: any) {
    await this.assertEvaluationExists(evaluationId);
    const entry = await this.prisma.dailyActivityLog.create({
      data: { ...this.normalizeActivity(data), evaluation: { connect: { id: evaluationId } } },
    });
    return { message: 'Daily activity logged', entry };
  }

  async updateDailyActivity(id: string, data: any) {
    const entry = await this.prisma.dailyActivityLog.update({ where: { id }, data: this.normalizeActivity(data) });
    return { message: 'Daily activity updated', entry };
  }

  async deleteDailyActivity(id: string) {
    await this.prisma.dailyActivityLog.delete({ where: { id } });
    return { message: 'Daily activity deleted' };
  }

  // ─── Lead register ─────────────────────────────────────────────────────

  private normalizeLead(data: any) {
    if (!data?.businessName?.trim()) throw new BadRequestException('Business name is required');
    return {
      businessName: data.businessName.trim(),
      contactPerson: data.contactPerson || null,
      contactInfo: data.contactInfo || null,
      businessType: data.businessType || null,
      opportunity: data.opportunity || null,
      isDecisionMaker: data.isDecisionMaker === undefined || data.isDecisionMaker === '' ? null : Boolean(data.isDecisionMaker),
      nextAction: data.nextAction || null,
      nextActionDate: data.nextActionDate ? new Date(data.nextActionDate) : null,
      status: data.status || 'NEW',
    };
  }

  async addLead(evaluationId: string, data: any) {
    await this.assertEvaluationExists(evaluationId);
    const lead = await this.prisma.salesLead.create({
      data: { ...this.normalizeLead(data), evaluation: { connect: { id: evaluationId } } },
    });
    return { message: 'Lead added', lead };
  }

  async updateLead(id: string, data: any) {
    const lead = await this.prisma.salesLead.update({ where: { id }, data: this.normalizeLead(data) });
    return { message: 'Lead updated', lead };
  }

  async deleteLead(id: string) {
    await this.prisma.salesLead.delete({ where: { id } });
    return { message: 'Lead deleted' };
  }

  // ─── Sales pipeline ────────────────────────────────────────────────────

  private normalizePipelineEntry(data: any) {
    if (!data?.businessName?.trim()) throw new BadRequestException('Business name is required');
    return {
      businessName: data.businessName.trim(),
      contactPerson: data.contactPerson || null,
      contactInfo: data.contactInfo || null,
      productPackage: data.productPackage || null,
      potentialValue: parseFloat(data.potentialValue) || 0,
      stage: data.stage || 'PROSPECTING',
      expectedCloseDate: data.expectedCloseDate ? new Date(data.expectedCloseDate) : null,
      notes: data.notes || null,
    };
  }

  async addPipelineEntry(evaluationId: string, data: any) {
    await this.assertEvaluationExists(evaluationId);
    const entry = await this.prisma.salesPipelineEntry.create({
      data: { ...this.normalizePipelineEntry(data), evaluation: { connect: { id: evaluationId } } },
    });
    return { message: 'Pipeline entry added', entry };
  }

  async updatePipelineEntry(id: string, data: any) {
    const entry = await this.prisma.salesPipelineEntry.update({ where: { id }, data: this.normalizePipelineEntry(data) });
    return { message: 'Pipeline entry updated', entry };
  }

  async deletePipelineEntry(id: string) {
    await this.prisma.salesPipelineEntry.delete({ where: { id } });
    return { message: 'Pipeline entry deleted' };
  }
}
