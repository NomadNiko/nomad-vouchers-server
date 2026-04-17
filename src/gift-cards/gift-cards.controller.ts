import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  UseGuards,
  Query,
  HttpStatus,
  HttpCode,
  Request,
  Headers,
  RawBodyRequest,
  Req,
  BadRequestException,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOkResponse, ApiTags } from '@nestjs/swagger';
import { AuthGuard } from '@nestjs/passport';
import { RolesGuard } from '../roles/roles.guard';
import { Roles } from '../roles/roles.decorator';
import { RoleEnum } from '../roles/roles.enum';
import { TenantGuard } from '../tenants/tenant.guard';
import { GiftCardsService } from './gift-cards.service';
import { CreateGiftCardDto } from './dto/create-gift-card.dto';
import { RedeemGiftCardDto } from './dto/redeem-gift-card.dto';
import { UnredeemGiftCardDto } from './dto/unredeem-gift-card.dto';
import { QueryGiftCardDto } from './dto/query-gift-card.dto';
import { GiftCard } from './domain/gift-card';
import {
  InfinityPaginationResponse,
  InfinityPaginationResponseDto,
} from '../utils/dto/infinity-pagination-response.dto';
import { infinityPagination } from '../utils/infinity-pagination';
import { StripeService } from '../stripe/stripe.service';
import { SettingsService } from '../settings/settings.service';
import { GiftCardTemplatesService } from '../gift-card-templates/gift-card-templates.service';
import { TenantsService } from '../tenants/tenants.service';
import { EventEmitter2 } from '@nestjs/event-emitter';

@ApiTags('Gift Cards')
@Controller({
  path: 'gift-cards',
  version: '1',
})
export class GiftCardsController {
  constructor(
    private readonly service: GiftCardsService,
    private readonly stripeService: StripeService,
    private readonly settingsService: SettingsService,
    private readonly templatesService: GiftCardTemplatesService,
    private readonly tenantsService: TenantsService,
    private readonly eventEmitter: EventEmitter2,
  ) {}

  @Post()
  @UseGuards(AuthGuard(['jwt', 'anonymous']))
  @HttpCode(HttpStatus.CREATED)
  async purchase(@Body() dto: CreateGiftCardDto, @Req() req) {
    // Always resolve tenantId from the template — the template is the source of truth
    const tenantId = await this.resolveTemplateTenant(dto.templateId);
    return this.service.purchase(
      dto,
      tenantId,
      undefined,
      undefined,
      undefined,
      req.user?.id ? String(req.user.id) : undefined,
    );
  }

  @Post('create-checkout-session')
  @HttpCode(HttpStatus.OK)
  async createCheckoutSession(
    @Body() dto: CreateGiftCardDto & { successUrl: string; cancelUrl: string },
  ) {
    const tenantId = await this.resolveTemplateTenant(dto.templateId);
    const settings = await this.settingsService.get(tenantId);
    const template = await this.templatesService.findById(dto.templateId);
    const adminFee =
      template?.adminFeeType === 'fixed'
        ? template.adminFeeValue || 0
        : template?.adminFeeType === 'percentage'
          ? Math.round(dto.originalAmount * (template.adminFeeValue || 0)) / 100
          : 0;
    const session = await this.stripeService.createCheckoutSession(tenantId, {
      amount: dto.originalAmount,
      adminFee,
      currency: settings.currency,
      metadata: {
        tenantId,
        templateId: dto.templateId,
        widgetId: dto.widgetId || '',
        originalAmount: String(dto.originalAmount),
        purchaserEmail: dto.purchaserEmail,
        purchaserName: dto.purchaserName,
        recipientEmail: dto.recipientEmail || '',
        recipientName: dto.recipientName || '',
        notes: dto.notes || '',
      },
      successUrl: dto.successUrl,
      cancelUrl: dto.cancelUrl,
    });

    return session;
  }

  @Post('notify-purchase')
  @HttpCode(HttpStatus.OK)
  async notifyPurchase(
    @Body() dto: { stripeSessionId: string; tenantId: string },
  ) {
    const meta = await this.stripeService.retrieveSessionMetadataForTenant(
      dto.tenantId,
      dto.stripeSessionId,
    );
    const tenantId = meta.tenantId || dto.tenantId;
    await this.service.sendStaffNotification(tenantId, {
      amount: parseFloat(meta.originalAmount),
      purchaserName: meta.purchaserName,
      purchaserEmail: meta.purchaserEmail,
      recipientName: meta.recipientName || undefined,
    });
    return { sent: true };
  }

