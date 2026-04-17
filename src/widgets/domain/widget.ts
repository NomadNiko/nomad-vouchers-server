import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class WidgetCustomization {
  @ApiProperty({ example: '#ff6b6b' })
  primaryColor: string;

  @ApiPropertyOptional({ example: '#ffffff' })
  secondaryColor?: string;

  @ApiPropertyOptional()
  backgroundColor?: string;

  @ApiPropertyOptional()
  textColor?: string;

  @ApiPropertyOptional()
  fieldLabelColor?: string;

  @ApiPropertyOptional()
  fieldTextColor?: string;

  @ApiProperty({ example: 'Buy Gift Card' })
  buttonText: string;

  @ApiPropertyOptional()
  logoUrl?: string;

  @ApiPropertyOptional()
  headerText?: string;

  @ApiPropertyOptional()
  footerText?: string;

  @ApiPropertyOptional()
  titleDisplay?: string;

  @ApiPropertyOptional()
  disclaimerRedemptionWebsite?: string;

  @ApiPropertyOptional()
  disclaimerRedemptionEmail?: string;

  @ApiPropertyOptional()
  disclaimerRedemptionPhone?: string;

  @ApiPropertyOptional()
  disclaimerNoCashValue?: boolean;

  @ApiPropertyOptional({ type: [Number], example: [25, 50, 75, 100, 150, 200] })
  presetAmounts?: number[];

  @ApiPropertyOptional({ default: true })
  allowCustomAmount?: boolean;

  @ApiPropertyOptional()
  minimumCustomAmount?: number;
}

export class Widget {
  @ApiProperty({ type: String })
  id: string;

  @ApiProperty({ type: String })
  tenantId: string;

  @ApiProperty({ example: 'Main Website Widget' })
  name: string;

  @ApiProperty({ type: String })
  templateId: string;

  @ApiProperty({ example: 'wgt_abc123xyz' })
  apiKey: string;

  @ApiProperty({ type: [String] })
  allowedDomains: string[];

  @ApiProperty({ type: () => WidgetCustomization })
  customization: WidgetCustomization;

  @ApiProperty()
  isActive: boolean;

  @ApiProperty({ type: String })
  createdBy: string;

  @ApiPropertyOptional()
  redirectUrl?: string;

  @ApiProperty()
  createdAt: Date;

  @ApiProperty()
  updatedAt: Date;
}
