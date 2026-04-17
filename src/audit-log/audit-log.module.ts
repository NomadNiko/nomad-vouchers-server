import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import {
  AuditLogSchemaClass,
  AuditLogSchema,
} from './infrastructure/persistence/document/entities/audit-log.schema';
import {
  UserSchemaClass,
  UserSchema,
} from '../users/infrastructure/persistence/document/entities/user.schema';
import {
  TenantSchemaClass,
  TenantSchema,
} from '../tenants/infrastructure/persistence/document/entities/tenant.schema';
import { AuditLogRepository } from './infrastructure/persistence/document/audit-log.repository';
import { AuditLogService } from './audit-log.service';
import { AuditLogController } from './audit-log.controller';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: AuditLogSchemaClass.name, schema: AuditLogSchema },
      { name: UserSchemaClass.name, schema: UserSchema },
      { name: TenantSchemaClass.name, schema: TenantSchema },
    ]),
  ],
  controllers: [AuditLogController],
  providers: [AuditLogRepository, AuditLogService],
  exports: [AuditLogService],
})
export class AuditLogModule {}
