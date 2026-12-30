import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';
import { AssignmentRole, LeaveStatus, SessionStatus } from '../../../common/enums';

@Schema({ _id: false })
export class SessionAssignmentSubdoc {
  @Prop({ type: Types.ObjectId, ref: 'User', required: true })
  teacherId: Types.ObjectId;

  @Prop({ type: String, enum: AssignmentRole, required: true })
  role: AssignmentRole;

  @Prop({ default: false })
  isSubstitute: boolean;

  @Prop({ required: true })
  appliedBaseRateVnd: number; // Snapshot lương tại thời điểm phân công/chốt

  @Prop({ default: false })
  isPayrollLocked: boolean;
}

export type SessionDocument = HydratedDocument<Session>;

@Schema({ collection: 'sessions', timestamps: true })
export class Session {
  @Prop({ type: Types.ObjectId, ref: 'ClassRoom', required: true, index: true })
  classRoomId: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'CurriculumLesson' })
  lessonId?: Types.ObjectId;

  @Prop({ required: true, index: true })
  sessionDate: Date;

  @Prop({ required: true })
  startTime: Date;

  @Prop({ required: true })
  endTime: Date;

  @Prop({ type: String, enum: SessionStatus, default: SessionStatus.SCHEDULED, index: true })
  status: SessionStatus;

  @Prop({ type: [SessionAssignmentSubdoc], default: [] })
  assignments: SessionAssignmentSubdoc[];
}

export const SessionSchema = SchemaFactory.createForClass(Session);
SessionSchema.index({ classRoomId: 1, sessionDate: 1 });
SessionSchema.index({ 'assignments.teacherId': 1, sessionDate: 1 });

export type LeaveRequestDocument = HydratedDocument<LeaveRequest>;

@Schema({ collection: 'leave_requests', timestamps: true })
export class LeaveRequest {
  @Prop({ type: Types.ObjectId, ref: 'Session', required: true, index: true })
  sessionId: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'User', required: true, index: true })
  teacherId: Types.ObjectId;

  @Prop({ required: true })
  reason: string;

  @Prop()
  evidenceKey?: string;

  @Prop({ required: true })
  hoursBeforeSession: number;

  @Prop({ type: String, enum: LeaveStatus, default: LeaveStatus.PENDING, index: true })
  status: LeaveStatus;

  @Prop({ type: Types.ObjectId, ref: 'User' })
  substituteTeacherId?: Types.ObjectId;
}

export const LeaveRequestSchema = SchemaFactory.createForClass(LeaveRequest);
