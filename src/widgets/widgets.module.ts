import { Module } from '@nestjs/common';
import { WidgetsController } from './widgets.controller';
import { WidgetsService } from './widgets.service';
import { DocumentWidgetPersistenceModule } from './infrastructure/persistence/document/document-persistence.module';
import { UserTenantAccessModule } from '../user-tenant-access/user-tenant-access.module';
import { TenantGuard } from '../tenants/tenant.guard';

@Module({
  imports: [DocumentWidgetPersistenceModule, UserTenantAccessModule],
  controllers: [WidgetsController],
  providers: [WidgetsService, TenantGuard],
  exports: [WidgetsService],
})
export class WidgetsModule {}
