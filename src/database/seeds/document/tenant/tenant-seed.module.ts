import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { TenantSeedService } from './tenant-seed.service';
import {
  TenantSchemaClass,
  TenantSchema,
} from '../../../../tenants/infrastructure/persistence/document/entities/tenant.schema';
import {
  UserTenantAccessSchemaClass,
  UserTenantAccessSchema,
} from '../../../../user-tenant-access/infrastructure/persistence/document/entities/user-tenant-access.schema';
import {
  UserSchemaClass,
  UserSchema,
} from '../../../../users/infrastructure/persistence/document/entities/user.schema';
import {
  GiftCardSchemaClass,
  GiftCardSchema,
} from '../../../../gift-cards/infrastructure/persistence/document/entities/gift-card.schema';
import {
  GiftCardTemplateSchemaClass,
  GiftCardTemplateSchema,
} from '../../../../gift-card-templates/infrastructure/persistence/document/entities/gift-card-template.schema';
import {
  WidgetSchemaClass,
  WidgetSchema,
} from '../../../../widgets/infrastructure/persistence/document/entities/widget.schema';
import {
  SettingsSchemaClass,
  SettingsSchema,
} from '../../../../settings/infrastructure/persistence/document/entities/settings.schema';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: TenantSchemaClass.name, schema: TenantSchema },
      {
        name: UserTenantAccessSchemaClass.name,
        schema: UserTenantAccessSchema,
      },
      { name: UserSchemaClass.name, schema: UserSchema },
      { name: GiftCardSchemaClass.name, schema: GiftCardSchema },
      {
        name: GiftCardTemplateSchemaClass.name,
        schema: GiftCardTemplateSchema,
      },
      { name: WidgetSchemaClass.name, schema: WidgetSchema },
      { name: SettingsSchemaClass.name, schema: SettingsSchema },
    ]),
  ],
  providers: [TenantSeedService],
  exports: [TenantSeedService],
})
export class TenantSeedModule {}
