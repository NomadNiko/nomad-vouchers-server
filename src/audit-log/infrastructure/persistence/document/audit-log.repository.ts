import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { FilterQuery, Model } from 'mongoose';
import { AuditLogSchemaClass } from './entities/audit-log.schema';
import { AuditLog } from '../../../domain/audit-log';

@Injectable()
export class AuditLogRepository {
  constructor(
    @InjectModel(AuditLogSchemaClass.name)
    private readonly model: Model<AuditLogSchemaClass>,
  ) {}

  async create(data: Omit<AuditLog, 'id'>): Promise<void> {
    await this.model.create(data);
  }

  async findMany(params: {
    page: number;
    limit: number;
    action?: string;
    tenantId?: string;
    resourceType?: string;
  }): Promise<{ data: AuditLog[]; total: number }> {
    const where: FilterQuery<AuditLogSchemaClass> = {};
    if (params.action) where.action = { $regex: params.action, $options: 'i' };
    if (params.tenantId) where.tenantId = params.tenantId;
    if (params.resourceType) where.resourceType = params.resourceType;

    const [docs, total] = await Promise.all([
      this.model
        .find(where)
        .sort({ timestamp: -1 })
        .skip((params.page - 1) * params.limit)
        .limit(params.limit)
        .exec(),
      this.model.countDocuments(where).exec(),
    ]);

    return {
      data: docs.map((d) => ({
        id: d._id.toString(),
        timestamp: d.timestamp,
        tenantId: d.tenantId,
        tenantName: d.tenantName,
        userId: d.userId,
        userEmail: d.userEmail,
        action: d.action,
        resourceType: d.resourceType,
        resourceId: d.resourceId,
        details: d.details,
      })),
      total,
    };
  }
}
