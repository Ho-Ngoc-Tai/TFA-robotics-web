import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import {
  LeaveRequest,
  LeaveRequestSchema,
  Session,
  SessionSchema,
} from './schemas/session.schema';
import { UsersModule } from '../users/users.module';
import { SchoolsModule } from '../schools/schools.module';
import { PayrollModule } from '../payroll/payroll.module';
import { SessionsService } from './sessions.service';
import { SessionsController } from './sessions.controller';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Session.name, schema: SessionSchema },
      { name: LeaveRequest.name, schema: LeaveRequestSchema },
    ]),
    UsersModule,
    SchoolsModule,
    PayrollModule,
  ],
  controllers: [SessionsController],
  providers: [SessionsService],
  exports: [MongooseModule, SessionsService],
})
export class SessionsModule {}
