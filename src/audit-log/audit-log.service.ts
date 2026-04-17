import { Injectable } from '@nestjs/common';
import { OnEvent } from '@nestjs/event-emitter';
import { AuditLogRepository } from './infrastructure/persistence/document/audit-log.repository';

export interface AuditEvent {
  tenantId?: string;
  tenantName?: string;
  userId?: string;
  userEmail?: string;
  action: string;
  resourceType?: string;
  resourceId?: string;
  details?: Record<string, any>;
}

@Injectable()
export class AuditLogService {
  constructor(private readonly repository: AuditLogRepository) {}

  @OnEvent('audit.**')
  async handleAuditEvent(event: AuditEvent): Promise<void> {
    await this.repository
      .create({
        timestamp: new Date(),
        ...event,
      })
      .catch(() => {});
  }

  findMany(params: {
    page: number;
    limit: number;
    action?: string;
    tenantId?: string;
    resourceType?: string;
  }) {
    return this.repository.findMany(params);
  }
}
