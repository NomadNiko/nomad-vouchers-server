import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { now, HydratedDocument } from 'mongoose';
import { EntityDocumentHelper } from '../../../../../utils/document-entity-helper';

export type AuditLogSchemaDocument = HydratedDocument<AuditLogSchemaClass>;

@Schema({
  timestamps: false,
  toJSON: { virtuals: true, getters: true },
})
export class AuditLogSchemaClass extends EntityDocumentHelper {
  @Prop({ default: now, index: true })
  timestamp: Date;

  @Prop({ index: true })
  tenantId?: string;

  @Prop()
  tenantName?: string;

  @Prop({ index: true })
  userId?: string;

  @Prop()
  userEmail?: string;

  @Prop({ required: true, index: true })
  action: string;

  @Prop()
  resourceType?: string;

  @Prop()
  resourceId?: string;

  @Prop({ type: Object })
  details?: Record<string, any>;
}

export const AuditLogSchema = SchemaFactory.createForClass(AuditLogSchemaClass);

AuditLogSchema.index({ timestamp: -1 });
AuditLogSchema.index({ tenantId: 1, timestamp: -1 });
