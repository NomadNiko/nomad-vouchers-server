import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { OnEvent } from '@nestjs/event-emitter';
import { SettingsService } from '../settings/settings.service';
import { GiftCardsService } from '../gift-cards/gift-cards.service';
import { TenantsService } from '../tenants/tenants.service';
import { SquarespacePayLink } from '../settings/domain/settings';

@Injectable()
export class SquarespaceService implements OnModuleInit {
  private readonly logger = new Logger(SquarespaceService.name);
  private readonly baseUrl = 'https://api.squarespace.com/1.0';
  private interval: ReturnType<typeof setInterval> | null = null;
  private polling = false;

  constructor(
    private readonly settingsService: SettingsService,
    private readonly giftCardsService: GiftCardsService,
    private readonly tenantsService: TenantsService,
  ) {}

  async onModuleInit() {
    await this.startPolling();
  }

  @OnEvent('settings.updated')
  async restartPolling() {
    this.stopPolling();
    await this.startPolling();
  }

  private stopPolling() {
    if (this.interval) {
      clearInterval(this.interval);
      this.interval = null;
    }
  }

  private startPolling() {
    // Poll every 30s, iterate all tenants with squarespace config
    this.interval = setInterval(() => this.pollAllTenants(), 30_000);
  }

  private async pollAllTenants() {
    if (this.polling) return;
    this.polling = true;
    try {
      const tenants = await this.tenantsService.findAll();
      for (const tenant of tenants) {
        if (!tenant.isActive) continue;
        await this.pollTenant(tenant.id).catch((err) =>
          this.logger.error(`Poll failed for tenant ${tenant.slug}: ${err}`),
        );
      }
    } finally {
      this.polling = false;
    }
  }

  private async pollTenant(tenantId: string) {
    const settings = await this.settingsService.get(tenantId);
    if (
      settings.paymentGateway !== 'squarespace' ||
      !settings.squarespaceApiKey ||
      !settings.squarespacePayLinks?.length
    ) {
      return;
    }

    const apiKey = settings.squarespaceApiKey;
    const payLinks = settings.squarespacePayLinks;
    const lastCheck = settings.squarespaceLastPollAt || new Date();
    const now = new Date();

    const orders = await this.fetchOrders(
      apiKey,
      lastCheck.toISOString(),
      now.toISOString(),
    );

    for (const order of orders) {
      await this.processOrder(order, tenantId, payLinks);
    }

    await this.settingsService.updateLastPollAt(tenantId, now).catch(() => {});
  }

  private async processOrder(
    order: any,
    tenantId: string,
    payLinks: SquarespacePayLink[],
  ) {
    for (const lineItem of order.lineItems || []) {
      const payLink = payLinks.find(
        (pl) => pl.productName === lineItem.productName,
      );
      if (!payLink) continue;

      const compositeId = `${order.id}:${lineItem.id}`;
      const existing =
        await this.giftCardsService.findBySquarespaceOrderId(compositeId);
      if (existing) continue;

      const amount =
        parseFloat(lineItem.unitPricePaid?.value || '0') *
        (lineItem.quantity || 1);
      if (amount <= 0) continue;

      const purchaserName = order.billingAddress
        ? `${order.billingAddress.firstName || ''} ${order.billingAddress.lastName || ''}`.trim()
        : '';

      try {
        await this.giftCardsService.purchase(
          {
            templateId: payLink.templateId,
            originalAmount: amount,
            purchaserEmail: order.customerEmail || '',
            purchaserName: purchaserName || 'Squarespace Customer',
            recipientEmail: order.customerEmail || '',
            recipientName: purchaserName || 'Squarespace Customer',
          },
          tenantId,
          undefined,
          compositeId,
        );
      } catch (err) {
        this.logger.error(
          `Failed to create gift card for order #${order.orderNumber}: ${err}`,
        );
      }
    }
  }

  private async fetchOrders(
    apiKey: string,
    after: string,
    before: string,
  ): Promise<any[]> {
    const allOrders: any[] = [];
    let cursor: string | null = null;

    do {
      let url = `${this.baseUrl}/commerce/orders?modifiedAfter=${after}&modifiedBefore=${before}`;
      if (cursor) url += `&cursor=${cursor}`;

      const res = await fetch(url, {
        headers: {
          Authorization: `Bearer ${apiKey}`,
          'User-Agent': 'GiftCardServer',
        },
      });

      if (!res.ok) {
        throw new Error(`Squarespace API ${res.status}: ${await res.text()}`);
      }

      const data = await res.json();
      allOrders.push(...(data.result || []));
      cursor = data.pagination?.nextPageCursor || null;
    } while (cursor);

    return allOrders;
  }
}
