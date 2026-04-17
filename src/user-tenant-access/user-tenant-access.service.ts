import { Injectable } from '@nestjs/common';
import { UserTenantAccessRepository } from './infrastructure/persistence/user-tenant-access.repository';
import { UserTenantAccess } from './domain/user-tenant-access';
import { CreateUserTenantAccessDto } from './dto/create-user-tenant-access.dto';
import { NullableType } from '../utils/types/nullable.type';

@Injectable()
export class UserTenantAccessService {
  constructor(private readonly repository: UserTenantAccessRepository) {}

  create(dto: CreateUserTenantAccessDto): Promise<UserTenantAccess> {
    return this.repository.create(dto);
  }

  findById(id: string): Promise<NullableType<UserTenantAccess>> {
    return this.repository.findById(id);
  }

  findByUserId(userId: string): Promise<UserTenantAccess[]> {
    return this.repository.findByUserId(userId);
  }

  findByTenantId(tenantId: string): Promise<UserTenantAccess[]> {
    return this.repository.findByTenantId(tenantId);
  }

  findByUserAndTenant(
    userId: string,
    tenantId: string,
  ): Promise<NullableType<UserTenantAccess>> {
    return this.repository.findByUserAndTenant(userId, tenantId);
  }

  update(
    id: string,
    data: Partial<UserTenantAccess>,
  ): Promise<NullableType<UserTenantAccess>> {
    return this.repository.update(id, data);
  }

  remove(id: string): Promise<void> {
    return this.repository.remove(id);
  }

  removeByUserAndTenant(userId: string, tenantId: string): Promise<void> {
    return this.repository.removeByUserAndTenant(userId, tenantId);
  }
}
