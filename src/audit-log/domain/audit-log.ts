import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class AuditLog {
  @ApiProperty({ type: String })
  id: string;

  @ApiProperty()
  timestamp: Date;

  @ApiPropertyOptional()
  tenantId?: string;

  @ApiPropertyOptional()
  tenantName?: string;

  @ApiPropertyOptional()
  userId?: string;

  @ApiPropertyOptional()
  userEmail?: string;

  @ApiProperty({ example: 'gift-card.purchased' })
  action: string;

  @ApiPropertyOptional({ example: 'gift-card' })
  resourceType?: string;

  @ApiPropertyOptional()
  resourceId?: string;

  @ApiPropertyOptional({ type: Object })
  details?: Record<string, any>;
}
