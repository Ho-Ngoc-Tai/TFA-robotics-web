import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';
import { AdjustmentType, PenaltyCalcMode } from '../../../common/enums';

export type PayrollRuleConfigDocument = HydratedDocument<PayrollRuleConfig>;

@Schema({ collection: 'payroll_rule_configs', timestamps: true })
export class PayrollRuleConfig {
  @Prop({ type: Types.ObjectId, ref: 'Branch', required: true, unique: true })
  branchId: Types.ObjectId;

  @Prop({ default: 160000 })
  leadBaseRateVnd: number;

  @Prop({ default: 120000 })
  taBaseRateVnd: number;

  @Prop({ default: 40000 })
  standbyAllowanceVnd: number;

  @Prop({ default: 300000 })
  referralBonusVnd: number;

  @Prop({ default: 90 })
  referralMinDays: number;

  @Prop({ default: 15 })
  earlyCheckInMinutes: number;

  @Prop({ default: 10 })
  lateThresholdMinutes: number;

  @Prop({ type: String, enum: PenaltyCalcMode, default: PenaltyCalcMode.FIXED_AMOUNT })
  latePenaltyMode: PenaltyCalcMode;

  @Prop({ default: 50000 })
  latePenaltyValue: number;

  @Prop({ default: 24 })
  absentNoticeMinHours: number;

  @Prop({ default: 3 })
  urgentNoticeMaxHours: number;

  @Prop({ type: String, enum: PenaltyCalcMode, default: PenaltyCalcMode.FIXED_AMOUNT })
  absentPenaltyMode: PenaltyCalcMode;

  @Prop({ default: 150000 })
  absentPenaltyValue: number;

  @Prop({ default: 50000 })
  safetyViolationVnd: number;
}

export const PayrollRuleConfigSchema = SchemaFactory.createForClass(PayrollRuleConfig);

export type PayrollAdjustmentDocument = HydratedDocument<PayrollAdjustment>;

@Schema({ collection: 'payroll_adjustments', timestamps: { createdAt: true, updatedAt: false } })
export class PayrollAdjustment {
  @Prop({ type: Types.ObjectId, ref: 'User', required: true })
  teacherId: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'Session' })
  sessionId?: Types.ObjectId;

  @Prop({ required: true })
  payrollMonth: string; // "2026-12"

  @Prop({ type: String, enum: AdjustmentType, required: true })
  type: AdjustmentType;

  @Prop({ required: true })
  amountVnd: number;

  @Prop({ required: true })
  reason: string;
}

export const PayrollAdjustmentSchema = SchemaFactory.createForClass(PayrollAdjustment);
PayrollAdjustmentSchema.index({ teacherId: 1, payrollMonth: 1 });

export type ViolationRecordDocument = HydratedDocument<ViolationRecord>;

@Schema({ collection: 'violation_records', timestamps: { createdAt: true, updatedAt: false } })
export class ViolationRecord {
  @Prop({ type: Types.ObjectId, ref: 'User', required: true, index: true })
  teacherId: Types.ObjectId;

  @Prop({ required: true })
  severity: string; // MINOR | MAJOR | TERMINATE

  @Prop({ required: true })
  category: string; // SAFETY | PRIVACY | EQUIPMENT | ATTENDANCE

  @Prop({ required: true })
  description: string;

  @Prop({ required: true })
  actionTaken: string;
}

export const ViolationRecordSchema = SchemaFactory.createForClass(ViolationRecord);

export type MonthlyEvaluationDocument = HydratedDocument<MonthlyEvaluation>;

@Schema({ collection: 'monthly_evaluations', timestamps: true })
export class MonthlyEvaluation {
  @Prop({ type: Types.ObjectId, ref: 'User', required: true })
  teacherId: Types.ObjectId;

  @Prop({ required: true })
  month: string; // "2026-12"

  @Prop({ required: true, min: 1, max: 5 })
  punctualityScore: number;

  @Prop({ required: true, min: 1, max: 5 })
  childInteractionScore: number;

  @Prop({ required: true, min: 1, max: 5 })
  teamworkScore: number;

  @Prop({ required: true, min: 1, max: 5 })
  reportingScore: number;

  @Prop()
  notes?: string;
}

export const MonthlyEvaluationSchema = SchemaFactory.createForClass(MonthlyEvaluation);
MonthlyEvaluationSchema.index({ teacherId: 1, month: 1 }, { unique: true });
