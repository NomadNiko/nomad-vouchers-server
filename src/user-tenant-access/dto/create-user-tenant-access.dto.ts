import { ApiProperty } from '@nestjs/swagger';
import { IsEnum, IsNotEmpty, IsString } from 'class-validator';

export class CreateUserTenantAccessDto {
  @ApiProperty()
  @IsNotEmpty()
  @IsString()
  userId: string;

  @ApiProperty()
  @IsNotEmpty()
  @IsString()
  tenantId: string;

  @ApiProperty({ enum: ['admin', 'staff', 'user'] })
  @IsNotEmpty()
  @IsEnum(['admin', 'staff', 'user'])
  role: 'admin' | 'staff' | 'user';
}
