import { useState } from 'react';
import { apiFetch } from '../../../lib/api';
import type { SessionItem, TeacherItem } from './CalendarPage';

export interface PayrollRule {
  leadBaseRateVnd: number;
  taBaseRateVnd: number;
  standbyAllowanceVnd: number;
  lateThresholdMinutes: number;
  latePenaltyMode: 'FIXED_AMOUNT' | 'PERCENT_OF_SHIFT';
  latePenaltyValue: number;
  absentPenaltyMode: 'FIXED_AMOUNT' | 'PERCENT_OF_SHIFT';
  absentPenaltyValue: number;
}

function fmtVnd(amount: number) {
  return `${amount.toLocaleString('vi-VN')}đ`;
}

export function PayrollPage({
  teachers,
  sessions,
  rule,
  onRuleUpdated,
}: {
  teachers: TeacherItem[];
  sessions: SessionItem[];
  rule: PayrollRule | null;
  onRuleUpdated: (updated: PayrollRule) => void;
}) {
  const [showSettings, setShowSettings] = useState(false);
  const [draft, setDraft] = useState<PayrollRule | null>(rule);
  const [saving, setSaving] = useState(false);

  // Tính nhanh bảng công dự kiến từ dữ liệu ca dạy thực tế trong MongoDB
  const rows = teachers.map((t) => {
    const myAssignments = sessions.flatMap((s) =>
      s.assignments.filter((a) => a.teacherId === t._id),
    );
    const teachShifts = myAssignments.filter((a) => a.role !== 'STANDBY').length;
    const standbyShifts = myAssignments.filter((a) => a.role === 'STANDBY').length;
    const totalPay = myAssignments.reduce((sum, a) => sum + a.appliedBaseRateVnd, 0);
    return {
      teacher: t,
      teachShifts,
      standbyShifts,
      bonus: 0,
      penalty: 0,
      netPay: totalPay,
    };
  });

  const totalShifts = rows.reduce((s, r) => s + r.teachShifts, 0);
  const totalStandby = rows.reduce((s, r) => s + r.standbyShifts, 0);
  const totalPayroll = rows.reduce((s, r) => s + r.netPay, 0);

  async function saveRules() {
    if (!draft) return;
    setSaving(true);
    try {
      const updated = await apiFetch<PayrollRule>('/payroll-rules', {
        method: 'PUT',
        body: JSON.stringify({
          leadBaseRateVnd: Number(draft.leadBaseRateVnd),
          taBaseRateVnd: Number(draft.taBaseRateVnd),
          standbyAllowanceVnd: Number(draft.standbyAllowanceVnd),
          lateThresholdMinutes: Number(draft.lateThresholdMinutes),
          latePenaltyMode: draft.latePenaltyMode,
          latePenaltyValue: Number(draft.latePenaltyValue),
        }),
      });
      onRuleUpdated(updated);
      setShowSettings(false);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-[22px] font-bold tracking-[-0.2px] text-[#0F172A]">
            Bảng công & Tính lương
          </h1>
          <p className="text-[14px] text-[#475569] mt-0.5">
            Tháng 12/2026 · TFA Bình Dương · Tự động tổng hợp từ snapshot từng ca dạy.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => {
              setDraft(rule);
              setShowSettings((v) => !v);
            }}
            className="h-10 px-4 rounded-lg bg-white border border-[#E2E8F0] hover:bg-[#F1F5F9] text-[#0F172A] text-[14px] font-semibold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <span className="material-symbols-outlined text-[18px]">tune</span>
            <span>Cài đặt quy tắc lương/phạt</span>
          </button>
          <button
            onClick={() => window.print()}
            className="h-10 px-4 rounded-lg bg-[#0F766E] hover:bg-[#00504A] text-white text-[14px] font-semibold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <span className="material-symbols-outlined text-[18px]">download</span>
            <span>In / Xuất bảng công</span>
          </button>
        </div>
      </div>

      {/* 4 KPI Cards phẳng chuẩn Stitch */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-[#E2E8F0] rounded-xl p-5">
          <div className="text-[13px] font-medium text-[#475569]">Tổng ca đã xếp</div>
          <div className="text-[24px] font-bold tabular-nums text-[#0F172A] mt-1">
            {totalShifts} ca
          </div>
        </div>
        <div className="bg-white border border-[#E2E8F0] rounded-xl p-5">
          <div className="text-[13px] font-medium text-[#475569]">Ca trực Standby</div>
          <div className="text-[24px] font-bold tabular-nums text-[#0F172A] mt-1">
            {totalStandby} ca
          </div>
        </div>
        <div className="bg-white border border-[#E2E8F0] rounded-xl p-5">
          <div className="text-[13px] font-medium text-[#475569]">Mức cơ bản Lead / TA</div>
          <div className="text-[18px] font-bold tabular-nums text-[#0F766E] mt-2">
            {rule ? `${fmtVnd(rule.leadBaseRateVnd)} / ${fmtVnd(rule.taBaseRateVnd)}` : '—'}
          </div>
        </div>
        <div className="bg-white border border-[#E2E8F0] rounded-xl p-5">
          <div className="text-[13px] font-medium text-[#475569]">Quỹ lương dự kiến</div>
          <div className="text-[24px] font-bold tabular-nums text-[#0F766E] mt-1">
            {fmtVnd(totalPayroll)}
          </div>
        </div>
      </div>

      {/* Banner nhắc cơ chế Snapshot */}
      <div className="px-4 py-3 rounded-lg bg-[#F0FDFA] border border-teal-200 text-[#0F766E] text-[13px] font-medium flex items-center gap-2">
        <span className="material-symbols-outlined text-[18px]">verified_user</span>
        <span>
          Mọi thay đổi mức lương/phạt chỉ áp dụng cho ca mới; các ca đã chốt giữ nguyên mức
          snapshot để đảm bảo minh bạch.
        </span>
      </div>

      {/* Form cài đặt động */}
      {showSettings && draft && (
        <div className="bg-white border border-[#E2E8F0] rounded-xl p-5">
          <h2 className="text-[16px] font-bold mb-4">Cấu hình Lương – Thưởng – Phạt (Admin)</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <label className="flex flex-col gap-1.5">
              <span className="text-[13px] font-semibold">Lương Lead / ca 90p (đ)</span>
              <input
                type="number"
                className="h-10 px-3 rounded-lg border border-[#E2E8F0] tabular-nums"
                value={draft.leadBaseRateVnd}
                onChange={(e) => setDraft({ ...draft, leadBaseRateVnd: Number(e.target.value) })}
              />
            </label>
            <label className="flex flex-col gap-1.5">
              <span className="text-[13px] font-semibold">Lương TA / ca 90p (đ)</span>
              <input
                type="number"
                className="h-10 px-3 rounded-lg border border-[#E2E8F0] tabular-nums"
                value={draft.taBaseRateVnd}
                onChange={(e) => setDraft({ ...draft, taBaseRateVnd: Number(e.target.value) })}
              />
            </label>
            <label className="flex flex-col gap-1.5">
              <span className="text-[13px] font-semibold">Phụ cấp Standby / ca (đ)</span>
              <input
                type="number"
                className="h-10 px-3 rounded-lg border border-[#E2E8F0] tabular-nums"
                value={draft.standbyAllowanceVnd}
                onChange={(e) =>
                  setDraft({ ...draft, standbyAllowanceVnd: Number(e.target.value) })
                }
              />
            </label>
            <label className="flex flex-col gap-1.5">
              <span className="text-[13px] font-semibold">Ngưỡng đi muộn (phút)</span>
              <input
                type="number"
                className="h-10 px-3 rounded-lg border border-[#E2E8F0] tabular-nums"
                value={draft.lateThresholdMinutes}
                onChange={(e) =>
                  setDraft({ ...draft, lateThresholdMinutes: Number(e.target.value) })
                }
              />
            </label>
            <label className="flex flex-col gap-1.5">
              <span className="text-[13px] font-semibold">Kiểu phạt đi muộn</span>
              <select
                className="h-10 px-3 rounded-lg border border-[#E2E8F0]"
                value={draft.latePenaltyMode}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    latePenaltyMode: e.target.value as PayrollRule['latePenaltyMode'],
                  })
                }
              >
                <option value="FIXED_AMOUNT">Số tiền cố định (đ)</option>
                <option value="PERCENT_OF_SHIFT">Theo % lương ca (%)</option>
              </select>
            </label>
            <label className="flex flex-col gap-1.5">
              <span className="text-[13px] font-semibold">Mức phạt đi muộn</span>
              <input
                type="number"
                className="h-10 px-3 rounded-lg border border-[#E2E8F0] tabular-nums"
                value={draft.latePenaltyValue}
                onChange={(e) => setDraft({ ...draft, latePenaltyValue: Number(e.target.value) })}
              />
            </label>
          </div>
          <div className="mt-4 flex gap-2">
            <button
              onClick={saveRules}
              disabled={saving}
              className="h-10 px-5 rounded-lg bg-[#0F766E] hover:bg-[#00504A] text-white text-[14px] font-semibold cursor-pointer"
            >
              {saving ? 'Đang lưu...' : 'Lưu quy tắc mới'}
            </button>
            <button
              onClick={() => setShowSettings(false)}
              className="h-10 px-4 rounded-lg border border-[#E2E8F0] text-[14px] font-medium cursor-pointer"
            >
              Đóng
            </button>
          </div>
        </div>
      )}

      {/* Bảng công */}
      <div className="bg-white border border-[#E2E8F0] rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[13px] font-semibold text-[#475569]">
                <th className="py-3.5 px-4">Giáo viên</th>
                <th className="py-3.5 px-4">Trạng thái</th>
                <th className="py-3.5 px-4 text-right">Ca dạy</th>
                <th className="py-3.5 px-4 text-right">Standby</th>
                <th className="py-3.5 px-4 text-right">Thưởng / Phạt</th>
                <th className="py-3.5 px-4 text-right">Thực nhận</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0] text-[14px]">
              {rows.map((r) => {
                const isActive = r.teacher.teacherProfile?.status === 'ACTIVE';
                return (
                  <tr key={r.teacher._id} className="hover:bg-[#F8FAFC]">
                    <td className="py-3.5 px-4">
                      <div className="font-semibold text-[#0F172A]">{r.teacher.fullName}</div>
                      <div className="text-[12px] text-[#64748B] tabular-nums">
                        {r.teacher.role} · {r.teacher.phone}
                      </div>
                    </td>
                    <td className="py-3.5 px-4">
                      <span
                        className={`px-2.5 py-1 rounded-full text-[12px] font-semibold ${
                          isActive
                            ? 'bg-[#ECFDF5] text-[#065F46]'
                            : 'bg-[#FFFBEB] text-[#92400E]'
                        }`}
                      >
                        {isActive ? 'Chính thức' : r.teacher.teacherProfile?.status ?? 'Thử việc'}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-right tabular-nums font-medium">
                      {r.teachShifts}
                    </td>
                    <td className="py-3.5 px-4 text-right tabular-nums">{r.standbyShifts}</td>
                    <td className="py-3.5 px-4 text-right tabular-nums text-[#64748B]">0đ</td>
                    <td className="py-3.5 px-4 text-right tabular-nums font-bold text-[#0F172A]">
                      {fmtVnd(r.netPay)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
