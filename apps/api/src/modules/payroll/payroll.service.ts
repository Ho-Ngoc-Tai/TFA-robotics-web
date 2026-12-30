import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { PayrollRuleConfig, PayrollRuleConfigDocument } from './schemas/payroll.schema';
import { UpdatePayrollRuleDto } from './dto/update-payroll-rule.dto';
import { AuditService } from '../audit/audit.service';

@Injectable()
export class PayrollService {
  constructor(
    @InjectModel(PayrollRuleConfig.name)
    private readonly ruleModel: Model<PayrollRuleConfigDocument>,
    private readonly auditService: AuditService,
  ) {}

  async getBranchRule(branchId: string | null) {
    if (!branchId) throw new NotFoundException('Chưa gán chi nhánh');
    const rule = await this.ruleModel.findOne({ branchId: new Types.ObjectId(branchId) }).lean();
    if (!rule) throw new NotFoundException('Chưa có cấu hình lương cho chi nhánh');
    return rule;
  }

  async updateBranchRule(actorId: string, branchId: string | null, dto: UpdatePayrollRuleDto) {
    if (!branchId) throw new NotFoundException('Chưa gán chi nhánh');
    const updated = await this.ruleModel
      .findOneAndUpdate(
        { branchId: new Types.ObjectId(branchId) },
        { $set: dto },
        { new: true },
      )
      .lean();

    if (!updated) throw new NotFoundException('Chưa có cấu hình lương cho chi nhánh');

    await this.auditService.record({
      actorId,
      action: 'UPDATE_PAYROLL_RULES',
      entityType: 'PayrollRuleConfig',
      entityId: updated._id.toString(),
      payload: dto as Record<string, unknown>,
    });

    return updated;
  }
}
