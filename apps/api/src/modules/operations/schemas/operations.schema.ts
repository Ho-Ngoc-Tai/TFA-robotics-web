import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';
import { AttendanceType, ChecklistPhase, MediaType, MediaVisibility } from '../../../common/enums';

export type AttendanceLogDocument = HydratedDocument<AttendanceLog>;

@Schema({ collection: 'attendance_logs', timestamps: true })
export class AttendanceLog {
  @Prop({ type: Types.ObjectId, ref: 'Session', required: true })
  sessionId: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'User', required: true })
  teacherId: Types.ObjectId;

  @Prop({ type: String, enum: AttendanceType, required: true })
  type: AttendanceType;

  @Prop({ default: () => new Date() })
  serverTimestamp: Date;

  @Prop()
  gpsLat?: number;

  @Prop()
  gpsLng?: number;

  @Prop()
  distanceMeters?: number;

  @Prop({ default: false })
  isWithinRadius: boolean;

  @Prop({ default: 0 })
  lateMinutes: number;

  @Prop({ required: true })
  photoKey: string;
}

export const AttendanceLogSchema = SchemaFactory.createForClass(AttendanceLog);
AttendanceLogSchema.index({ sessionId: 1, teacherId: 1, type: 1 }, { unique: true });

export type EquipmentChecklistDocument = HydratedDocument<EquipmentChecklist>;

@Schema({ collection: 'equipment_checklists', timestamps: true })
export class EquipmentChecklist {
  @Prop({ type: Types.ObjectId, ref: 'Session', required: true })
  sessionId: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'User', required: true })
  teacherId: Types.ObjectId;

  @Prop({ type: String, enum: ChecklistPhase, required: true })
  phase: ChecklistPhase;

  @Prop({ required: true })
  robotKitCount: number;

  @Prop({ required: true })
  ipadCount: number;

  @Prop({ default: true })
  ipadsCharged: boolean;

  @Prop({ default: true })
  networkReady: boolean;

  @Prop({ default: true })
  suppliesReady: boolean;

  @Prop({ default: false })
  hasIssue: boolean;

  @Prop()
  issueNote?: string;

  @Prop()
  proofPhotoKey?: string;
}

export const EquipmentChecklistSchema = SchemaFactory.createForClass(EquipmentChecklist);
EquipmentChecklistSchema.index({ sessionId: 1, phase: 1 }, { unique: true });

export type SessionReportDocument = HydratedDocument<SessionReport>;

@Schema({ collection: 'session_reports', timestamps: true })
export class SessionReport {
  @Prop({ type: Types.ObjectId, ref: 'Session', required: true, unique: true })
  sessionId: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'User', required: true })
  submittedById: Types.ObjectId;

  @Prop({ required: true })
  presentCount: number;

  @Prop()
  absentStudents?: string;

  @Prop()
  incidentNote?: string;

  @Prop({ required: true })
  teacherRemark: string;

  @Prop({ default: () => new Date() })
  submittedAt: Date;

  @Prop({ default: false })
  isLateSubmit: boolean;
}

export const SessionReportSchema = SchemaFactory.createForClass(SessionReport);

export type MediaAssetDocument = HydratedDocument<MediaAsset>;

@Schema({ collection: 'media_assets', timestamps: true })
export class MediaAsset {
  @Prop({ type: Types.ObjectId, ref: 'Session', required: true, index: true })
  sessionId: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'User', required: true })
  uploaderId: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'User' })
  approvedById?: Types.ObjectId;

  @Prop({ type: String, enum: MediaType, required: true })
  mediaType: MediaType;

  @Prop({ required: true, unique: true })
  objectKey: string;

  @Prop({ required: true })
  sizeBytes: number;

  @Prop()
  durationSec?: number;

  @Prop({ type: String, enum: MediaVisibility, default: MediaVisibility.INTERNAL })
  visibility: MediaVisibility;

  @Prop({ index: true })
  expiresAt?: Date;
}

export const MediaAssetSchema = SchemaFactory.createForClass(MediaAsset);
MediaAssetSchema.index({ sessionId: 1, visibility: 1 });
