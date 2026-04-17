import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { TenantsService } from './tenants.service';
import { TenantsController } from './tenants.controller';
import { DocumentTenantPersistenceModule } from './infrastructure/persistence/document/document-persistence.module';
import { UserTenantAccessModule } from '../user-tenant-access/user-tenant-access.module';
import {
  GiftCardSchemaClass,
  GiftCardSchema,
} from '../gift-cards/infrastructure/persistence/document/entities/gift-card.schema';

@Module({
  imports: [
    DocumentTenantPersistenceModule,
    UserTenantAccessModule,
    MongooseModule.forFeature([
      { name: GiftCardSchemaClass.name, schema: GiftCardSchema },
    ]),
  ],
  controllers: [TenantsController],
  providers: [TenantsService],
  exports: [TenantsService],
})
export class TenantsModule {}
