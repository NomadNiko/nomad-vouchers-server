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

@ApiTags('User Tenant Access')
@ApiBearerAuth()
@Roles(RoleEnum.superAdmin)
@UseGuards(AuthGuard('jwt'), RolesGuard)
@Controller({ path: 'user-tenant-access', version: '1' })
export class UserTenantAccessController {
  constructor(private readonly service: UserTenantAccessService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  create(@Body() dto: CreateUserTenantAccessDto) {
    return this.service.create(dto);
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
  update(@Param('id') id: string, @Body() dto: UpdateUserTenantAccessDto) {
    return this.service.update(id, dto);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(@Param('id') id: string) {
    return this.service.remove(id);
  }
}
