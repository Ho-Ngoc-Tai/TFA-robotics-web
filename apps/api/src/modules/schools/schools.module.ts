import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { School, SchoolSchema } from './schemas/school.schema';
import {
  ClassRoom,
  ClassRoomSchema,
  CurriculumLesson,
  CurriculumLessonSchema,
  Student,
  StudentSchema,
} from './schemas/classroom.schema';
import { SchoolsService } from './schools.service';
import { SchoolsController } from './schools.controller';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: School.name, schema: SchoolSchema },
      { name: ClassRoom.name, schema: ClassRoomSchema },
      { name: CurriculumLesson.name, schema: CurriculumLessonSchema },
      { name: Student.name, schema: StudentSchema },
    ]),
  ],
  controllers: [SchoolsController],
  providers: [SchoolsService],
  exports: [MongooseModule, SchoolsService],
})
export class SchoolsModule {}
