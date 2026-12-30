import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import {
  LeaveRequest,
  LeaveRequestDocument,
  Session,
  SessionDocument,
} from './schemas/session.schema';
import { User, UserDocument } from '../users/schemas/user.schema';
import { ClassRoom, ClassRoomDocument, CurriculumLesson, CurriculumLessonDocument } from '../schools/schemas/classroom.schema';
import { School, SchoolDocument } from '../schools/schemas/school.schema';
import { PayrollRuleConfig, PayrollRuleConfigDocument } from '../payroll/schemas/payroll.schema';
import { AssignmentRole, LeaveStatus, SessionStatus, TeacherStatus, UserRole } from '../../common/enums';
import { buildPaginatedResponse, PaginationQueryDto } from '../../common/pagination.dto';
import { AssignSubstituteDto, CreateSessionDto, RequestLeaveDto } from './dto/sessions.dto';
import { AuditService } from '../audit/audit.service';

function haversineKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function toMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number);
  return (h || 0) * 60 + (m || 0);
}

@Injectable()
export class SessionsService {
  constructor(
    @InjectModel(Session.name) private readonly sessionModel: Model<SessionDocument>,
    @InjectModel(LeaveRequest.name) private readonly leaveModel: Model<LeaveRequestDocument>,
    @InjectModel(User.name) private readonly userModel: Model<UserDocument>,
    @InjectModel(ClassRoom.name) private readonly classModel: Model<ClassRoomDocument>,
    @InjectModel(School.name) private readonly schoolModel: Model<SchoolDocument>,
    @InjectModel(CurriculumLesson.name) private readonly lessonModel: Model<CurriculumLessonDocument>,
    @InjectModel(PayrollRuleConfig.name) private readonly ruleModel: Model<PayrollRuleConfigDocument>,
    private readonly auditService: AuditService,
  ) {}

  private async resolveTeacherRate(
    teacher: UserDocument | (User & { _id: Types.ObjectId }),
    role: AssignmentRole,
    branchId?: Types.ObjectId,
  ): Promise<number> {
    if (teacher.teacherProfile?.customRateVnd) {
      return teacher.teacherProfile.customRateVnd;
    }
    const rule = branchId ? await this.ruleModel.findOne({ branchId }).lean() : null;
    if (role === AssignmentRole.STANDBY) return rule?.standbyAllowanceVnd ?? 40000;
    if (role === AssignmentRole.LEAD) return rule?.leadBaseRateVnd ?? 160000;
    return rule?.taBaseRateVnd ?? 120000;
  }

  async listSessions(
    branchId: string | null,
    query: PaginationQueryDto,
    from?: string,
    to?: string,
    teacherId?: string,
  ) {
    const startDate = from ? new Date(from) : new Date(Date.now() - 3 * 86400000);
    const endDate = to ? new Date(to) : new Date(Date.now() + 14 * 86400000);

    const filter: Record<string, unknown> = {
      startTime: { $gte: startDate, $lte: endDate },
    };
    if (teacherId) {
      filter['assignments.teacherId'] = new Types.ObjectId(teacherId);
    }

    const skip = (query.page - 1) * query.limit;
    const [sessions, total] = await Promise.all([
      this.sessionModel.find(filter).sort({ startTime: 1 }).skip(skip).limit(query.limit).lean(),
      this.sessionModel.countDocuments(filter),
    ]);

    const classIds = [...new Set(sessions.map((s) => s.classRoomId.toString()))];
    const lessonIds = [...new Set(sessions.map((s) => s.lessonId?.toString()).filter(Boolean) as string[])];
    const teacherIds = [
      ...new Set(sessions.flatMap((s) => s.assignments.map((a) => a.teacherId.toString()))),
    ];
    const sessionIds = sessions.map((s) => s._id);

    const [classes, lessons, teachers, leaves] = await Promise.all([
      this.classModel.find({ _id: { $in: classIds } }).lean(),
      this.lessonModel.find({ _id: { $in: lessonIds } }).lean(),
      this.userModel.find({ _id: { $in: teacherIds } }).select('fullName phone role').lean(),
      this.leaveModel.find({ sessionId: { $in: sessionIds }, status: LeaveStatus.PENDING }).lean(),
    ]);

    const schoolIds = [...new Set(classes.map((c) => c.schoolId.toString()))];
    const schools = await this.schoolModel
      .find(
        branchId
          ? { _id: { $in: schoolIds }, branchId: new Types.ObjectId(branchId) }
          : { _id: { $in: schoolIds } },
      )
      .lean();

    const schoolMap = new Map(schools.map((s) => [s._id.toString(), s]));
    const classMap = new Map(classes.map((c) => [c._id.toString(), c]));
    const lessonMap = new Map(lessons.map((l) => [l._id.toString(), l]));
    const teacherMap = new Map(teachers.map((t) => [t._id.toString(), t]));
    const leaveMap = new Map(leaves.map((l) => [l.sessionId.toString(), l]));

    const items = sessions.map((s) => {
      const cls = classMap.get(s.classRoomId.toString());
      const school = cls ? schoolMap.get(cls.schoolId.toString()) : null;
      return {
        ...s,
        classRoom: cls ?? null,
        school: school ?? null,
        lesson: s.lessonId ? lessonMap.get(s.lessonId.toString()) ?? null : null,
        pendingLeave: leaveMap.get(s._id.toString()) ?? null,
        assignments: s.assignments.map((a) => ({
          ...a,
          teacher: teacherMap.get(a.teacherId.toString()) ?? null,
        })),
      };
    });

    return buildPaginatedResponse(items, total, query.page, query.limit);
  }

