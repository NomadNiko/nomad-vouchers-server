import { ApiProperty } from '@nestjs/swagger';

export class UserTenantAccess {
  @ApiProperty({ type: String })
  id: string;

  @ApiProperty({ type: String })
  userId: string;

  @ApiProperty({ type: String })
  tenantId: string;

  @ApiProperty({ enum: ['admin', 'staff', 'user'], example: 'admin' })
  role: 'admin' | 'staff' | 'user';

  @ApiProperty()
  createdAt: Date;
}
