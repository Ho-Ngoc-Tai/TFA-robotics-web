import { Body, Controller, Get, Param, Post, Query, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { CurrentUser, RequestUser } from '../../common/decorators/current-user.decorator';
import { AssignmentRole, UserRole } from '../../common/enums';
import { PaginationQueryDto } from '../../common/pagination.dto';
import { SessionsService } from './sessions.service';
import { AssignSubstituteDto, CreateSessionDto, RequestLeaveDto } from './dto/sessions.dto';

@Controller('sessions')
@UseGuards(JwtAuthGuard, RolesGuard)
export class SessionsController {
  constructor(private readonly sessionsService: SessionsService) {}

  @Get()
  @Roles(UserRole.ADMIN)
  listAll(
    @CurrentUser() user: RequestUser,
    @Query() query: PaginationQueryDto,
    @Query('from') from?: string,
    @Query('to') to?: string,
  ) {
    return this.sessionsService.listSessions(user.branchId, query, from, to);
  }

  @Get('my')
  @Roles(UserRole.LEAD, UserRole.TA)
  listMine(
    @CurrentUser() user: RequestUser,
    @Query() query: PaginationQueryDto,
    @Query('from') from?: string,
    @Query('to') to?: string,
  ) {
    return this.sessionsService.listSessions(user.branchId, query, from, to, user.id);
  }

  @Post()
  @Roles(UserRole.ADMIN)
  create(@CurrentUser() user: RequestUser, @Body() dto: CreateSessionDto) {
    return this.sessionsService.createSession(user.id, user.branchId, dto);
  }

  @Post(':id/leave-requests')
  @Roles(UserRole.LEAD, UserRole.TA)
  requestLeave(
    @CurrentUser() user: RequestUser,
    @Param('id') sessionId: string,
    @Body() dto: RequestLeaveDto,
  ) {
    return this.sessionsService.requestLeave(sessionId, user.id, dto);
  }

  @Get(':id/suggest-substitutes')
  @Roles(UserRole.ADMIN)
  suggestSubstitutes(
    @CurrentUser() user: RequestUser,
    @Param('id') sessionId: string,
    @Query('role') role: AssignmentRole = AssignmentRole.LEAD,
  ) {
    return this.sessionsService.suggestSubstitutes(sessionId, role, user.branchId);
  }

  @Post(':id/assign-substitute')
  @Roles(UserRole.ADMIN)
  assignSubstitute(
    @CurrentUser() user: RequestUser,
    @Param('id') sessionId: string,
    @Body() dto: AssignSubstituteDto,
  ) {
    return this.sessionsService.assignSubstitute(user.id, sessionId, user.branchId, dto);
  }
}
