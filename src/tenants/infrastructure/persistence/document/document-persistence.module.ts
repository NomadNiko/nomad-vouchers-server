import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { TenantSchemaClass, TenantSchema } from './entities/tenant.schema';
import { TenantRepository } from '../tenant.repository';
import { TenantsDocumentRepository } from './repositories/tenant.repository';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: TenantSchemaClass.name, schema: TenantSchema },
    ]),
  ],
  providers: [
    { provide: TenantRepository, useClass: TenantsDocumentRepository },
  ],
  exports: [TenantRepository],
})
export class DocumentTenantPersistenceModule {}
