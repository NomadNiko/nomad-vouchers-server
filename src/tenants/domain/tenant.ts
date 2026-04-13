import { ApiProperty } from '@nestjs/swagger';

export class Tenant {
  @ApiProperty({ type: String })
  id: string;

  @ApiProperty({ example: 'The Hurstwood' })
  name: string;

  @ApiProperty({ example: 'the-hurstwood' })
  slug: string;

  @ApiProperty({ default: true })
  isActive: boolean;

  @ApiProperty()
  createdAt: Date;

  @ApiProperty()
  updatedAt: Date;
}
