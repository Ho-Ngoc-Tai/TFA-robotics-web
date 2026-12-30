import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';
import { TeacherStatus, UserRole } from '../../../common/enums';

export type UserDocument = HydratedDocument<User>;

@Schema({ _id: false })
export class TeacherAvailabilitySlot {
  @Prop({ required: true, min: 0, max: 6 })
  dayOfWeek: number;

  @Prop({ required: true })
  startTime: string; // "08:00"

  @Prop({ required: true })
  endTime: string; // "11:30"

  @Prop({ default: false })
  isStandby: boolean;
}

@Schema({ _id: false })
export class TeacherProfileSubdoc {
  @Prop({ type: String, enum: TeacherStatus, default: TeacherStatus.ONBOARDING })
  status: TeacherStatus;

  @Prop({ default: false })
  shadowingCompleted: boolean;

  @Prop({ default: false })
  mockTeachCompleted: boolean;

  @Prop()
  passedEvaluationAt?: Date;

  @Prop()
  officialStartDate?: Date;

  @Prop()
  resignationNoticeAt?: Date;

  @Prop()
  customRateVnd?: number;

  @Prop({ type: Types.ObjectId, ref: 'User' })
  referredByTeacherId?: Types.ObjectId;

  @Prop({ default: false })
  referralRewardPaid: boolean;

  @Prop()
  homeArea?: string;

  @Prop()
  homeLat?: number;

  @Prop()
  homeLng?: number;

  @Prop()
  telegramUsername?: string;

  @Prop()
  telegramChatId?: string;

  @Prop({ type: [TeacherAvailabilitySlot], default: [] })
  availabilities: TeacherAvailabilitySlot[];
}

@Schema({ collection: 'users', timestamps: true })
export class User {
  @Prop({ required: true, unique: true, trim: true })
  phone: string;

  @Prop({ unique: true, sparse: true, trim: true, lowercase: true })
  email?: string;

  @Prop({ required: true })
  passwordHash: string;

  @Prop({ required: true, trim: true })
  fullName: string;

  @Prop({ type: String, enum: UserRole, required: true, index: true })
  role: UserRole;

  @Prop({ default: true })
  isActive: boolean;

  @Prop({ type: Types.ObjectId, ref: 'Branch', index: true })
  branchId?: Types.ObjectId;

  @Prop({ type: TeacherProfileSubdoc })
  teacherProfile?: TeacherProfileSubdoc;
}

export const UserSchema = SchemaFactory.createForClass(User);
UserSchema.index({ branchId: 1, role: 1 });
