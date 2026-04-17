import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  UseGuards,
  HttpStatus,
  HttpCode,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { AuthGuard } from '@nestjs/passport';
import { RolesGuard } from '../roles/roles.guard';
import { Roles } from '../roles/roles.decorator';
import { RoleEnum } from '../roles/roles.enum';
import { UserTenantAccessService } from './user-tenant-access.service';
import { CreateUserTenantAccessDto } from './dto/create-user-tenant-access.dto';
import { UpdateUserTenantAccessDto } from './dto/update-user-tenant-access.dto';
import { UsersService } from '../users/users.service';
import { EventEmitter2 } from '@nestjs/event-emitter';

@ApiTags('User Tenant Access')
@ApiBearerAuth()
@Roles(RoleEnum.superAdmin)
@UseGuards(AuthGuard('jwt'), RolesGuard)
@Controller({ path: 'user-tenant-access', version: '1' })
export class UserTenantAccessController {
  constructor(
    private readonly service: UserTenantAccessService,
    private readonly usersService: UsersService,
    private readonly eventEmitter: EventEmitter2,
  ) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  async create(@Body() dto: CreateUserTenantAccessDto) {
    const result = await this.service.create(dto);
    await this.syncGlobalRole(dto.userId);
    this.eventEmitter.emit('audit.access.granted', {
      tenantId: dto.tenantId,
      action: 'access.granted',
      resourceType: 'user',
      resourceId: dto.userId,
      details: { role: dto.role },
    });
    return result;
  }

  @Get('tenant/:tenantId')
  @HttpCode(HttpStatus.OK)
  findByTenant(@Param('tenantId') tenantId: string) {
    return this.service.findByTenantId(tenantId);
  }

  @Get('user/:userId')
  @HttpCode(HttpStatus.OK)
  findByUser(@Param('userId') userId: string) {
    return this.service.findByUserId(userId);
  }

  @Patch(':id')
  @HttpCode(HttpStatus.OK)
  async update(
    @Param('id') id: string,
    @Body() dto: UpdateUserTenantAccessDto,
  ) {
    const result = await this.service.update(id, dto);
    if (result) {
      await this.syncGlobalRole(result.userId);
      this.eventEmitter.emit('audit.access.updated', {
        tenantId: result.tenantId,
        action: 'access.updated',
        resourceType: 'user',
        resourceId: result.userId,
        details: { role: dto.role },
      });
    }
    return result;
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  async remove(@Param('id') id: string) {
    // Look up all access records to find which user this belongs to
    // We need to find the userId before deleting
    const record = await this.service.findById(id);
    await this.service.remove(id);
    if (record) {
      await this.syncGlobalRole(record.userId);
      this.eventEmitter.emit('audit.access.removed', {
        tenantId: record.tenantId,
        action: 'access.removed',
        resourceType: 'user',
        resourceId: record.userId,
      });
    }
  }

  /**
   * Recalculates a user's global role to match their highest tenant role.
   * superAdmin is never touched.
   */
  private async syncGlobalRole(userId: string): Promise<void> {
    const user = await this.usersService.findById(userId);
    if (!user || Number(user.role?.id) === RoleEnum.superAdmin) return;

    const allAccess = await this.service.findByUserId(userId);
    const hasAdmin = allAccess.some((a) => a.role === 'admin');
    const hasStaff = allAccess.some((a) => a.role === 'staff');

    const targetRole = hasAdmin
      ? RoleEnum.admin
      : hasStaff
        ? RoleEnum.staff
        : RoleEnum.user;

    if (Number(user.role?.id) !== targetRole) {
      await this.usersService.update(userId, { role: { id: targetRole } });
    }
  }
}
