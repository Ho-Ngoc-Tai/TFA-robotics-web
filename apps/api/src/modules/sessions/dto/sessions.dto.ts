import {
  IsArray,
  IsDateString,
  IsEnum,
  IsOptional,
  IsString,
  MinLength,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';
import { AssignmentRole } from '../../../common/enums';

export class AssignTeacherItemDto {
  @IsString()
  teacherId: string;

  @IsEnum(AssignmentRole)
  role: AssignmentRole;
}

export class CreateSessionDto {
  @IsString()
  classRoomId: string;

  @IsOptional()
  @IsString()
  lessonId?: string;

  @IsDateString()
  startTime: string; // ISO string, endTime tự tính +90 phút nếu không truyền

  @IsOptional()
  @IsDateString()
  endTime?: string;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => AssignTeacherItemDto)
  assignments: AssignTeacherItemDto[];
}

export class RequestLeaveDto {
  @IsString()
  @MinLength(3)
  reason: string;
}

export class AssignSubstituteDto {
  @IsString()
  leaveRequestId: string;

  @IsString()
  substituteTeacherId: string;

  @IsEnum([AssignmentRole.LEAD, AssignmentRole.TA])
  role: AssignmentRole.LEAD | AssignmentRole.TA;
}
