import { IsEnum, IsInt, IsOptional, Min } from 'class-validator';
import { PenaltyCalcMode } from '../../../common/enums';

export class UpdatePayrollRuleDto {
  @IsOptional() @IsInt() @Min(0) leadBaseRateVnd?: number;
  @IsOptional() @IsInt() @Min(0) taBaseRateVnd?: number;
  @IsOptional() @IsInt() @Min(0) standbyAllowanceVnd?: number;
  @IsOptional() @IsInt() @Min(0) referralBonusVnd?: number;
  @IsOptional() @IsInt() @Min(1) lateThresholdMinutes?: number;
  @IsOptional() @IsEnum(PenaltyCalcMode) latePenaltyMode?: PenaltyCalcMode;
  @IsOptional() @IsInt() @Min(0) latePenaltyValue?: number;
  @IsOptional() @IsEnum(PenaltyCalcMode) absentPenaltyMode?: PenaltyCalcMode;
  @IsOptional() @IsInt() @Min(0) absentPenaltyValue?: number;
  @IsOptional() @IsInt() @Min(0) safetyViolationVnd?: number;
}
