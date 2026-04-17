import { Module, forwardRef } from '@nestjs/common';

import { UsersController } from './users.controller';

import { UsersService } from './users.service';
import { DocumentUserPersistenceModule } from './infrastructure/persistence/document/document-persistence.module';
import { RelationalUserPersistenceModule } from './infrastructure/persistence/relational/relational-persistence.module';
import { DatabaseConfig } from '../database/config/database-config.type';
import databaseConfig from '../database/config/database.config';
import { FilesModule } from '../files/files.module';
import { UserTenantAccessModule } from '../user-tenant-access/user-tenant-access.module';
import { TenantsModule } from '../tenants/tenants.module';
import { TenantGuard } from '../tenants/tenant.guard';

// <database-block>
const infrastructurePersistenceModule = (databaseConfig() as DatabaseConfig)
  .isDocumentDatabase
  ? DocumentUserPersistenceModule
  : RelationalUserPersistenceModule;
// </database-block>

@Module({
  imports: [
    infrastructurePersistenceModule,
    FilesModule,
    forwardRef(() => UserTenantAccessModule),
    TenantsModule,
  ],
  controllers: [UsersController],
  providers: [UsersService, TenantGuard],
  exports: [UsersService, infrastructurePersistenceModule],
})
export class UsersModule {}
