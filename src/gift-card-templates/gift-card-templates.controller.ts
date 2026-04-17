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
  Request,
  Req,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOkResponse, ApiTags } from '@nestjs/swagger';
import { AuthGuard } from '@nestjs/passport';
import { RolesGuard } from '../roles/roles.guard';
import { Roles } from '../roles/roles.decorator';
import { RoleEnum } from '../roles/roles.enum';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { TenantGuard } from '../tenants/tenant.guard';
import { GiftCardTemplatesService } from './gift-card-templates.service';
import { CreateGiftCardTemplateDto } from './dto/create-gift-card-template.dto';
import { UpdateGiftCardTemplateDto } from './dto/update-gift-card-template.dto';
import { QueryGiftCardTemplateDto } from './dto/query-gift-card-template.dto';
import { GiftCardTemplate } from './domain/gift-card-template';
import {
  InfinityPaginationResponse,
  InfinityPaginationResponseDto,
} from '../utils/dto/infinity-pagination-response.dto';
import { infinityPagination } from '../utils/infinity-pagination';

@ApiTags('Gift Card Templates')
@Controller({
  path: 'gift-card-templates',
  version: '1',
})
export class GiftCardTemplatesController {
  constructor(
    private readonly service: GiftCardTemplatesService,
    private readonly eventEmitter: EventEmitter2,
  ) {}

  @Post()
  @ApiBearerAuth()
  @Roles(RoleEnum.admin)
  @UseGuards(AuthGuard('jwt'), TenantGuard, RolesGuard)
  @HttpCode(HttpStatus.CREATED)
  async create(
    @Body() dto: CreateGiftCardTemplateDto,
    @Request() req,
  ): Promise<GiftCardTemplate> {
    const result = await this.service.create(dto, req.user.id, req.tenantId);
    this.eventEmitter.emit('audit.template.created', {
      tenantId: req.tenantId,
      userId: String(req.user?.id),
      action: 'template.created',
      resourceType: 'template',
      resourceId: result.id,
      details: { name: dto.name },
    });
    return result;
  }

  @Get()
  @ApiBearerAuth()
  @Roles(RoleEnum.admin)
  @UseGuards(AuthGuard('jwt'), TenantGuard, RolesGuard)
  @ApiOkResponse({ type: InfinityPaginationResponse(GiftCardTemplate) })
  @HttpCode(HttpStatus.OK)
  async findAll(
    @Query() query: QueryGiftCardTemplateDto,
    @Req() req,
  ): Promise<InfinityPaginationResponseDto<GiftCardTemplate>> {
    const page = query?.page ?? 1;
    const limit = Math.min(query?.limit ?? 10, 50);
    return infinityPagination(
      await this.service.findManyWithPagination({
        tenantId: req.tenantId,
        sortOptions: query?.sort,
        paginationOptions: { page, limit },
      }),
      { page, limit },
    );
  }

  @Get('active')
  @HttpCode(HttpStatus.OK)
  findActive(
    @Query('tenantId') queryTenantId: string,
    @Req() req,
  ): Promise<GiftCardTemplate[]> {
    const tenantId = queryTenantId || req.tenantId;
    return this.service.findActive(tenantId);
  }

  @Get('public/:id')
  @HttpCode(HttpStatus.OK)
  findOnePublic(@Param('id') id: string): Promise<GiftCardTemplate | null> {
    return this.service.findById(id);
  }

  @Get(':id')
  @ApiBearerAuth()
  @Roles(RoleEnum.admin)
  @UseGuards(AuthGuard('jwt'), TenantGuard, RolesGuard)
  @HttpCode(HttpStatus.OK)
  findOne(@Param('id') id: string): Promise<GiftCardTemplate | null> {
    return this.service.findById(id);
  }

  @Patch(':id')
  @ApiBearerAuth()
  @Roles(RoleEnum.admin)
  @UseGuards(AuthGuard('jwt'), TenantGuard, RolesGuard)
  @HttpCode(HttpStatus.OK)
  async update(
    @Param('id') id: string,
    @Body() dto: UpdateGiftCardTemplateDto,
    @Req() req,
  ): Promise<GiftCardTemplate | null> {
    const result = await this.service.update(id, dto);
    this.eventEmitter.emit('audit.template.updated', {
      tenantId: req.tenantId,
      userId: String(req.user?.id),
      action: 'template.updated',
      resourceType: 'template',
      resourceId: id,
    });
    return result;
  }

  @Delete(':id')
  @ApiBearerAuth()
  @Roles(RoleEnum.admin)
  @UseGuards(AuthGuard('jwt'), TenantGuard, RolesGuard)
  @HttpCode(HttpStatus.NO_CONTENT)
  async remove(@Param('id') id: string, @Req() req): Promise<void> {
    await this.service.softDelete(id);
    this.eventEmitter.emit('audit.template.deleted', {
      tenantId: req.tenantId,
      userId: String(req.user?.id),
      action: 'template.deleted',
      resourceType: 'template',
      resourceId: id,
    });
  }
}
