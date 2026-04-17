import {
  Controller,
  Get,
  Query,
  UseGuards,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { AuthGuard } from '@nestjs/passport';
import { RolesGuard } from '../roles/roles.guard';
import { Roles } from '../roles/roles.decorator';
import { RoleEnum } from '../roles/roles.enum';
import { AuditLogService } from './audit-log.service';
import { UserSchemaClass } from '../users/infrastructure/persistence/document/entities/user.schema';
import { TenantSchemaClass } from '../tenants/infrastructure/persistence/document/entities/tenant.schema';

@ApiTags('Audit Logs')
@ApiBearerAuth()
@Roles(RoleEnum.superAdmin)
@UseGuards(AuthGuard('jwt'), RolesGuard)
@Controller({ path: 'audit-logs', version: '1' })
export class AuditLogController {
  constructor(
    private readonly service: AuditLogService,
    @InjectModel(UserSchemaClass.name)
    private readonly userModel: Model<UserSchemaClass>,
    @InjectModel(TenantSchemaClass.name)
    private readonly tenantModel: Model<TenantSchemaClass>,
  ) {}

  @Get()
  @HttpCode(HttpStatus.OK)
  async findAll(
    @Query('page') page?: number,
    @Query('limit') limit?: number,
    @Query('action') action?: string,
    @Query('tenantId') tenantId?: string,
    @Query('resourceType') resourceType?: string,
  ) {
    const result = await this.service.findMany({
      page: page ?? 1,
      limit: Math.min(limit ?? 25, 100),
      action,
      tenantId,
      resourceType,
    });

    const userIds = [
      ...new Set(result.data.map((d) => d.userId).filter(Boolean)),
    ];
    const tenantIds = [
      ...new Set(result.data.map((d) => d.tenantId).filter(Boolean)),
    ];

    const [users, tenants] = await Promise.all([
      userIds.length
        ? this.userModel.find({ _id: { $in: userIds } }).exec()
        : [],
      tenantIds.length
        ? this.tenantModel.find({ _id: { $in: tenantIds } }).exec()
        : [],
    ]);

    const userNameMap = new Map<string, string>(
      users.map(
        (u) =>
          [
            u._id.toString(),
            `${u.firstName || ''} ${u.lastName || ''}`.trim(),
          ] as [string, string],
      ),
    );
    const userEmailMap = new Map<string, string | null>(
      users.map((u) => [u._id.toString(), u.email] as [string, string | null]),
    );
    const tenantNameMap = new Map<string, string>(
      tenants.map((t) => [t._id.toString(), t.name] as [string, string]),
    );

    return {
      ...result,
      data: result.data.map((d) => ({
        ...d,
        userName: d.userId ? userNameMap.get(d.userId) : undefined,
        userEmail:
          d.userEmail || (d.userId ? userEmailMap.get(d.userId) : undefined),
        tenantName:
          d.tenantName ||
          (d.tenantId ? tenantNameMap.get(d.tenantId) : undefined),
      })),
    };
  }
}
