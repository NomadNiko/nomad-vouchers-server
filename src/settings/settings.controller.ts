import {
  Body,
  Controller,
  Get,
  Patch,
  Query,
  UseGuards,
  Request,
  Req,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { RolesGuard } from '../roles/roles.guard';
import { Roles } from '../roles/roles.decorator';
import { RoleEnum } from '../roles/roles.enum';
import { ApiTags } from '@nestjs/swagger';
import { SettingsService } from './settings.service';
import { UpdateSettingsDto } from './dto/update-settings.dto';
import { Settings } from './domain/settings';
import { EventEmitter2 } from '@nestjs/event-emitter';

@ApiTags('Settings')
@Controller({ path: 'settings', version: '1' })
export class SettingsController {
  constructor(
    private readonly service: SettingsService,
    private readonly eventEmitter: EventEmitter2,
  ) {}

  @Get()
  get(@Query('tenantId') queryTenantId: string, @Req() req): Promise<Settings> {
    return this.service.get(queryTenantId || req.tenantId);
  }

  @Get('public/payment-config')
  async getPublicPaymentConfig(
    @Query('tenantId') queryTenantId: string,
    @Req() req,
  ) {
    const s = await this.service.get(queryTenantId || req.tenantId);
    return {
      paymentMode: s.paymentMode,
      paymentGateway: s.paymentGateway,
    };
  }

  @Patch()
  @UseGuards(AuthGuard('jwt'), RolesGuard)
  @Roles(RoleEnum.admin, RoleEnum.superAdmin)
  async update(
    @Request() req,
    @Body() dto: UpdateSettingsDto,
  ): Promise<Settings> {
    const result = await this.service.update(req.tenantId, dto);
    this.eventEmitter.emit('audit.settings.updated', {
      tenantId: req.tenantId,
      userId: String(req.user?.id),
      action: 'settings.updated',
      resourceType: 'settings',
      details: { changes: Object.keys(dto) },
    });
    return result;
  }
}
