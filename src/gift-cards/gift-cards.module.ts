import { Module } from '@nestjs/common';
import { GiftCardsController } from './gift-cards.controller';
import { GiftCardsService } from './gift-cards.service';
import { DocumentGiftCardPersistenceModule } from './infrastructure/persistence/document/document-persistence.module';
import { MailModule } from '../mail/mail.module';
import { GiftCardTemplatesModule } from '../gift-card-templates/gift-card-templates.module';
import { SettingsModule } from '../settings/settings.module';
import { StripeModule } from '../stripe/stripe.module';
import { UserTenantAccessModule } from '../user-tenant-access/user-tenant-access.module';
import { TenantsModule } from '../tenants/tenants.module';
import { WidgetsModule } from '../widgets/widgets.module';
import { TenantGuard } from '../tenants/tenant.guard';

@Module({
  imports: [
    DocumentGiftCardPersistenceModule,
    MailModule,
    GiftCardTemplatesModule,
    SettingsModule,
    StripeModule,
    UserTenantAccessModule,
    TenantsModule,
    WidgetsModule,
  ],
  controllers: [GiftCardsController],
  providers: [GiftCardsService, TenantGuard],
  exports: [GiftCardsService],
})
export class GiftCardsModule {}