  async createSession(actorId: string, branchId: string | null, dto: CreateSessionDto) {
    const cls = await this.classModel.findById(dto.classRoomId).lean();
    if (!cls) throw new NotFoundException('Không tìm thấy lớp học');

    const start = new Date(dto.startTime);
    const end = dto.endTime ? new Date(dto.endTime) : new Date(start.getTime() + 90 * 60 * 1000);
    const sessionDate = new Date(start.getFullYear(), start.getMonth(), start.getDate());

    const teacherIds = dto.assignments.map((a) => new Types.ObjectId(a.teacherId));
    const teachers = await this.userModel.find({ _id: { $in: teacherIds } }).lean();
    const teacherMap = new Map(teachers.map((t) => [t._id.toString(), t]));

    const resolvedAssignments = [];
    for (const item of dto.assignments) {
      const t = teacherMap.get(item.teacherId);
      if (!t) throw new BadRequestException('Giáo viên không tồn tại');
      if (t.teacherProfile?.status !== TeacherStatus.ACTIVE) {
        throw new BadRequestException(
          `Giáo viên ${t.fullName} chưa đạt trạng thái Chính thức (Điều 6)`,
        );
      }

      const rate = await this.resolveTeacherRate(
        t,
        item.role,
        branchId ? new Types.ObjectId(branchId) : undefined,
      );
      resolvedAssignments.push({
        teacherId: new Types.ObjectId(item.teacherId),
        role: item.role,
        isSubstitute: false,
        appliedBaseRateVnd: rate,
        isPayrollLocked: false,
      });
    }

    const created = await this.sessionModel.create({
      classRoomId: new Types.ObjectId(dto.classRoomId),
      lessonId: dto.lessonId ? new Types.ObjectId(dto.lessonId) : undefined,
      sessionDate,
      startTime: start,
      endTime: end,
      status: SessionStatus.SCHEDULED,
      assignments: resolvedAssignments,
    });

    await this.auditService.record({
      actorId,
      action: 'CREATE_SESSION',
      entityType: 'Session',
      entityId: created._id.toString(),
      payload: { classRoomId: dto.classRoomId, startTime: start.toISOString() },
    });

    return created.toObject();
  }

  async requestLeave(sessionId: string, teacherId: string, dto: RequestLeaveDto) {
    const session = await this.sessionModel.findById(sessionId).lean();
    if (!session) throw new NotFoundException('Không tìm thấy ca dạy');

    const isAssigned = session.assignments.some((a) => a.teacherId.toString() === teacherId);
    if (!isAssigned) {
      throw new BadRequestException('Bạn không được phân công trong ca dạy này');
    }

    const hoursBefore = Math.max(
      0,
      Number(((session.startTime.getTime() - Date.now()) / 3600000).toFixed(1)),
    );

    const created = await this.leaveModel.create({
      sessionId: new Types.ObjectId(sessionId),
      teacherId: new Types.ObjectId(teacherId),
      reason: dto.reason,
      hoursBeforeSession: hoursBefore,
      status: LeaveStatus.PENDING,
    });

    return created.toObject();
  }

