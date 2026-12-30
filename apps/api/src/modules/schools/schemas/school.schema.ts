import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';

export type SchoolDocument = HydratedDocument<School>;

@Schema({ collection: 'schools', timestamps: true })
export class School {
  @Prop({ type: Types.ObjectId, ref: 'Branch', required: true, index: true })
  branchId: Types.ObjectId;

  @Prop({ required: true, trim: true })
  name: string;

  @Prop({ required: true, trim: true })
  address: string;

  @Prop({ required: true })
  latitude: number;

  @Prop({ required: true })
  longitude: number;

  @Prop({ default: 200 })
  gpsRadiusMeters: number;

  @Prop()
  contactName?: string;

  @Prop()
  contactPhone?: string;

  @Prop({ default: false })
  parentPortalEnabled: boolean; // Feature flag cuốn chiếu từng trường

  @Prop({ default: true })
  isActive: boolean;
}

export const SchoolSchema = SchemaFactory.createForClass(School);
SchoolSchema.index({ branchId: 1, isActive: 1 });
