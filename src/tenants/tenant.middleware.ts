import { Injectable, NestMiddleware } from '@nestjs/common';
import { Request, Response, NextFunction } from 'express';

/**
 * Extracts x-tenant-id header and attaches it to request.tenantId.
 * Does NOT validate access — that's done by TenantGuard on protected routes.
 */
@Injectable()
export class TenantMiddleware implements NestMiddleware {
  use(req: Request, _res: Response, next: NextFunction) {
    const tenantId = req.headers['x-tenant-id'] as string | undefined;
    if (tenantId) {
      (req as any).tenantId = tenantId;
    }
    next();
  }
}