  async suggestSubstitutes(sessionId: string, requiredRole: AssignmentRole, branchId: string | null) {
    const session = await this.sessionModel.findById(sessionId).lean();
    if (!session) throw new NotFoundException('Không tìm thấy ca dạy');

    const cls = await this.classModel.findById(session.classRoomId).lean();
    const school = cls ? await this.schoolModel.findById(cls.schoolId).lean() : null;

    // 1. Tìm các GV đang bận trùng khung giờ
    const overlapping = await this.sessionModel
      .find({
        _id: { $ne: session._id },
        status: { $ne: SessionStatus.CANCELLED },
        startTime: { $lt: session.endTime },
        endTime: { $gt: session.startTime },
      })
      .select('assignments.teacherId')
      .lean();

    const busyIds = new Set<string>([
      ...overlapping.flatMap((s) => s.assignments.map((a) => a.teacherId.toString())),
      ...session.assignments.map((a) => a.teacherId.toString()),
    ]);

    // 2. Lọc cứng: Đúng vai trò (LEAD thay được LEAD/TA, TA chỉ thay TA) + Trạng thái ACTIVE
    const allowedRoles =
      requiredRole === AssignmentRole.LEAD ? [UserRole.LEAD] : [UserRole.LEAD, UserRole.TA];

    const candidates = await this.userModel
      .find({
        role: { $in: allowedRoles },
        isActive: true,
        'teacherProfile.status': TeacherStatus.ACTIVE,
        ...(branchId ? { branchId: new Types.ObjectId(branchId) } : {}),
      })
      .select('-passwordHash')
      .lean();

    // 3. Kiểm tra ai từng dạy lớp này trước đó
    const pastClassSessions = await this.sessionModel
      .find({ classRoomId: session.classRoomId, status: SessionStatus.COMPLETED })
      .select('assignments.teacherId')
      .lean();
    const taughtBeforeSet = new Set(
      pastClassSessions.flatMap((s) => s.assignments.map((a) => a.teacherId.toString())),
    );

    const dayOfWeek = session.startTime.getDay();
    const startMin = session.startTime.getHours() * 60 + session.startTime.getMinutes();
    const endMin = session.endTime.getHours() * 60 + session.endTime.getMinutes();

    const ranked = candidates
      .filter((c) => !busyIds.has(c._id.toString()))
      .map((c) => {
        let score = 10; // Điểm nền: trống lịch & đủ chuẩn Chính thức
        const reasons: string[] = ['Trống lịch'];

        const slots = c.teacherProfile?.availabilities ?? [];
        const matchedSlot = slots.find(
          (slot) =>
            slot.dayOfWeek === dayOfWeek &&
            toMinutes(slot.startTime) <= startMin &&
            toMinutes(slot.endTime) >= endMin,
        );

        if (matchedSlot?.isStandby) {
          score += 50;
          reasons.unshift('Đang trực Standby');
        } else if (matchedSlot) {
          score += 20;
          reasons.push('Đăng ký rảnh khung giờ này');
        }

        if (taughtBeforeSet.has(c._id.toString())) {
          score += 30;
          reasons.push('Đã từng dạy lớp này');
        }

        let distanceKm: number | null = null;
        if (
          school &&
          c.teacherProfile?.homeLat != null &&
          c.teacherProfile?.homeLng != null
        ) {
          distanceKm = Number(
            haversineKm(
              c.teacherProfile.homeLat,
              c.teacherProfile.homeLng,
              school.latitude,
              school.longitude,
            ).toFixed(1),
          );
          if (distanceKm <= 3) {
            score += 20;
            reasons.push(`Gần trường (${distanceKm} km)`);
          } else if (distanceKm <= 7) {
            score += 10;
            reasons.push(`Cách trường ${distanceKm} km`);
          }
        }

        return {
          teacherId: c._id.toString(),
          fullName: c.fullName,
          phone: c.phone,
          role: c.role,
          homeArea: c.teacherProfile?.homeArea ?? null,
          distanceKm,
          score,
          reasons,
        };
      })
      .sort((a, b) => b.score - a.score)
      .slice(0, 5);

    return {
      sessionId,
      requiredRole,
      candidates: ranked,
    };
  }

  async assignSubstitute(actorId: string, sessionId: string, branchId: string | null, dto: AssignSubstituteDto) {
    const [session, leave, subTeacher] = await Promise.all([
      this.sessionModel.findById(sessionId),
      this.leaveModel.findById(dto.leaveRequestId),
      this.userModel.findById(dto.substituteTeacherId).lean(),
    ]);

    if (!session) throw new NotFoundException('Không tìm thấy ca dạy');
    if (!leave) throw new NotFoundException('Không tìm thấy đơn xin nghỉ');
    if (!subTeacher) throw new NotFoundException('Không tìm thấy giáo viên dạy thay');

    const rate = await this.resolveTeacherRate(
      subTeacher,
      dto.role,
      branchId ? new Types.ObjectId(branchId) : undefined,
    );

    // Thay thế GV xin nghỉ bằng GV dạy thay (giữ snapshot lương)
    session.assignments = session.assignments.filter(
      (a) => a.teacherId.toString() !== leave.teacherId.toString(),
    );
    session.assignments.push({
      teacherId: new Types.ObjectId(dto.substituteTeacherId),
      role: dto.role,
      isSubstitute: true,
      appliedBaseRateVnd: rate,
      isPayrollLocked: false,
    });
    await session.save();

    leave.status = LeaveStatus.SUBSTITUTED;
    leave.substituteTeacherId = new Types.ObjectId(dto.substituteTeacherId);
    await leave.save();

    await this.auditService.record({
      actorId,
      action: 'ASSIGN_SUBSTITUTE',
      entityType: 'Session',
      entityId: sessionId,
      payload: {
        leaveRequestId: dto.leaveRequestId,
        substituteTeacherId: dto.substituteTeacherId,
        role: dto.role,
      },
    });

    return { success: true, sessionId, substituteTeacherId: dto.substituteTeacherId };
  }
}