  @Post('stripe-webhook')
  @HttpCode(HttpStatus.OK)
  async stripeWebhook(
    @Req() req: RawBodyRequest<Request>,
    @Headers('stripe-signature') signature: string,
  ) {
    if (!req.rawBody) {
      throw new BadRequestException('Missing raw body');
    }
    // Parse the raw JSON to get tenantId from metadata before verification
    const rawJson = JSON.parse(req.rawBody.toString());
    const meta = rawJson?.data?.object?.metadata;
    const tenantId = meta?.tenantId;
    if (!tenantId) {
      throw new BadRequestException('Missing tenantId in webhook metadata');
    }

    const event = await this.stripeService.constructWebhookEvent(
      tenantId,
      req.rawBody,
      signature,
    );
    if (event.type === 'checkout.session.completed') {
      const session = event.data.object as any;
      const meta = session.metadata;
      if (meta?.templateId) {
        const adminFee =
          session.amount_total && meta.originalAmount
            ? session.amount_total / 100 - parseFloat(meta.originalAmount)
            : 0;
        await this.service.purchase(
          {
            templateId: meta.templateId,
            widgetId: meta.widgetId || undefined,
            originalAmount: parseFloat(meta.originalAmount),
            purchaserEmail: meta.purchaserEmail,
            purchaserName: meta.purchaserName,
            recipientEmail: meta.recipientEmail || undefined,
            recipientName: meta.recipientName || undefined,
            notes: meta.notes || undefined,
          },
          meta.tenantId,
          session.id,
          undefined,
          {
            paymentIntent: session.payment_intent,
            amountTotal: session.amount_total
              ? session.amount_total / 100
              : undefined,
            adminFeeCharged:
              adminFee > 0 ? Math.round(adminFee * 100) / 100 : undefined,
          },
        );
      }
    }
    this.eventEmitter.emit('audit.stripe.webhook', {
      tenantId,
      action: 'stripe.webhook',
      resourceType: 'stripe',
      details: {
        eventType: event.type,
        sessionId: (event.data.object as any)?.id,
        paymentIntent: (event.data.object as any)?.payment_intent,
      },
    });
    return { received: true };
  }

  @Get('stripe-session/:sessionId')
  @HttpCode(HttpStatus.OK)
  findByStripeSession(
    @Param('sessionId') sessionId: string,
  ): Promise<GiftCard | null> {
    return this.service.findByStripeSessionId(sessionId);
  }

  @Get('transactions')
  @ApiBearerAuth()
  @Roles(RoleEnum.superAdmin)
  @UseGuards(AuthGuard('jwt'), RolesGuard)
  @HttpCode(HttpStatus.OK)
  async findAllTransactions(
    @Query('page') page?: number,
    @Query('limit') limit?: number,
  ) {
    const result = await this.service.findAllGlobal({
      page: page ?? 1,
      limit: Math.min(limit ?? 25, 100),
    });

    // Batch-load tenant names and template fee info
    const tenantIds = [...new Set(result.data.map((g) => g.tenantId))];
    const templateIds = [...new Set(result.data.map((g) => g.templateId))];

    const [tenants, templates] = await Promise.all([
      Promise.all(tenantIds.map((id) => this.tenantsService.findById(id))),
      Promise.all(templateIds.map((id) => this.templatesService.findById(id))),
    ]);

    const tenantMap = new Map(
      tenants.filter(Boolean).map((t) => [t!.id, t!.name]),
    );
    const templateMap = new Map(
      templates.filter(Boolean).map((t) => [t!.id, t!]),
    );

    return {
      ...result,
      data: result.data.map((g) => {
        const tpl = templateMap.get(g.templateId);
        return {
          ...g,
          tenantName: tenantMap.get(g.tenantId) || g.tenantId,
          adminFeeType: tpl?.adminFeeType,
          adminFeeValue: tpl?.adminFeeValue,
        };
      }),
    };
  }

