import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import {
  AttendanceLog,
  AttendanceLogSchema,
  EquipmentChecklist,
  EquipmentChecklistSchema,
  MediaAsset,
  MediaAssetSchema,
  SessionReport,
  SessionReportSchema,
} from './schemas/operations.schema';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: AttendanceLog.name, schema: AttendanceLogSchema },
      { name: EquipmentChecklist.name, schema: EquipmentChecklistSchema },
      { name: SessionReport.name, schema: SessionReportSchema },
      { name: MediaAsset.name, schema: MediaAssetSchema },
    ]),
  ],
  exports: [MongooseModule],
})
export class OperationsModule {}
