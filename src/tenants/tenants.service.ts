import {
  HttpStatus,
  Injectable,
  UnprocessableEntityException,
} from '@nestjs/common';
import { TenantRepository } from './infrastructure/persistence/tenant.repository';
import { Tenant } from './domain/tenant';
import { CreateTenantDto } from './dto/create-tenant.dto';
import { UpdateTenantDto } from './dto/update-tenant.dto';
import { NullableType } from '../utils/types/nullable.type';

@Injectable()
export class TenantsService {
  constructor(private readonly repository: TenantRepository) {}

  async create(dto: CreateTenantDto): Promise<Tenant> {
    const existing = await this.repository.findBySlug(dto.slug);
    if (existing) {
      throw new UnprocessableEntityException({
        status: HttpStatus.UNPROCESSABLE_ENTITY,
        errors: { slug: 'slugAlreadyExists' },
      });
    }
    return this.repository.create(dto);
  }

  findAll(): Promise<Tenant[]> {
    return this.repository.findAll();
  }

  findById(id: string): Promise<NullableType<Tenant>> {
    return this.repository.findById(id);
  }

  findBySlug(slug: string): Promise<NullableType<Tenant>> {
    return this.repository.findBySlug(slug);
  }

  update(id: string, dto: UpdateTenantDto): Promise<NullableType<Tenant>> {
    return this.repository.update(id, dto);
  }

  remove(id: string): Promise<void> {
    return this.repository.remove(id);
  }
}
