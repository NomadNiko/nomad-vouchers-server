import { Module } from '@nestjs/common';
import { SquarespaceService } from './squarespace.service';
import { SettingsModule } from '../settings/settings.module';
import { GiftCardsModule } from '../gift-cards/gift-cards.module';
import { TenantsModule } from '../tenants/tenants.module';

@Module({
  imports: [SettingsModule, GiftCardsModule, TenantsModule],
  providers: [SquarespaceService],
})
export class SquarespaceModule {}
