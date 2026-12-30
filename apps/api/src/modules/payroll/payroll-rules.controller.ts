import { Body, Controller, Get, Put, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { CurrentUser, RequestUser } from '../../common/decorators/current-user.decorator';
import { UserRole } from '../../common/enums';
import { PayrollService } from './payroll.service';
import { UpdatePayrollRuleDto } from './dto/update-payroll-rule.dto';

@Controller('payroll-rules')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.ADMIN)
export class PayrollRulesController {
  constructor(private readonly payrollService: PayrollService) {}

  @Get()
  getCurrent(@CurrentUser() user: RequestUser) {
    return this.payrollService.getBranchRule(user.branchId);
  }

  @Put()
  update(@CurrentUser() user: RequestUser, @Body() dto: UpdatePayrollRuleDto) {
    return this.payrollService.updateBranchRule(user.id, user.branchId, dto);
  }
}
