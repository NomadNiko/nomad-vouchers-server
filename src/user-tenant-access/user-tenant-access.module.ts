import { Module, forwardRef } from '@nestjs/common';
import { UserTenantAccessService } from './user-tenant-access.service';
import { UserTenantAccessController } from './user-tenant-access.controller';
import { DocumentUserTenantAccessPersistenceModule } from './infrastructure/persistence/document/document-persistence.module';
import { UsersModule } from '../users/users.module';

@Module({
  imports: [
    DocumentUserTenantAccessPersistenceModule,
    forwardRef(() => UsersModule),
  ],
  controllers: [UserTenantAccessController],
  providers: [UserTenantAccessService],
  exports: [UserTenantAccessService],
})
export class UserTenantAccessModule {}
