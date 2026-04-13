import { Injectable, CanActivate, ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { RoleEnum } from './roles.enum';

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const roles = this.reflector.getAllAndOverride<(number | string)[]>(
      'roles',
      [context.getClass(), context.getHandler()],
    );
    if (!roles.length) {
      return true;
    }
    const request = context.switchToHttp().getRequest();
    const userRoleId = String(request.user?.role?.id);

    // SuperAdmins can access everything
    if (userRoleId === String(RoleEnum.superAdmin)) {
      return true;
    }

    // If there's a tenant-scoped role (set by TenantGuard), use it
    const tenantRole = request.tenantRole as string | undefined;
    if (tenantRole) {
      const tenantRoleMap: Record<string, string> = {
        admin: String(RoleEnum.admin),
        staff: String(RoleEnum.staff),
        user: String(RoleEnum.user),
      };
      const mappedRoleId = tenantRoleMap[tenantRole];
      if (mappedRoleId) {
        return roles.map(String).includes(mappedRoleId);
      }
    }

    // Fallback to global role
    return roles.map(String).includes(userRoleId);
  }
}
