import {
  Injectable,
  CanActivate,
  ExecutionContext,
  ForbiddenException,
} from '@nestjs/common';
import { RoleEnum } from '../roles/roles.enum';
import { UserTenantAccessService } from '../user-tenant-access/user-tenant-access.service';

/**
 * Validates that the authenticated user has access to the tenant
 * specified in request.tenantId (from x-tenant-id header).
 * SuperAdmins bypass the check.
 */
@Injectable()
export class TenantGuard implements CanActivate {
  constructor(
    private readonly userTenantAccessService: UserTenantAccessService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest();
    const user = request.user;
    const tenantId = request.tenantId;

    // No tenant header — let the controller decide if it's required
    if (!tenantId) return true;

    // SuperAdmins can access any tenant
    if (String(user?.role?.id) === String(RoleEnum.superAdmin)) return true;

    if (!user?.id) throw new ForbiddenException('Not authenticated');

    const access = await this.userTenantAccessService.findByUserAndTenant(
      String(user.id),
      tenantId,
    );

    if (!access) {
      throw new ForbiddenException('No access to this tenant');
    }

    // Attach the tenant-scoped role to the request for downstream use
    (request as any).tenantRole = access.role;
    return true;
  }
}
