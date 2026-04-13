import { Module } from '@nestjs/common';
import { GiftCardTemplatesController } from './gift-card-templates.controller';
import { GiftCardTemplatesService } from './gift-card-templates.service';
import { DocumentGiftCardTemplatePersistenceModule } from './infrastructure/persistence/document/document-persistence.module';
import { UserTenantAccessModule } from '../user-tenant-access/user-tenant-access.module';
import { TenantGuard } from '../tenants/tenant.guard';

@Module({
  imports: [DocumentGiftCardTemplatePersistenceModule, UserTenantAccessModule],
  controllers: [GiftCardTemplatesController],
  providers: [GiftCardTemplatesService, TenantGuard],
  exports: [GiftCardTemplatesService],
})
export class GiftCardTemplatesModule {}
