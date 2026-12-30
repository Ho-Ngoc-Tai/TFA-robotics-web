import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import * as bcrypt from 'bcryptjs';
import { User, UserDocument } from './schemas/user.schema';
import { TeacherStatus, UserRole } from '../../common/enums';
import { buildPaginatedResponse, PaginationQueryDto } from '../../common/pagination.dto';
import {
  CreateTeacherDto,
  UpdateAvailabilityDto,
  UpdateTeacherLifecycleDto,
} from './dto/teachers.dto';
import { AuditService } from '../audit/audit.service';

@Injectable()
export class TeachersService {
  constructor(
    @InjectModel(User.name) private readonly userModel: Model<UserDocument>,
    private readonly auditService: AuditService,
  ) {}

  async listTeachers(branchId: string | null, query: PaginationQueryDto, status?: TeacherStatus) {
    const filter: Record<string, unknown> = {
      role: { $in: [UserRole.LEAD, UserRole.TA] },
      isActive: true,
    };
    if (branchId) filter.branchId = new Types.ObjectId(branchId);
    if (status) filter['teacherProfile.status'] = status;

    const skip = (query.page - 1) * query.limit;
    const [items, total] = await Promise.all([
      this.userModel
        .find(filter)
        .select('-passwordHash')
        .sort({ fullName: 1 })
        .skip(skip)
        .limit(query.limit)
        .lean(),
      this.userModel.countDocuments(filter),
    ]);

    return buildPaginatedResponse(items, total, query.page, query.limit);
  }

  async createTeacher(actorId: string, branchId: string | null, dto: CreateTeacherDto) {
    const existing = await this.userModel.findOne({ phone: dto.phone.trim() }).lean();
    if (existing) throw new ConflictException('Số điện thoại đã tồn tại');

    const passwordHash = await bcrypt.hash(dto.password, 10);
    const created = await this.userModel.create({
      phone: dto.phone.trim(),
      fullName: dto.fullName.trim(),
      role: dto.role,
      passwordHash,
      branchId: branchId ? new Types.ObjectId(branchId) : undefined,
      isActive: true,
      teacherProfile: {
        status: TeacherStatus.ONBOARDING,
        shadowingCompleted: false,
        mockTeachCompleted: false,
        homeArea: dto.homeArea,
        homeLat: dto.homeLat,
        homeLng: dto.homeLng,
        availabilities: [],
      },
    });

    await this.auditService.record({
      actorId,
      action: 'CREATE_TEACHER',
      entityType: 'User',
      entityId: created._id.toString(),
      payload: { fullName: dto.fullName, role: dto.role },
    });

    const obj = created.toObject();
    const { passwordHash: _ignored, ...safe } = obj;
    return safe;
  }

  async updateLifecycle(actorId: string, teacherId: string, dto: UpdateTeacherLifecycleDto) {
    const setData: Record<string, unknown> = {};
    if (dto.status !== undefined) {
      setData['teacherProfile.status'] = dto.status;
      if (dto.status === TeacherStatus.ACTIVE) {
        setData['teacherProfile.passedEvaluationAt'] = new Date();
        setData['teacherProfile.officialStartDate'] = new Date();
      }
    }
    if (dto.shadowingCompleted !== undefined) {
      setData['teacherProfile.shadowingCompleted'] = dto.shadowingCompleted;
    }
    if (dto.mockTeachCompleted !== undefined) {
      setData['teacherProfile.mockTeachCompleted'] = dto.mockTeachCompleted;
    }
    if (dto.customRateVnd !== undefined) {
      setData['teacherProfile.customRateVnd'] = dto.customRateVnd;
    }

    const updated = await this.userModel
      .findByIdAndUpdate(teacherId, { $set: setData }, { new: true })
      .select('-passwordHash')
      .lean();
    if (!updated) throw new NotFoundException('Không tìm thấy giáo viên');

    await this.auditService.record({
      actorId,
      action: 'UPDATE_TEACHER_LIFECYCLE',
      entityType: 'User',
      entityId: teacherId,
      payload: dto as Record<string, unknown>,
    });
    return updated;
  }

  async getMyProfile(userId: string) {
    const user = await this.userModel.findById(userId).select('-passwordHash').lean();
    if (!user) throw new NotFoundException('Không tìm thấy tài khoản');
    return user;
  }

  async updateMyAvailability(userId: string, dto: UpdateAvailabilityDto) {
    const updated = await this.userModel
      .findByIdAndUpdate(
        userId,
        { $set: { 'teacherProfile.availabilities': dto.slots } },
        { new: true },
      )
      .select('-passwordHash')
      .lean();
    if (!updated) throw new NotFoundException('Không tìm thấy tài khoản');
    return updated;
  }
}
