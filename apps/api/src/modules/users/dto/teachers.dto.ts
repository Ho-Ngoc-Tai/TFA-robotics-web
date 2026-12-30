import {
  IsArray,
  IsBoolean,
  IsEnum,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  Max,
  Min,
  MinLength,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';
import { TeacherStatus, UserRole } from '../../../common/enums';

export class CreateTeacherDto {
  @IsString()
  @MinLength(9)
  phone: string;

  @IsString()
  @MinLength(2)
  fullName: string;

  @IsString()
  @MinLength(6)
  password: string;

  @IsEnum([UserRole.LEAD, UserRole.TA])
  role: UserRole.LEAD | UserRole.TA;

  @IsOptional()
  @IsString()
  homeArea?: string;

  @IsOptional()
  @IsNumber()
  homeLat?: number;

  @IsOptional()
  @IsNumber()
  homeLng?: number;
}

export class UpdateTeacherLifecycleDto {
  @IsOptional()
  @IsEnum(TeacherStatus)
  status?: TeacherStatus;

  @IsOptional()
  @IsBoolean()
  shadowingCompleted?: boolean;

  @IsOptional()
  @IsBoolean()
  mockTeachCompleted?: boolean;

  @IsOptional()
  @IsInt()
  @Min(0)
  customRateVnd?: number;
}

export class AvailabilitySlotDto {
  @IsInt()
  @Min(0)
  @Max(6)
  dayOfWeek: number;

  @IsString()
  startTime: string;

  @IsString()
  endTime: string;

  @IsBoolean()
  isStandby: boolean;
}

export class UpdateAvailabilityDto {
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => AvailabilitySlotDto)
  slots: AvailabilitySlotDto[];
}
