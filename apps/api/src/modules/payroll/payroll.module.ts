import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import {
  MonthlyEvaluation,
  MonthlyEvaluationSchema,
  PayrollAdjustment,
  PayrollAdjustmentSchema,
  PayrollRuleConfig,
  PayrollRuleConfigSchema,
  ViolationRecord,
  ViolationRecordSchema,
} from './schemas/payroll.schema';
import { PayrollService } from './payroll.service';
import { PayrollRulesController } from './payroll-rules.controller';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: PayrollRuleConfig.name, schema: PayrollRuleConfigSchema },
      { name: PayrollAdjustment.name, schema: PayrollAdjustmentSchema },
      { name: ViolationRecord.name, schema: ViolationRecordSchema },
      { name: MonthlyEvaluation.name, schema: MonthlyEvaluationSchema },
    ]),
  ],
  controllers: [PayrollRulesController],
  providers: [PayrollService],
  exports: [MongooseModule, PayrollService],
})
export class PayrollModule {}
