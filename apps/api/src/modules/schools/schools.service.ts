import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { School, SchoolDocument } from './schemas/school.schema';
import {
  ClassRoom,
  ClassRoomDocument,
  CurriculumLesson,
  CurriculumLessonDocument,
} from './schemas/classroom.schema';
import { CreateClassRoomDto, CreateSchoolDto } from './dto/schools.dto';
import { buildPaginatedResponse, PaginationQueryDto } from '../../common/pagination.dto';
import { AuditService } from '../audit/audit.service';

@Injectable()
export class SchoolsService {
  constructor(
    @InjectModel(School.name) private readonly schoolModel: Model<SchoolDocument>,
    @InjectModel(ClassRoom.name) private readonly classModel: Model<ClassRoomDocument>,
    @InjectModel(CurriculumLesson.name) private readonly lessonModel: Model<CurriculumLessonDocument>,
    private readonly auditService: AuditService,
  ) {}

  async listSchools(branchId: string | null, query: PaginationQueryDto) {
    const filter = branchId ? { branchId: new Types.ObjectId(branchId), isActive: true } : { isActive: true };
    const skip = (query.page - 1) * query.limit;
    const [items, total] = await Promise.all([
      this.schoolModel.find(filter).sort({ name: 1 }).skip(skip).limit(query.limit).lean(),
      this.schoolModel.countDocuments(filter),
    ]);
    return buildPaginatedResponse(items, total, query.page, query.limit);
  }

  async createSchool(actorId: string, branchId: string | null, dto: CreateSchoolDto) {
    if (!branchId) throw new NotFoundException('Chưa gán chi nhánh');
    const created = await this.schoolModel.create({
      ...dto,
      branchId: new Types.ObjectId(branchId),
    });
    await this.auditService.record({
      actorId,
      action: 'CREATE_SCHOOL',
      entityType: 'School',
      entityId: created._id.toString(),
      payload: { name: dto.name },
    });
    return created.toObject();
  }

  async listClasses(branchId: string | null, query: PaginationQueryDto, schoolId?: string) {
    const schoolFilter = branchId ? { branchId: new Types.ObjectId(branchId) } : {};
    const schools = await this.schoolModel.find(schoolFilter).select('_id name address').lean();
    const schoolMap = new Map(schools.map((s) => [s._id.toString(), s]));
    const allowedSchoolIds = schoolId
      ? [new Types.ObjectId(schoolId)]
      : schools.map((s) => s._id);

    const filter = { schoolId: { $in: allowedSchoolIds }, isActive: true };
    const skip = (query.page - 1) * query.limit;
    const [rawItems, total] = await Promise.all([
      this.classModel.find(filter).sort({ name: 1 }).skip(skip).limit(query.limit).lean(),
      this.classModel.countDocuments(filter),
    ]);

    const items = rawItems.map((c) => ({
      ...c,
      school: schoolMap.get(c.schoolId.toString()) ?? null,
    }));

    return buildPaginatedResponse(items, total, query.page, query.limit);
  }

  async createClass(actorId: string, dto: CreateClassRoomDto) {
    const school = await this.schoolModel.findById(dto.schoolId).lean();
    if (!school) throw new NotFoundException('Không tìm thấy trường mẫu giáo');

    const created = await this.classModel.create({
      ...dto,
      schoolId: new Types.ObjectId(dto.schoolId),
    });
    await this.auditService.record({
      actorId,
      action: 'CREATE_CLASSROOM',
      entityType: 'ClassRoom',
      entityId: created._id.toString(),
      payload: { name: dto.name, schoolId: dto.schoolId },
    });
    return created.toObject();
  }

  async listLessons(query: PaginationQueryDto) {
    const skip = (query.page - 1) * query.limit;
    const [items, total] = await Promise.all([
      this.lessonModel
        .find({ isActive: true })
        .sort({ subjectCode: 1, levelName: 1, lessonNo: 1 })
        .skip(skip)
        .limit(query.limit)
        .lean(),
      this.lessonModel.countDocuments({ isActive: true }),
    ]);
    return buildPaginatedResponse(items, total, query.page, query.limit);
  }
}
