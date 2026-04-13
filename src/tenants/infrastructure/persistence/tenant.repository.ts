import { Tenant } from '../../domain/tenant';
import { NullableType } from '../../../utils/types/nullable.type';

export abstract class TenantRepository {
  abstract create(data: Pick<Tenant, 'name' | 'slug'>): Promise<Tenant>;
  abstract findById(id: string): Promise<NullableType<Tenant>>;
  abstract findBySlug(slug: string): Promise<NullableType<Tenant>>;
  abstract findAll(): Promise<Tenant[]>;
  abstract update(
    id: string,
    data: Partial<Tenant>,
  ): Promise<NullableType<Tenant>>;
  abstract remove(id: string): Promise<void>;
}
