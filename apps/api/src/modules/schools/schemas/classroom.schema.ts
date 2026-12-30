import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';

export type ClassRoomDocument = HydratedDocument<ClassRoom>;

@Schema({ collection: 'classrooms', timestamps: true })
export class ClassRoom {
  @Prop({ type: Types.ObjectId, ref: 'School', required: true, index: true })
  schoolId: Types.ObjectId;

  @Prop({ required: true, trim: true })
  name: string;

  @Prop({ default: 10 })
  defaultRobotKitCount: number;

  @Prop({ default: 10 })
  defaultIpadCount: number;

  @Prop()
  telegramGroupId?: string;

  @Prop({ default: true })
  isActive: boolean;
}

export const ClassRoomSchema = SchemaFactory.createForClass(ClassRoom);

export type CurriculumLessonDocument = HydratedDocument<CurriculumLesson>;

@Schema({ collection: 'curriculum_lessons', timestamps: true })
export class CurriculumLesson {
  @Prop({ required: true, trim: true })
  subjectCode: string; // VD: AIKIRO, ROBOKIT

  @Prop({ required: true, trim: true })
  levelName: string; // VD: Step 1

  @Prop({ required: true })
  lessonNo: number;

  @Prop({ required: true, trim: true })
  title: string;

  @Prop()
  summary?: string;

  @Prop({ default: true })
  isActive: boolean;
}

export const CurriculumLessonSchema = SchemaFactory.createForClass(CurriculumLesson);
CurriculumLessonSchema.index({ subjectCode: 1, levelName: 1, lessonNo: 1 }, { unique: true });

export type StudentDocument = HydratedDocument<Student>;

@Schema({ collection: 'students', timestamps: true })
export class Student {
  @Prop({ type: Types.ObjectId, ref: 'ClassRoom', required: true, index: true })
  classRoomId: Types.ObjectId;

  @Prop({ type: [{ type: Types.ObjectId, ref: 'User' }], default: [], index: true })
  parentIds: Types.ObjectId[];

  @Prop({ required: true, trim: true })
  fullName: string;

  @Prop()
  nickname?: string;

  @Prop()
  birthYear?: number;

  @Prop()
  notes?: string;

  @Prop({ default: true })
  isActive: boolean;
}

export const StudentSchema = SchemaFactory.createForClass(Student);
