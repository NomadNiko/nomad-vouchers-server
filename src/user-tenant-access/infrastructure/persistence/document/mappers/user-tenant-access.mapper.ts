import { UserTenantAccess } from '../../../../domain/user-tenant-access';
import { UserTenantAccessSchemaClass } from '../entities/user-tenant-access.schema';

export class UserTenantAccessMapper {
  static toDomain(raw: UserTenantAccessSchemaClass): UserTenantAccess {
    const a = new UserTenantAccess();
    a.id = raw._id.toString();
    a.userId = raw.userId;
    a.tenantId = raw.tenantId;
    a.role = raw.role as UserTenantAccess['role'];
    a.createdAt = raw.createdAt;
    return a;
  }
}
