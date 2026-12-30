import { Body, Controller, Get, Post, Query, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { CurrentUser, RequestUser } from '../../common/decorators/current-user.decorator';
import { UserRole } from '../../common/enums';
import { PaginationQueryDto } from '../../common/pagination.dto';
import { SchoolsService } from './schools.service';
import { CreateClassRoomDto, CreateSchoolDto } from './dto/schools.dto';

@Controller('schools')
@UseGuards(JwtAuthGuard, RolesGuard)
export class SchoolsController {
  constructor(private readonly schoolsService: SchoolsService) {}

  @Get()
  listSchools(@CurrentUser() user: RequestUser, @Query() query: PaginationQueryDto) {
    return this.schoolsService.listSchools(user.branchId, query);
  }

  @Post()
  @Roles(UserRole.ADMIN)
  createSchool(@CurrentUser() user: RequestUser, @Body() dto: CreateSchoolDto) {
    return this.schoolsService.createSchool(user.id, user.branchId, dto);
  }

  @Get('classes')
  listClasses(
    @CurrentUser() user: RequestUser,
    @Query() query: PaginationQueryDto,
    @Query('schoolId') schoolId?: string,
  ) {
    return this.schoolsService.listClasses(user.branchId, query, schoolId);
  }

  @Post('classes')
  @Roles(UserRole.ADMIN)
  createClass(@CurrentUser() user: RequestUser, @Body() dto: CreateClassRoomDto) {
    return this.schoolsService.createClass(user.id, dto);
  }

  @Get('lessons')
  listLessons(@Query() query: PaginationQueryDto) {
    return this.schoolsService.listLessons(query);
  }
}
