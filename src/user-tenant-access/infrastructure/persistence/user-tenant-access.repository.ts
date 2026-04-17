import { UserTenantAccess } from '../../domain/user-tenant-access';
import { NullableType } from '../../../utils/types/nullable.type';

export abstract class UserTenantAccessRepository {
  abstract create(
    data: Pick<UserTenantAccess, 'userId' | 'tenantId' | 'role'>,
  ): Promise<UserTenantAccess>;
  abstract findById(id: string): Promise<NullableType<UserTenantAccess>>;
  abstract findByUserId(userId: string): Promise<UserTenantAccess[]>;
  abstract findByTenantId(tenantId: string): Promise<UserTenantAccess[]>;
  abstract findByUserAndTenant(
    userId: string,
    tenantId: string,
  ): Promise<NullableType<UserTenantAccess>>;
  abstract update(
    id: string,
    data: Partial<UserTenantAccess>,
  ): Promise<NullableType<UserTenantAccess>>;
  abstract remove(id: string): Promise<void>;
  abstract removeByUserAndTenant(
    userId: string,
    tenantId: string,
  ): Promise<void>;
}
