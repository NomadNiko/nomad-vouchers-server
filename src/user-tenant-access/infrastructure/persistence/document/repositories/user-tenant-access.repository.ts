import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { UserTenantAccessSchemaClass } from '../entities/user-tenant-access.schema';
import { UserTenantAccessRepository } from '../../user-tenant-access.repository';
import { UserTenantAccessMapper } from '../mappers/user-tenant-access.mapper';
import { UserTenantAccess } from '../../../../domain/user-tenant-access';
import { NullableType } from '../../../../../utils/types/nullable.type';

@Injectable()
export class UserTenantAccessDocumentRepository
  implements UserTenantAccessRepository
{
  constructor(
    @InjectModel(UserTenantAccessSchemaClass.name)
    private readonly model: Model<UserTenantAccessSchemaClass>,
  ) {}

  async create(
    data: Pick<UserTenantAccess, 'userId' | 'tenantId' | 'role'>,
  ): Promise<UserTenantAccess> {
    const doc = await this.model.create(data);
    return UserTenantAccessMapper.toDomain(doc);
  }

  async findById(id: string): Promise<NullableType<UserTenantAccess>> {
    const doc = await this.model.findById(id).exec();
    return doc ? UserTenantAccessMapper.toDomain(doc) : null;
  }

  async findByUserId(userId: string): Promise<UserTenantAccess[]> {
    const docs = await this.model.find({ userId }).exec();
    return docs.map(UserTenantAccessMapper.toDomain);
  }

  async findByTenantId(tenantId: string): Promise<UserTenantAccess[]> {
    const docs = await this.model.find({ tenantId }).exec();
    return docs.map(UserTenantAccessMapper.toDomain);
  }

  async findByUserAndTenant(
    userId: string,
    tenantId: string,
  ): Promise<NullableType<UserTenantAccess>> {
    const doc = await this.model.findOne({ userId, tenantId }).exec();
    return doc ? UserTenantAccessMapper.toDomain(doc) : null;
  }

  async update(
    id: string,
    data: Partial<UserTenantAccess>,
  ): Promise<NullableType<UserTenantAccess>> {
    const update: any = {};
    if (data.role) update.role = data.role;
    const doc = await this.model
      .findByIdAndUpdate(id, update, { new: true })
      .exec();
    return doc ? UserTenantAccessMapper.toDomain(doc) : null;
  }

  async remove(id: string): Promise<void> {
    await this.model.findByIdAndDelete(id).exec();
  }

  async removeByUserAndTenant(userId: string, tenantId: string): Promise<void> {
    await this.model.deleteOne({ userId, tenantId }).exec();
  }
}
