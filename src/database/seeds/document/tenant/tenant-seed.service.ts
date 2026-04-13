import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { TenantSchemaClass } from '../../../../tenants/infrastructure/persistence/document/entities/tenant.schema';
import { UserTenantAccessSchemaClass } from '../../../../user-tenant-access/infrastructure/persistence/document/entities/user-tenant-access.schema';
import { UserSchemaClass } from '../../../../users/infrastructure/persistence/document/entities/user.schema';
import { GiftCardSchemaClass } from '../../../../gift-cards/infrastructure/persistence/document/entities/gift-card.schema';
import { GiftCardTemplateSchemaClass } from '../../../../gift-card-templates/infrastructure/persistence/document/entities/gift-card-template.schema';
import { WidgetSchemaClass } from '../../../../widgets/infrastructure/persistence/document/entities/widget.schema';
import { SettingsSchemaClass } from '../../../../settings/infrastructure/persistence/document/entities/settings.schema';
import { RoleEnum } from '../../../../roles/roles.enum';

@Injectable()
export class TenantSeedService {
  constructor(
    @InjectModel(TenantSchemaClass.name)
    private readonly tenantModel: Model<TenantSchemaClass>,
    @InjectModel(UserTenantAccessSchemaClass.name)
    private readonly accessModel: Model<UserTenantAccessSchemaClass>,
    @InjectModel(UserSchemaClass.name)
    private readonly userModel: Model<UserSchemaClass>,
    @InjectModel(GiftCardSchemaClass.name)
    private readonly giftCardModel: Model<GiftCardSchemaClass>,
    @InjectModel(GiftCardTemplateSchemaClass.name)
    private readonly templateModel: Model<GiftCardTemplateSchemaClass>,
    @InjectModel(WidgetSchemaClass.name)
    private readonly widgetModel: Model<WidgetSchemaClass>,
    @InjectModel(SettingsSchemaClass.name)
    private readonly settingsModel: Model<SettingsSchemaClass>,
  ) {}

  async run() {
    // 1. Create default tenant if none exists
    let defaultTenant = await this.tenantModel.findOne({ slug: 'default' });
    if (!defaultTenant) {
      defaultTenant = await this.tenantModel.create({
        name: 'Default',
        slug: 'default',
        isActive: true,
      });
      console.log(`Created default tenant: ${defaultTenant._id}`);
    }
    const tenantId = defaultTenant._id.toString();

    // 2. Backfill tenantId on all existing documents that lack it
    const gcResult = await this.giftCardModel.updateMany(
      { tenantId: { $exists: false } },
      { $set: { tenantId } },
    );
    if (gcResult.modifiedCount)
      console.log(`Backfilled ${gcResult.modifiedCount} gift cards`);

    const tplResult = await this.templateModel.updateMany(
      { tenantId: { $exists: false } },
      { $set: { tenantId } },
    );
    if (tplResult.modifiedCount)
      console.log(`Backfilled ${tplResult.modifiedCount} templates`);

    const wResult = await this.widgetModel.updateMany(
      { tenantId: { $exists: false } },
      { $set: { tenantId } },
    );
    if (wResult.modifiedCount)
      console.log(`Backfilled ${wResult.modifiedCount} widgets`);

    const sResult = await this.settingsModel.updateMany(
      { tenantId: { $exists: false } },
      { $set: { tenantId } },
    );
    if (sResult.modifiedCount)
      console.log(`Backfilled ${sResult.modifiedCount} settings`);

    // 3. Promote admin@example.com to superAdmin
    await this.userModel.updateMany(
      { email: 'admin@example.com', 'role._id': String(RoleEnum.admin) },
      { $set: { 'role._id': String(RoleEnum.superAdmin) } },
    );

    // 4. Create UserTenantAccess for all users that don't have one yet
    const users = await this.userModel.find().exec();
    for (const user of users) {
      const userId = user._id.toString();
      const existing = await this.accessModel.findOne({
        userId,
        tenantId,
      });
      if (existing) continue;

      // Map global role to tenant role
      const roleId = String(user.role?._id);
      let tenantRole: string;
      if (
        roleId === String(RoleEnum.admin) ||
        roleId === String(RoleEnum.superAdmin)
      ) {
        tenantRole = 'admin';
      } else if (roleId === String(RoleEnum.staff)) {
        tenantRole = 'staff';
      } else {
        tenantRole = 'user';
      }

      await this.accessModel.create({ userId, tenantId, role: tenantRole });
      console.log(
        `Created tenant access for user ${user.email} (${tenantRole})`,
      );
    }

    console.log('Tenant seed complete');
  }
}
