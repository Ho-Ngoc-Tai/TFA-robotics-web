import { IsBoolean, IsInt, IsNumber, IsOptional, IsString, Max, Min, MinLength } from 'class-validator';

export class CreateSchoolDto {
  @IsString()
  @MinLength(2)
  name: string;

  @IsString()
  @MinLength(5)
  address: string;

  @IsNumber()
  @Min(-90)
  @Max(90)
  latitude: number;

  @IsNumber()
  @Min(-180)
  @Max(180)
  longitude: number;

  @IsOptional()
  @IsInt()
  @Min(50)
  @Max(2000)
  gpsRadiusMeters?: number;

  @IsOptional()
  @IsString()
  contactName?: string;

  @IsOptional()
  @IsString()
  contactPhone?: string;

  @IsOptional()
  @IsBoolean()
  parentPortalEnabled?: boolean;
}

export class CreateClassRoomDto {
  @IsString()
  schoolId: string;

  @IsString()
  @MinLength(2)
  name: string;

  @IsOptional()
  @IsInt()
  @Min(1)
  defaultRobotKitCount?: number;

  @IsOptional()
  @IsInt()
  @Min(1)
  defaultIpadCount?: number;

  @IsOptional()
  @IsString()
  telegramGroupId?: string;
}
