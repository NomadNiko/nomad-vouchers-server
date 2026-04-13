import { Module } from '@nestjs/common';
import { UserTenantAccessService } from './user-tenant-access.service';
import { UserTenantAccessController } from './user-tenant-access.controller';
import { DocumentUserTenantAccessPersistenceModule } from './infrastructure/persistence/document/document-persistence.module';

@Module({
  imports: [DocumentUserTenantAccessPersistenceModule],
  controllers: [UserTenantAccessController],
  providers: [UserTenantAccessService],
  exports: [UserTenantAccessService],
})
export class UserTenantAccessModule {}
