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
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { AuthGuard } from '@nestjs/passport';
import { RolesGuard } from '../roles/roles.guard';
import { Roles } from '../roles/roles.decorator';
import { RoleEnum } from '../roles/roles.enum';
import { TenantsService } from './tenants.service';
import { CreateTenantDto } from './dto/create-tenant.dto';
import { UpdateTenantDto } from './dto/update-tenant.dto';
import { UserTenantAccessService } from '../user-tenant-access/user-tenant-access.service';
import { GiftCardSchemaClass } from '../gift-cards/infrastructure/persistence/document/entities/gift-card.schema';
import { EventEmitter2 } from '@nestjs/event-emitter';

@ApiTags('Tenants')
@ApiBearerAuth()
@Roles(RoleEnum.superAdmin)
@UseGuards(AuthGuard('jwt'), RolesGuard)
@Controller({ path: 'tenants', version: '1' })
export class TenantsController {
  constructor(
    private readonly service: TenantsService,
    private readonly userTenantAccessService: UserTenantAccessService,
    @InjectModel(GiftCardSchemaClass.name)
    private readonly giftCardModel: Model<GiftCardSchemaClass>,
    private readonly eventEmitter: EventEmitter2,
  ) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  async create(@Body() dto: CreateTenantDto) {
    const result = await this.service.create(dto);
    this.eventEmitter.emit('audit.tenant.created', {
      tenantId: result.id,
      action: 'tenant.created',
      resourceType: 'tenant',
      resourceId: result.id,
      details: { name: dto.name, slug: dto.slug },
    });
    return result;
  }

  @Get()
  @HttpCode(HttpStatus.OK)
  async findAll() {
    const tenants = await this.service.findAll();
    const tenantIds = tenants.map((t) => t.id);

    const [countResults, ...accessLists] = await Promise.all([
      this.giftCardModel.aggregate([
        { $match: { tenantId: { $in: tenantIds } } },
        { $group: { _id: '$tenantId', count: { $sum: 1 } } },
      ]),
      ...tenantIds.map((id) => this.userTenantAccessService.findByTenantId(id)),
    ]);

    const countMap = new Map(
      (countResults as { _id: string; count: number }[]).map((r) => [
        r._id,
        r.count,
      ]),
    );

    return tenants.map((t, i) => ({
      ...t,
      transactionCount: countMap.get(t.id) || 0,
      userCount: (accessLists[i] as any[]).length,
    }));
  }

  @Get(':id')
  @HttpCode(HttpStatus.OK)
  findOne(@Param('id') id: string) {
    return this.service.findById(id);
  }

  @Patch(':id')
  @HttpCode(HttpStatus.OK)
  async update(@Param('id') id: string, @Body() dto: UpdateTenantDto) {
    const result = await this.service.update(id, dto);
    this.eventEmitter.emit('audit.tenant.updated', {
      tenantId: id,
      action: 'tenant.updated',
      resourceType: 'tenant',
      resourceId: id,
      details: { changes: Object.keys(dto) },
    });
    return result;
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(@Param('id') id: string) {
    return this.service.remove(id);
  }
}
