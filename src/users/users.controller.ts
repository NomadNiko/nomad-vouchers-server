import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  UseGuards,
  Query,
  HttpStatus,
  HttpCode,
  SerializeOptions,
  Req,
} from '@nestjs/common';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { EventEmitter2 } from '@nestjs/event-emitter';
import {
  ApiBearerAuth,
  ApiCreatedResponse,
  ApiOkResponse,
  ApiParam,
  ApiTags,
} from '@nestjs/swagger';
import { Roles } from '../roles/roles.decorator';
import { RoleEnum } from '../roles/roles.enum';
import { AuthGuard } from '@nestjs/passport';

import {
  InfinityPaginationResponse,
  InfinityPaginationResponseDto,
} from '../utils/dto/infinity-pagination-response.dto';
import { NullableType } from '../utils/types/nullable.type';
import { QueryUserDto } from './dto/query-user.dto';
import { User } from './domain/user';
import { UsersService } from './users.service';
import { RolesGuard } from '../roles/roles.guard';
import { TenantGuard } from '../tenants/tenant.guard';
import { infinityPagination } from '../utils/infinity-pagination';
import { UserTenantAccessService } from '../user-tenant-access/user-tenant-access.service';
import { TenantsService } from '../tenants/tenants.service';

@ApiBearerAuth()
@Roles(RoleEnum.admin)
@UseGuards(AuthGuard('jwt'), TenantGuard, RolesGuard)
@ApiTags('Users')
@Controller({
  path: 'users',
  version: '1',
})
export class UsersController {
  constructor(
    private readonly usersService: UsersService,
    private readonly userTenantAccessService: UserTenantAccessService,
    private readonly tenantsService: TenantsService,
    private readonly eventEmitter: EventEmitter2,
  ) {}

  @ApiCreatedResponse({
    type: User,
  })
  @SerializeOptions({
    groups: ['admin'],
  })
  @Post()
  @HttpCode(HttpStatus.CREATED)
  async create(
    @Body() createProfileDto: CreateUserDto,
    @Req() req,
  ): Promise<User> {
    const user = await this.usersService.create(createProfileDto);
    const tenantId = req.tenantId as string | undefined;
    if (tenantId) {
      const roleId = String(createProfileDto.role?.id);
      const tenantRole =
        roleId === String(RoleEnum.admin)
          ? 'admin'
          : roleId === String(RoleEnum.staff)
            ? 'staff'
            : 'user';
      await this.userTenantAccessService.create({
        userId: String(user.id),
        tenantId,
        role: tenantRole as 'admin' | 'staff' | 'user',
      });
    }
    this.eventEmitter.emit('audit.user.created', {
      tenantId,
      userId: String(req.user?.id),
      action: 'user.created',
      resourceType: 'user',
      resourceId: String(user.id),
      details: { email: user.email, role: createProfileDto.role?.id },
    });
    return user;
  }

  @ApiOkResponse({
    type: InfinityPaginationResponse(User),
  })
  @SerializeOptions({
    groups: ['admin'],
  })
  @Get()
  @HttpCode(HttpStatus.OK)
  async findAll(
    @Query() query: QueryUserDto,
    @Req() req,
  ): Promise<InfinityPaginationResponseDto<User>> {
    const page = query?.page ?? 1;
    let limit = query?.limit ?? 10;
    if (limit > 50) {
      limit = 50;
    }

    const tenantId = req.tenantId as string | undefined;
    const isSuperAdmin =
      String(req.user?.role?.id) === String(RoleEnum.superAdmin);

    // Tenant admins: only see users in their tenant
    let userIds: string[] | undefined;
    if (tenantId && !isSuperAdmin) {
      const accessList =
        await this.userTenantAccessService.findByTenantId(tenantId);
      userIds = accessList.map((a) => a.userId);
      if (userIds.length === 0) {
        return infinityPagination([], { page, limit });
      }
    }

    const users = await this.usersService.findManyWithPagination({
      filterOptions: query?.filters,
      sortOptions: query?.sort,
      paginationOptions: { page, limit },
      userIds,
    });

    // For super admins, attach tenant info to each user
    if (isSuperAdmin) {
      const allTenants = await this.tenantsService.findAll();
      const tenantMap = new Map(allTenants.map((t) => [t.id, t.name]));
      const enriched = await Promise.all(
        users.map(async (u) => {
          const access = await this.userTenantAccessService.findByUserId(
            String(u.id),
          );
          return {
            ...u,
            tenantAccess: access.map((a) => ({
              tenantId: a.tenantId,
              tenantName: tenantMap.get(a.tenantId) || a.tenantId,
              role: a.role,
            })),
          };
        }),
      );
      return infinityPagination(enriched, { page, limit });
    }

    return infinityPagination(users, { page, limit });
  }

  @ApiOkResponse({
    type: User,
  })
  @SerializeOptions({
    groups: ['admin'],
  })
  @Get(':id')
  @HttpCode(HttpStatus.OK)
  @ApiParam({
    name: 'id',
    type: String,
    required: true,
  })
  findOne(@Param('id') id: User['id']): Promise<NullableType<User>> {
    return this.usersService.findById(id);
  }

  @ApiOkResponse({
    type: User,
  })
  @SerializeOptions({
    groups: ['admin'],
  })
  @Patch(':id')
  @HttpCode(HttpStatus.OK)
  @ApiParam({
    name: 'id',
    type: String,
    required: true,
  })
  async update(
    @Param('id') id: User['id'],
    @Body() updateProfileDto: UpdateUserDto,
    @Req() req,
  ): Promise<User | null> {
    const result = await this.usersService.update(id, updateProfileDto);
    this.eventEmitter.emit('audit.user.updated', {
      tenantId: req.tenantId,
      userId: String(req.user?.id),
      action: 'user.updated',
      resourceType: 'user',
      resourceId: String(id),
      details: { changes: Object.keys(updateProfileDto) },
    });
    return result;
  }

  @Delete(':id')
  @ApiParam({
    name: 'id',
    type: String,
    required: true,
  })
  @HttpCode(HttpStatus.NO_CONTENT)
  async remove(@Param('id') id: User['id'], @Req() req): Promise<void> {
    await this.usersService.remove(id);
    this.eventEmitter.emit('audit.user.deleted', {
      tenantId: req.tenantId,
      userId: String(req.user?.id),
      action: 'user.deleted',
      resourceType: 'user',
      resourceId: String(id),
    });
  }
}