  @Get()
  @ApiBearerAuth()
  @Roles(RoleEnum.admin, RoleEnum.staff)
  @UseGuards(AuthGuard('jwt'), TenantGuard, RolesGuard)
  @ApiOkResponse({ type: InfinityPaginationResponse(GiftCard) })
  @HttpCode(HttpStatus.OK)
  async findAll(
    @Query() query: QueryGiftCardDto,
    @Req() req,
  ): Promise<InfinityPaginationResponseDto<GiftCard>> {
    const page = query?.page ?? 1;
    const limit = Math.min(query?.limit ?? 10, 50);
    return infinityPagination(
      await this.service.findManyWithPagination({
        tenantId: req.tenantId,
        filterOptions: {
          status: query?.status,
          templateId: query?.templateId,
          isArchived: query?.isArchived,
        },
        sortOptions: query?.sort,
        paginationOptions: { page, limit },
      }),
      { page, limit },
    );
  }

  @Get(':id')
  @ApiBearerAuth()
  @Roles(RoleEnum.admin, RoleEnum.staff)
  @UseGuards(AuthGuard('jwt'), TenantGuard, RolesGuard)
  @HttpCode(HttpStatus.OK)
  findOne(@Param('id') id: string): Promise<GiftCard | null> {
    return this.service.findById(id);
  }

  @Get('code/:code')
  @HttpCode(HttpStatus.OK)
  findByCode(@Param('code') code: string): Promise<GiftCard | null> {
    return this.service.findByCode(code);
  }

  @Get('email/:email')
  @HttpCode(HttpStatus.OK)
  findByEmail(
    @Param('email') email: string,
    @Query('tenantId') tenantId?: string,
  ): Promise<GiftCard[]> {
    return this.service.findByEmail(email, tenantId);
  }

  @Post(':id/redeem')
  @ApiBearerAuth()
  @Roles(RoleEnum.admin, RoleEnum.staff)
  @UseGuards(AuthGuard('jwt'), TenantGuard, RolesGuard)
  @HttpCode(HttpStatus.OK)
  redeem(
    @Param('id') id: string,
    @Body() dto: RedeemGiftCardDto,
    @Request() req,
  ): Promise<GiftCard> {
    return this.service.redeem(id, dto, req.user.id);
  }

  @Patch(':id/cancel')
  @ApiBearerAuth()
  @Roles(RoleEnum.admin, RoleEnum.staff)
  @UseGuards(AuthGuard('jwt'), TenantGuard, RolesGuard)
  @HttpCode(HttpStatus.OK)
  cancel(@Param('id') id: string): Promise<GiftCard | null> {
    return this.service.cancel(id);
  }

  @Post(':id/resend-email')
  @ApiBearerAuth()
  @Roles(RoleEnum.admin, RoleEnum.staff)
  @UseGuards(AuthGuard('jwt'), TenantGuard, RolesGuard)
  @HttpCode(HttpStatus.OK)
  async resendEmail(@Param('id') id: string) {
    await this.service.resendEmail(id);
    return { sent: true };
  }

  @Patch(':id/archive')
  @ApiBearerAuth()
  @Roles(RoleEnum.admin)
  @UseGuards(AuthGuard('jwt'), TenantGuard, RolesGuard)
  @HttpCode(HttpStatus.OK)
  archive(@Param('id') id: string): Promise<GiftCard | null> {
    return this.service.archive(id);
  }

  @Patch(':id/unarchive')
  @ApiBearerAuth()
  @Roles(RoleEnum.admin)
  @UseGuards(AuthGuard('jwt'), TenantGuard, RolesGuard)
  @HttpCode(HttpStatus.OK)
  unarchive(@Param('id') id: string): Promise<GiftCard | null> {
    return this.service.unarchive(id);
  }

  @Post(':id/unredeem')
  @ApiBearerAuth()
  @Roles(RoleEnum.admin)
  @UseGuards(AuthGuard('jwt'), TenantGuard, RolesGuard)
  @HttpCode(HttpStatus.OK)
  unredeem(
    @Param('id') id: string,
    @Body() dto: UnredeemGiftCardDto,
    @Request() req,
  ): Promise<GiftCard> {
    return this.service.unredeem(id, dto.redemptionId, req.user.id);
  }

  private async resolveTemplateTenant(templateId: string): Promise<string> {
    const template = await this.templatesService.findById(templateId);
    if (!template?.tenantId) {
      throw new BadRequestException('Cannot resolve tenant from template');
    }
    return template.tenantId;
  }
}
