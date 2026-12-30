import 'reflect-metadata';
import 'dotenv/config';
import mongoose from 'mongoose';
import * as bcrypt from 'bcryptjs';
import { BranchSchema } from '../modules/branches/schemas/branch.schema';
import { UserSchema } from '../modules/users/schemas/user.schema';
import { SchoolSchema } from '../modules/schools/schemas/school.schema';
import { ClassRoomSchema, CurriculumLessonSchema } from '../modules/schools/schemas/classroom.schema';
import { LeaveRequestSchema, SessionSchema } from '../modules/sessions/schemas/session.schema';
import { PayrollRuleConfigSchema } from '../modules/payroll/schemas/payroll.schema';
import {
  AssignmentRole,
  LeaveStatus,
  SessionStatus,
  TeacherStatus,
  UserRole,
} from '../common/enums';

async function seed() {
  const uri = process.env.MONGODB_URI ?? 'mongodb://localhost:27018/tfa_robotics';
  await mongoose.connect(uri);

  const BranchModel = mongoose.model('Branch', BranchSchema);
  const UserModel = mongoose.model('User', UserSchema);
  const RuleModel = mongoose.model('PayrollRuleConfig', PayrollRuleConfigSchema);
  const SchoolModel = mongoose.model('School', SchoolSchema);
  const ClassModel = mongoose.model('ClassRoom', ClassRoomSchema);
  const LessonModel = mongoose.model('CurriculumLesson', CurriculumLessonSchema);
  const SessionModel = mongoose.model('Session', SessionSchema);
  const LeaveModel = mongoose.model('LeaveRequest', LeaveRequestSchema);

  const branch = await BranchModel.findOneAndUpdate(
    { code: 'TFA-BD' },
    { $setOnInsert: { code: 'TFA-BD', name: 'TFA Bình Dương', region: 'Bình Dương', isActive: true } },
    { upsert: true, new: true },
  );

  await RuleModel.findOneAndUpdate(
    { branchId: branch._id },
    {
      $setOnInsert: {
        branchId: branch._id,
        leadBaseRateVnd: 160000,
        taBaseRateVnd: 120000,
        standbyAllowanceVnd: 40000,
        referralBonusVnd: 300000,
        lateThresholdMinutes: 10,
        latePenaltyValue: 50000,
        absentPenaltyValue: 150000,
        safetyViolationVnd: 50000,
      },
    },
    { upsert: true, new: true },
  );

  const [adminPass, teacherPass, parentPass] = await Promise.all([
    bcrypt.hash('Admin@123', 10),
    bcrypt.hash('Teacher@123', 10),
    bcrypt.hash('Parent@123', 10),
  ]);

  await UserModel.findOneAndUpdate(
    { phone: '0900000001' },
    {
      $setOnInsert: {
        phone: '0900000001',
        email: 'admin@tfa.local',
        fullName: 'Quản trị viên C',
        role: UserRole.ADMIN,
        passwordHash: adminPass,
        branchId: branch._id,
        isActive: true,
      },
    },
    { upsert: true },
  );

  const allDaysStandby = [1, 2, 3, 4, 5, 6].map((d) => ({
    dayOfWeek: d,
    startTime: '07:30',
    endTime: '17:00',
    isStandby: true,
  }));

  const allDaysFree = [1, 2, 3, 4, 5, 6].map((d) => ({
    dayOfWeek: d,
    startTime: '07:30',
    endTime: '17:00',
    isStandby: false,
  }));

  const lead1 = await UserModel.findOneAndUpdate(
    { phone: '0900000002' },
    {
      $set: {
        fullName: 'Nguyễn Minh Anh',
        role: UserRole.LEAD,
        branchId: branch._id,
        isActive: true,
        teacherProfile: {
          status: TeacherStatus.ACTIVE,
          shadowingCompleted: true,
          mockTeachCompleted: true,
          officialStartDate: new Date('2026-08-01'),
          homeArea: 'Thủ Dầu Một, Bình Dương',
          homeLat: 10.9804,
          homeLng: 106.6519,
          availabilities: allDaysFree,
        },
      },
      $setOnInsert: { phone: '0900000002', passwordHash: teacherPass },
    },
    { upsert: true, new: true },
  );

  const lead2 = await UserModel.findOneAndUpdate(
    { phone: '0900000004' },
    {
      $set: {
        fullName: 'Trần Quốc Bảo',
        role: UserRole.LEAD,
        branchId: branch._id,
        isActive: true,
        teacherProfile: {
          status: TeacherStatus.ACTIVE,
          shadowingCompleted: true,
          mockTeachCompleted: true,
          officialStartDate: new Date('2026-06-15'),
          homeArea: 'Phú Cường, Thủ Dầu Một',
          homeLat: 10.9845,
          homeLng: 106.6552,
          availabilities: allDaysStandby,
        },
      },
      $setOnInsert: { phone: '0900000004', passwordHash: teacherPass },
    },
    { upsert: true, new: true },
  );

  const ta1 = await UserModel.findOneAndUpdate(
    { phone: '0900000005' },
    {
      $set: {
        fullName: 'Lê Thu Hà',
        role: UserRole.TA,
        branchId: branch._id,
        isActive: true,
        teacherProfile: {
          status: TeacherStatus.ACTIVE,
          shadowingCompleted: true,
          mockTeachCompleted: true,
          officialStartDate: new Date('2026-09-01'),
          homeArea: 'Thuận An, Bình Dương',
          homeLat: 10.9221,
          homeLng: 106.7002,
          availabilities: allDaysFree,
        },
      },
      $setOnInsert: { phone: '0900000005', passwordHash: teacherPass },
    },
    { upsert: true, new: true },
  );

  await UserModel.findOneAndUpdate(
    { phone: '0900000006' },
    {
      $set: {
        fullName: 'Phạm Gia Huy (Thử việc)',
        role: UserRole.TA,
        branchId: branch._id,
        isActive: true,
        teacherProfile: {
          status: TeacherStatus.SHADOWING,
          shadowingCompleted: true,
          mockTeachCompleted: false,
          homeArea: 'Dĩ An, Bình Dương',
          homeLat: 10.9068,
          homeLng: 106.7695,
          availabilities: allDaysFree,
        },
      },
      $setOnInsert: { phone: '0900000006', passwordHash: teacherPass },
    },
    { upsert: true },
  );

  await UserModel.findOneAndUpdate(
    { phone: '0900000003' },
    {
      $setOnInsert: {
        phone: '0900000003',
        fullName: 'Phụ huynh bé Bi',
        role: UserRole.PARENT,
        passwordHash: parentPass,
        branchId: branch._id,
        isActive: true,
      },
    },
    { upsert: true },
  );

  // Trường mẫu giáo & Lớp học
  const school1 = await SchoolModel.findOneAndUpdate(
    { branchId: branch._id, name: 'Mầm non Hoa Mai' },
    {
      $setOnInsert: {
        branchId: branch._id,
        name: 'Mầm non Hoa Mai',
        address: '125 Yersin, Phú Cường, Thủ Dầu Một, Bình Dương',
        latitude: 10.9812,
        longitude: 106.6548,
        gpsRadiusMeters: 200,
        contactName: 'Cô Lan (Hiệu trưởng)',
        contactPhone: '02743888111',
      },
    },
    { upsert: true, new: true },
  );

  const school2 = await SchoolModel.findOneAndUpdate(
    { branchId: branch._id, name: 'Mầm non Sao Sáng' },
    {
      $setOnInsert: {
        branchId: branch._id,
        name: 'Mầm non Sao Sáng',
        address: '45 Nguyễn An Ninh, Dĩ An, Bình Dương',
        latitude: 10.9074,
        longitude: 106.7681,
        gpsRadiusMeters: 200,
        contactName: 'Cô Hương',
        contactPhone: '02743999222',
      },
    },
    { upsert: true, new: true },
  );

  const cls1 = await ClassModel.findOneAndUpdate(
    { schoolId: school1._id, name: 'Lớp Chồi 2' },
    { $setOnInsert: { schoolId: school1._id, name: 'Lớp Chồi 2', defaultRobotKitCount: 10, defaultIpadCount: 10 } },
    { upsert: true, new: true },
  );

  const cls2 = await ClassModel.findOneAndUpdate(
    { schoolId: school2._id, name: 'Lớp Lá 1' },
    { $setOnInsert: { schoolId: school2._id, name: 'Lớp Lá 1', defaultRobotKitCount: 12, defaultIpadCount: 12 } },
    { upsert: true, new: true },
  );

  // Giáo trình mẫu
  const lesson1 = await LessonModel.findOneAndUpdate(
    { subjectCode: 'ROBOKIT', levelName: 'Step 1', lessonNo: 2 },
    { $setOnInsert: { subjectCode: 'ROBOKIT', levelName: 'Step 1', lessonNo: 2, title: 'EasyBot — Cơ bản về lắp ráp & động cơ' } },
    { upsert: true, new: true },
  );

  const lesson2 = await LessonModel.findOneAndUpdate(
    { subjectCode: 'AIKIRO', levelName: 'Step 1', lessonNo: 6 },
    { $setOnInsert: { subjectCode: 'AIKIRO', levelName: 'Step 1', lessonNo: 6, title: 'Sâu Bướm Phát Nhạc (Caterpillar)' } },
    { upsert: true, new: true },
  );

  // Seed 2 ca dạy mẫu (chỉ tạo nếu chưa có ca nào)
  const existingSessions = await SessionModel.countDocuments();
  if (existingSessions === 0) {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    tomorrow.setHours(8, 30, 0, 0);
    const tomorrowEnd = new Date(tomorrow.getTime() + 90 * 60 * 1000);

    const session1 = await SessionModel.create({
      classRoomId: cls1._id,
      lessonId: lesson1._id,
      sessionDate: new Date(tomorrow.getFullYear(), tomorrow.getMonth(), tomorrow.getDate()),
      startTime: tomorrow,
      endTime: tomorrowEnd,
      status: SessionStatus.SCHEDULED,
      assignments: [
        { teacherId: lead1._id, role: AssignmentRole.LEAD, isSubstitute: false, appliedBaseRateVnd: 160000, isPayrollLocked: false },
        { teacherId: ta1._id, role: AssignmentRole.TA, isSubstitute: false, appliedBaseRateVnd: 120000, isPayrollLocked: false },
      ],
    });

    // Tạo sẵn 1 đơn xin nghỉ cho session1 để Admin test tính năng Đề xuất dạy thay ngay
    await LeaveModel.create({
      sessionId: session1._id,
      teacherId: lead1._id,
      reason: 'Có việc gia đình đột xuất, xin nhờ sắp xếp Lead dạy thay',
      hoursBeforeSession: 22.5,
      status: LeaveStatus.PENDING,
    });

    const dayAfter = new Date();
    dayAfter.setDate(dayAfter.getDate() + 2);
    dayAfter.setHours(14, 30, 0, 0);
    const dayAfterEnd = new Date(dayAfter.getTime() + 90 * 60 * 1000);

    await SessionModel.create({
      classRoomId: cls2._id,
      lessonId: lesson2._id,
      sessionDate: new Date(dayAfter.getFullYear(), dayAfter.getMonth(), dayAfter.getDate()),
      startTime: dayAfter,
      endTime: dayAfterEnd,
      status: SessionStatus.SCHEDULED,
      assignments: [
        { teacherId: lead2._id, role: AssignmentRole.LEAD, isSubstitute: false, appliedBaseRateVnd: 160000, isPayrollLocked: false },
        { teacherId: ta1._id, role: AssignmentRole.TA, isSubstitute: false, appliedBaseRateVnd: 120000, isPayrollLocked: false },
      ],
    });
  }

  console.log('Seeded MongoDB (tfa_robotics): 2 schools, 2 classes, 4 teachers, 2 lessons, and sample sessions.');
  await mongoose.disconnect();
}

seed().catch((err) => {
  console.error(err);
  process.exit(1);
});
