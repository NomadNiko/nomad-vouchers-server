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
  Res,
  Req,
} from '@nestjs/common';
import { Response } from 'express';
import { ApiBearerAuth, ApiOkResponse, ApiTags } from '@nestjs/swagger';
import { AuthGuard } from '@nestjs/passport';
import { RolesGuard } from '../roles/roles.guard';
import { Roles } from '../roles/roles.decorator';
import { RoleEnum } from '../roles/roles.enum';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { TenantGuard } from '../tenants/tenant.guard';
import { WidgetsService } from './widgets.service';
import { CreateWidgetDto } from './dto/create-widget.dto';
import { UpdateWidgetDto } from './dto/update-widget.dto';
import { Widget } from './domain/widget';
import {
  InfinityPaginationResponse,
  InfinityPaginationResponseDto,
} from '../utils/dto/infinity-pagination-response.dto';
import { infinityPagination } from '../utils/infinity-pagination';

@ApiTags('Widgets')
@Controller({
  path: 'widgets',
  version: '1',
})
export class WidgetsController {
  constructor(
    private readonly service: WidgetsService,
    private readonly eventEmitter: EventEmitter2,
  ) {}

  @Post()
  @ApiBearerAuth()
  @Roles(RoleEnum.admin)
  @UseGuards(AuthGuard('jwt'), TenantGuard, RolesGuard)
  @HttpCode(HttpStatus.CREATED)
  async create(@Body() dto: CreateWidgetDto, @Request() req): Promise<Widget> {
    const result = await this.service.create(dto, req.user.id, req.tenantId);
    this.eventEmitter.emit('audit.widget.created', {
      tenantId: req.tenantId,
      userId: String(req.user?.id),
      action: 'widget.created',
      resourceType: 'widget',
      resourceId: result.id,
      details: { name: dto.name },
    });
    return result;
  }

  @Get()
  @ApiBearerAuth()
  @Roles(RoleEnum.admin)
  @UseGuards(AuthGuard('jwt'), TenantGuard, RolesGuard)
  @ApiOkResponse({ type: InfinityPaginationResponse(Widget) })
  @HttpCode(HttpStatus.OK)
  async findAll(
    @Query('page') page?: number,
    @Query('limit') limit?: number,
    @Req() req?: any,
  ): Promise<InfinityPaginationResponseDto<Widget>> {
    const p = page ?? 1;
    const l = Math.min(limit ?? 10, 50);
    return infinityPagination(
      await this.service.findManyWithPagination({
        tenantId: req.tenantId,
        paginationOptions: { page: p, limit: l },
      }),
      { page: p, limit: l },
    );
  }

  @Get('public/id/:id')
  @HttpCode(HttpStatus.OK)
  findByIdPublic(@Param('id') id: string): Promise<Widget | null> {
    return this.service.findById(id);
  }

  @Get('public/:apiKey')
  @HttpCode(HttpStatus.OK)
  findByApiKey(@Param('apiKey') apiKey: string): Promise<Widget | null> {
    return this.service.findByApiKey(apiKey);
  }

  @Get('loader/:apiKey/widget.js')
  @HttpCode(HttpStatus.OK)
  async getWidgetLoader(@Param('apiKey') apiKey: string, @Res() res: Response) {
    const { script, headers } = await this.service.generateWidgetLoader(apiKey);
    res.set(headers);
    res.send(script);
  }

  @Get(':id')
  @ApiBearerAuth()
  @Roles(RoleEnum.admin)
  @UseGuards(AuthGuard('jwt'), TenantGuard, RolesGuard)
  @HttpCode(HttpStatus.OK)
  findOne(@Param('id') id: string): Promise<Widget | null> {
    return this.service.findById(id);
  }

  @Patch(':id')
  @ApiBearerAuth()
  @Roles(RoleEnum.admin)
  @UseGuards(AuthGuard('jwt'), TenantGuard, RolesGuard)
  @HttpCode(HttpStatus.OK)
  async update(
    @Param('id') id: string,
    @Body() dto: UpdateWidgetDto,
    @Req() req,
  ): Promise<Widget | null> {
    const result = await this.service.update(id, dto);
    this.eventEmitter.emit('audit.widget.updated', {
      tenantId: req.tenantId,
      userId: String(req.user?.id),
      action: 'widget.updated',
      resourceType: 'widget',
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
    await this.service.remove(id);
    this.eventEmitter.emit('audit.widget.deleted', {
      tenantId: req.tenantId,
      userId: String(req.user?.id),
      action: 'widget.deleted',
      resourceType: 'widget',
      resourceId: id,
    });
  }
}
