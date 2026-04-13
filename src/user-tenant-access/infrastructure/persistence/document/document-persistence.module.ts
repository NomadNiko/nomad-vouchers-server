import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import {
  UserTenantAccessSchemaClass,
  UserTenantAccessSchema,
} from './entities/user-tenant-access.schema';
import { UserTenantAccessRepository } from '../user-tenant-access.repository';
import { UserTenantAccessDocumentRepository } from './repositories/user-tenant-access.repository';

@Module({
  imports: [
    MongooseModule.forFeature([
      {
        name: UserTenantAccessSchemaClass.name,
        schema: UserTenantAccessSchema,
      },
    ]),
  ],
  providers: [
    {
      provide: UserTenantAccessRepository,
      useClass: UserTenantAccessDocumentRepository,
    },
  ],
  exports: [UserTenantAccessRepository],
})
export class DocumentUserTenantAccessPersistenceModule {}
