import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString, Matches } from 'class-validator';

export class CreateTenantDto {
  @ApiProperty({ example: 'The Hurstwood' })
  @IsNotEmpty()
  @IsString()
  name: string;

  @ApiProperty({ example: 'the-hurstwood' })
  @IsNotEmpty()
  @IsString()
  @Matches(/^[a-z0-9-]+$/, {
    message: 'slug must contain only lowercase letters, numbers, and hyphens',
  })
  slug: string;
}
