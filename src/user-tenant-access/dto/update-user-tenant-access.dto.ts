import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsOptional } from 'class-validator';

export class UpdateUserTenantAccessDto {
  @ApiPropertyOptional({ enum: ['admin', 'staff', 'user'] })
  @IsOptional()
  @IsEnum(['admin', 'staff', 'user'])
  role?: 'admin' | 'staff' | 'user';
}
