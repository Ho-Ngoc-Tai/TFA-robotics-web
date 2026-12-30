import { apiFetch } from '../../../lib/api';
import type { ClassItem, SchoolItem, TeacherItem } from './CalendarPage';

export function DirectoryPage({
  schools,
  classes,
  teachers,
  onRefresh,
  onNotify,
}: {
  schools: SchoolItem[];
  classes: ClassItem[];
  teachers: TeacherItem[];
  onRefresh: () => Promise<void>;
  onNotify: (msg: string) => void;
}) {
  async function approveTeacher(teacherId: string, fullName: string) {
    await apiFetch(`/teachers/${teacherId}/lifecycle`, {
      method: 'PATCH',
      body: JSON.stringify({
        status: 'ACTIVE',
        shadowingCompleted: true,
        mockTeachCompleted: true,
      }),
    });
    onNotify(`Đã duyệt ${fullName} lên trạng thái Chính thức (đủ điều kiện xếp lớp).`);
    await onRefresh();
  }

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-[22px] font-bold tracking-[-0.2px] text-[#0F172A]">
          Trường mẫu giáo, Lớp học & Giáo viên
        </h1>
        <p className="text-[14px] text-[#475569] mt-0.5">
          Quản lý tọa độ GPS trường liên kết và vòng đời đào tạo giáo viên (Điều 6).
        </p>
      </div>

      {/* Bảng Trường & Lớp */}
      <div className="bg-white border border-[#E2E8F0] rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-[#E2E8F0] font-bold text-[15px]">
          Trường mẫu giáo liên kết ({schools.length}) · Lớp học ({classes.length})
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-[14px]">
            <thead>
              <tr className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[13px] font-semibold text-[#475569]">
                <th className="py-3 px-4">Trường mẫu giáo</th>
                <th className="py-3 px-4">Địa chỉ</th>
                <th className="py-3 px-4">Tọa độ GPS & Bán kính</th>
                <th className="py-3 px-4">Liên hệ</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0]">
              {schools.map((sc) => (
                <tr key={sc._id} className="hover:bg-[#F8FAFC]">
                  <td className="py-3 px-4 font-semibold">{sc.name}</td>
                  <td className="py-3 px-4 text-[#475569]">{sc.address}</td>
                  <td className="py-3 px-4 tabular-nums text-[13px]">
                    {sc.latitude}, {sc.longitude} ({sc.gpsRadiusMeters}m)
                  </td>
                  <td className="py-3 px-4 text-[#475569]">{sc.contactName ?? '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Bảng Giáo viên */}
      <div className="bg-white border border-[#E2E8F0] rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-[#E2E8F0] font-bold text-[15px]">
          Đội ngũ Giáo viên & Trợ giảng ({teachers.length})
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-[14px]">
            <thead>
              <tr className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[13px] font-semibold text-[#475569]">
                <th className="py-3 px-4">Giáo viên</th>
                <th className="py-3 px-4">Vai trò</th>
                <th className="py-3 px-4">Khu vực</th>
                <th className="py-3 px-4">Đào tạo (Điều 6)</th>
                <th className="py-3 px-4">Trạng thái</th>
                <th className="py-3 px-4 text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0]">
              {teachers.map((t) => {
                const isActive = t.teacherProfile?.status === 'ACTIVE';
                return (
                  <tr key={t._id} className="hover:bg-[#F8FAFC]">
                    <td className="py-3 px-4">
                      <div className="font-semibold">{t.fullName}</div>
                      <div className="text-[12px] text-[#64748B] tabular-nums">{t.phone}</div>
                    </td>
                    <td className="py-3 px-4">
                      <span className="px-2.5 py-0.5 rounded bg-[#F1F5F9] text-[12px] font-semibold">
                        {t.role}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-[#475569]">
                      {t.teacherProfile?.homeArea ?? '—'}
                    </td>
                    <td className="py-3 px-4 text-[13px] text-[#475569]">
                      Shadowing: {t.teacherProfile?.shadowingCompleted ? 'Đạt' : 'Chưa'} · Mock:{' '}
                      {t.teacherProfile?.mockTeachCompleted ? 'Đạt' : 'Chưa'}
                    </td>
                    <td className="py-3 px-4">
                      <span
                        className={`px-2.5 py-1 rounded-full text-[12px] font-semibold ${
                          isActive
                            ? 'bg-[#ECFDF5] text-[#065F46]'
                            : 'bg-[#FFFBEB] text-[#92400E]'
                        }`}
                      >
                        {isActive ? 'Chính thức' : t.teacherProfile?.status ?? 'Thử việc'}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right">
                      {!isActive && (
                        <button
                          onClick={() => approveTeacher(t._id, t.fullName)}
                          className="px-3 py-1.5 rounded-lg border border-[#0F766E] text-[#0F766E] hover:bg-[#F0FDFA] text-[13px] font-semibold cursor-pointer"
                        >
                          Duyệt Chính thức
                        </button>
                      )}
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
