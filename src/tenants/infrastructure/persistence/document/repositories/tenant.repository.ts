import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { TenantSchemaClass } from '../entities/tenant.schema';
import { TenantRepository } from '../../tenant.repository';
import { TenantMapper } from '../mappers/tenant.mapper';
import { Tenant } from '../../../../domain/tenant';
import { NullableType } from '../../../../../utils/types/nullable.type';

@Injectable()
export class TenantsDocumentRepository implements TenantRepository {
  constructor(
    @InjectModel(TenantSchemaClass.name)
    private readonly model: Model<TenantSchemaClass>,
  ) {}

  async create(data: Pick<Tenant, 'name' | 'slug'>): Promise<Tenant> {
    const doc = await this.model.create(data);
    return TenantMapper.toDomain(doc);
  }

  async findById(id: string): Promise<NullableType<Tenant>> {
    const doc = await this.model.findById(id).exec();
    return doc ? TenantMapper.toDomain(doc) : null;
  }

  async findBySlug(slug: string): Promise<NullableType<Tenant>> {
    const doc = await this.model.findOne({ slug }).exec();
    return doc ? TenantMapper.toDomain(doc) : null;
  }

  async findAll(): Promise<Tenant[]> {
    const docs = await this.model.find().sort({ createdAt: -1 }).exec();
    return docs.map(TenantMapper.toDomain);
  }

  async update(
    id: string,
    data: Partial<Tenant>,
  ): Promise<NullableType<Tenant>> {
    const doc = await this.model
      .findByIdAndUpdate(id, TenantMapper.toPersistence(data), { new: true })
      .exec();
    return doc ? TenantMapper.toDomain(doc) : null;
  }

  async remove(id: string): Promise<void> {
    await this.model.findByIdAndDelete(id).exec();
  }
}
