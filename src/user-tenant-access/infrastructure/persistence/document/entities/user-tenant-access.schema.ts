import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { now, HydratedDocument } from 'mongoose';
import { EntityDocumentHelper } from '../../../../../utils/document-entity-helper';

export type UserTenantAccessSchemaDocument =
  HydratedDocument<UserTenantAccessSchemaClass>;

@Schema({
  timestamps: false,
  toJSON: { virtuals: true, getters: true },
})
export class UserTenantAccessSchemaClass extends EntityDocumentHelper {
  @Prop({ required: true, index: true })
  userId: string;

  @Prop({ required: true, index: true })
  tenantId: string;

  @Prop({ required: true, enum: ['admin', 'staff', 'user'], default: 'user' })
  role: string;

  @Prop({ default: now })
  createdAt: Date;
}

export const UserTenantAccessSchema = SchemaFactory.createForClass(
  UserTenantAccessSchemaClass,
);

UserTenantAccessSchema.index({ userId: 1, tenantId: 1 }, { unique: true });
