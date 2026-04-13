import { Tenant } from '../../../../domain/tenant';
import { TenantSchemaClass } from '../entities/tenant.schema';

export class TenantMapper {
  static toDomain(raw: TenantSchemaClass): Tenant {
    const t = new Tenant();
    t.id = raw._id.toString();
    t.name = raw.name;
    t.slug = raw.slug;
    t.isActive = raw.isActive;
    t.createdAt = raw.createdAt;
    t.updatedAt = raw.updatedAt;
    return t;
  }

  static toPersistence(domain: Partial<Tenant>): Partial<TenantSchemaClass> {
    const p: any = {};
    if (domain.name !== undefined) p.name = domain.name;
    if (domain.slug !== undefined) p.slug = domain.slug;
    if (domain.isActive !== undefined) p.isActive = domain.isActive;
    return p;
  }
}
