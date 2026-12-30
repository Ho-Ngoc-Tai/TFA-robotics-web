import { Body, Controller, Get, Param, Patch, Post, Put, Query, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { CurrentUser, RequestUser } from '../../common/decorators/current-user.decorator';
import { TeacherStatus, UserRole } from '../../common/enums';
import { PaginationQueryDto } from '../../common/pagination.dto';
import { TeachersService } from './teachers.service';
import {
  CreateTeacherDto,
  UpdateAvailabilityDto,
  UpdateTeacherLifecycleDto,
} from './dto/teachers.dto';

@Controller('teachers')
@UseGuards(JwtAuthGuard, RolesGuard)
export class TeachersController {
  constructor(private readonly teachersService: TeachersService) {}

  @Get()
  @Roles(UserRole.ADMIN)
  list(
    @CurrentUser() user: RequestUser,
    @Query() query: PaginationQueryDto,
    @Query('status') status?: TeacherStatus,
  ) {
    return this.teachersService.listTeachers(user.branchId, query, status);
  }

  @Post()
  @Roles(UserRole.ADMIN)
  create(@CurrentUser() user: RequestUser, @Body() dto: CreateTeacherDto) {
    return this.teachersService.createTeacher(user.id, user.branchId, dto);
  }

  @Patch(':id/lifecycle')
  @Roles(UserRole.ADMIN)
  updateLifecycle(
    @CurrentUser() user: RequestUser,
    @Param('id') id: string,
    @Body() dto: UpdateTeacherLifecycleDto,
  ) {
    return this.teachersService.updateLifecycle(user.id, id, dto);
  }

  @Get('me')
  @Roles(UserRole.LEAD, UserRole.TA)
  getMe(@CurrentUser() user: RequestUser) {
    return this.teachersService.getMyProfile(user.id);
  }

  @Put('me/availability')
  @Roles(UserRole.LEAD, UserRole.TA)
  updateMyAvailability(@CurrentUser() user: RequestUser, @Body() dto: UpdateAvailabilityDto) {
    return this.teachersService.updateMyAvailability(user.id, dto);
  }
}
