import { useEffect, useState } from 'react';
import type { AuthUser, PaginatedResponse } from '@tfa/shared';
import { apiFetch } from '../../lib/api';
import { BrandLogo } from '../../components/BrandLogo';

interface MySession {
  _id: string;
  startTime: string;
  endTime: string;
  school: { name: string; address: string } | null;
  classRoom: { name: string; defaultRobotKitCount: number; defaultIpadCount: number } | null;
  lesson: { title: string } | null;
  pendingLeave: { _id: string; reason: string; hoursBeforeSession: number } | null;
}

const TIMELINE_90 = [
  { range: '0 – 10’', title: 'Ổn định, điểm danh, khởi động ngắn' },
  { range: '10 – 25’', title: 'Giới thiệu mô hình / chủ đề hôm nay' },
  { range: '25 – 55’', title: 'Trẻ lắp ráp theo cặp (builder / checker), GV hỗ trợ' },
  { range: '55 – 65’', title: 'Giải lao, vệ sinh tay, uống nước' },
  { range: '65 – 80’', title: 'Chạy thử / lập trình đơn giản, chụp ảnh sản phẩm' },
  { range: '80 – 90’', title: 'Dọn dẹp, nhận xét nhóm, nhắc phụ huynh' },
];

export default function TeacherPortal({
  user,
  onLogout,
}: {
  user: AuthUser;
  onLogout: () => void;
}) {
  const [sessions, setSessions] = useState<MySession[]>([]);
  const [activeSession, setActiveSession] = useState<MySession | null>(null);
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [leaveSessionId, setLeaveSessionId] = useState<string | null>(null);
  const [reason, setReason] = useState('');
  const [notice, setNotice] = useState('');

  // Trạng thái thao tác tại lớp
  const [checkedInAt, setCheckedInAt] = useState<string | null>(null);
  const [checklist, setChecklist] = useState({
    robots: true,
    ipads: true,
    network: true,
    hygiene: true,
    hasIssue: false,
    issueNote: '',
  });

  async function loadSessions() {
    const res = await apiFetch<PaginatedResponse<MySession>>('/sessions/my?limit=20');
    setSessions(res.items);
  }

  useEffect(() => {
    void loadSessions();
  }, []);

  async function submitLeave(sessionId: string) {
    if (!reason.trim()) return;
    await apiFetch(`/sessions/${sessionId}/leave-requests`, {
      method: 'POST',
      body: JSON.stringify({ reason }),
    });
    setLeaveSessionId(null);
    setReason('');
    setNotice('Đã gửi đơn xin nghỉ ca cho Quản trị viên sắp xếp người dạy thay.');
    await loadSessions();
  }

  function simulateTimemark() {
    const now = new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
    setCheckedInAt(now);
  }

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#0F172A] pb-16">
      <header className="bg-white border-b border-[#E2E8F0] px-4 py-3 sticky top-0 z-20">
        <div className="max-w-lg mx-auto flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            {activeSession ? (
              <button
                onClick={() => setActiveSession(null)}
                className="p-1.5 rounded-lg border border-[#E2E8F0] text-[#0F172A] cursor-pointer"
                aria-label="Quay lại"
              >
                <span className="material-symbols-outlined text-[20px]">arrow_back</span>
              </button>
            ) : (
              <BrandLogo size={32} />
            )}
            <div className="min-w-0">
              <div className="text-[15px] font-bold truncate">
                {activeSession
                  ? `${activeSession.school?.name} · ${activeSession.classRoom?.name}`
                  : `Giáo viên (${user.role})`}
              </div>
              <div className="text-[12px] text-[#475569] truncate">
                {activeSession ? activeSession.lesson?.title ?? 'Ca dạy 90 phút' : user.fullName}
              </div>
            </div>
          </div>

          <button
            onClick={onLogout}
            className="px-3 py-1.5 rounded-lg border border-[#E2E8F0] text-[13px] font-medium text-[#475569] cursor-pointer"
          >
            Thoát
          </button>
        </div>
      </header>

      <main className="max-w-lg mx-auto px-4 pt-5 flex flex-col gap-4">
        {notice && (
          <div className="px-4 py-3 rounded-xl bg-[#ECFDF5] border border-emerald-200 text-[#065F46] text-[14px] font-medium">
            {notice}
          </div>
        )}

        {!activeSession ? (
          <>
            <h1 className="text-[20px] font-bold">Lịch dạy sắp tới của tôi</h1>
            {sessions.length === 0 ? (
              <div className="bg-white border border-[#E2E8F0] rounded-xl p-6 text-center text-[#475569]">
                Hiện chưa có ca dạy nào trong tuần này.
              </div>
            ) : (
              sessions.map((s) => (
                <div
                  key={s._id}
                  className="bg-white border border-[#E2E8F0] rounded-xl p-4 flex flex-col gap-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="text-[15px] font-bold text-[#0F172A]">
                        {s.school?.name} · {s.classRoom?.name}
                      </div>
                      <div className="text-[13px] text-[#0F766E] font-semibold tabular-nums mt-0.5">
                        {new Date(s.startTime).toLocaleString('vi-VN', {
                          weekday: 'short',
                          day: '2-digit',
                          month: '2-digit',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}{' '}
                        (90 phút)
                      </div>
                    </div>
                    {s.pendingLeave && (
                      <span className="px-2.5 py-1 rounded-full bg-[#FFFBEB] text-[#92400E] text-[12px] font-semibold">
                        Chờ dạy thay
                      </span>
                    )}
                  </div>

                  {s.lesson && (
                    <div className="text-[13px] text-[#0F172A] bg-[#F8FAFC] px-3 py-2 rounded-lg border border-[#E2E8F0]">
                      Mô hình: <strong>{s.lesson.title}</strong>
                    </div>
                  )}

                  <div className="text-[12px] text-[#475569]">
                    {s.school?.address} · Thiết bị chuẩn: {s.classRoom?.defaultRobotKitCount} Robot,{' '}
                    {s.classRoom?.defaultIpadCount} iPad
                  </div>

                  <div className="flex gap-2 pt-1">
                    <button
                      onClick={() => {
                        setActiveSession(s);
                        setStep(1);
                      }}
                      className="flex-1 h-11 rounded-lg bg-[#0F766E] hover:bg-[#00504A] text-white text-[14px] font-semibold cursor-pointer"
                    >
                      Vào ca dạy 90p
                    </button>
                    {!s.pendingLeave && (
                      <button
                        onClick={() => setLeaveSessionId(s._id)}
                        className="h-11 px-4 rounded-lg border border-red-200 text-[#BA1A1A] hover:bg-red-50 text-[14px] font-semibold cursor-pointer"
                      >
                        Xin nghỉ
                      </button>
                    )}
                  </div>

                  {leaveSessionId === s._id && (
                    <div className="pt-3 border-t border-[#E2E8F0] flex flex-col gap-2.5">
                      <input
                        className="w-full h-11 px-3 rounded-lg border border-[#E2E8F0] text-[14px]"
                        placeholder="Nhập lý do xin nghỉ (báo trước 24h theo Điều 2.3)..."
                        value={reason}
                        onChange={(e) => setReason(e.target.value)}
                      />
                      <div className="flex gap-2">
                        <button
                          onClick={() => submitLeave(s._id)}
                          className="h-10 px-4 rounded-lg bg-[#0F766E] text-white text-[14px] font-semibold cursor-pointer"
                        >
                          Gửi yêu cầu
                        </button>
                        <button
                          onClick={() => setLeaveSessionId(null)}
                          className="h-10 px-4 rounded-lg border border-[#E2E8F0] text-[14px] font-medium cursor-pointer"
                        >
                          Hủy
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              ))
            )}
          </>
        ) : (
          <>
            {/* 3-Step Segmented Flow chuẩn Stitch */}
            <div className="grid grid-cols-3 gap-1.5 bg-white p-1.5 rounded-xl border border-[#E2E8F0]">
              {[
                { id: 1, label: '1. Trước buổi' },
                { id: 2, label: '2. Trong buổi' },
                { id: 3, label: '3. Sau buổi' },
              ].map((t) => (
                <button
                  key={t.id}
                  onClick={() => setStep(t.id as 1 | 2 | 3)}
                  className={`py-2.5 rounded-lg text-[13px] font-semibold transition-colors cursor-pointer ${
                    step === t.id
                      ? 'bg-[#0F766E] text-white'
                      : 'text-[#475569] hover:bg-[#F1F5F9]'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            {step === 1 && (
              <>
                <div className="bg-white border border-[#E2E8F0] rounded-xl p-4 flex flex-col gap-3">
                  <div className="flex items-center justify-between">
                    <h2 className="text-[15px] font-bold">Check-in Timemark (Trước 15p)</h2>
                    <span className="px-2.5 py-1 rounded-full bg-[#ECFDF5] text-[#065F46] text-[12px] font-semibold inline-flex items-center gap-1">
                      <span className="material-symbols-outlined text-[15px]">my_location</span>
                      Cách trường 35m
                    </span>
                  </div>

                  <button
                    onClick={simulateTimemark}
                    className="w-full h-12 rounded-xl bg-[#0F766E] hover:bg-[#00504A] text-white text-[15px] font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-[20px]">photo_camera</span>
                    <span>
                      {checkedInAt
                        ? `Đã chụp Timemark lúc ${checkedInAt}`
                        : 'Chụp ảnh Timemark đầu giờ'}
                    </span>
                  </button>
                </div>

                <div className="bg-white border border-[#E2E8F0] rounded-xl p-4 flex flex-col gap-3">
                  <h2 className="text-[15px] font-bold">Checklist thiết bị trước buổi</h2>
                  {[
                    {
                      key: 'robots',
                      label: `Đủ ${activeSession.classRoom?.defaultRobotKitCount ?? 10} bộ Robot`,
                    },
                    {
                      key: 'ipads',
                      label: `${activeSession.classRoom?.defaultIpadCount ?? 10} iPad đã sạc đầy`,
                    },
                    { key: 'network', label: 'Kết nối mạng Wi-Fi / 4G ổn định' },
                    { key: 'hygiene', label: 'Khăn giấy & nước rửa tay đầy đủ' },
                  ].map((item) => {
                    const k = item.key as 'robots' | 'ipads' | 'network' | 'hygiene';
                    return (
                      <label
                        key={item.key}
                        className="flex items-center justify-between py-2 border-b border-[#F1F5F9] last:border-0 cursor-pointer"
                      >
                        <span className="text-[14px] text-[#0F172A]">{item.label}</span>
                        <input
                          type="checkbox"
                          checked={checklist[k]}
                          onChange={(e) => setChecklist({ ...checklist, [k]: e.target.checked })}
                          className="w-5 h-5 accent-[#0F766E]"
                        />
                      </label>
                    );
                  })}

                  <button
                    onClick={() => setStep(2)}
                    className="w-full h-12 rounded-xl bg-[#0F766E] hover:bg-[#00504A] text-white text-[15px] font-semibold mt-2 cursor-pointer"
                  >
                    Xác nhận trước buổi & Bắt đầu dạy
                  </button>
                </div>
              </>
            )}

            {step === 2 && (
              <div className="bg-white border border-[#E2E8F0] rounded-xl p-4 flex flex-col gap-3">
                <h2 className="text-[15px] font-bold">Khung 90 phút chuẩn (Điều 3.2)</h2>
                <div className="flex flex-col gap-2">
                  {TIMELINE_90.map((t) => (
                    <div
                      key={t.range}
                      className="flex items-start gap-3 p-3 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0]"
                    >
                      <span className="px-2 py-0.5 rounded bg-[#F0FDFA] text-[#0F766E] text-[12px] font-bold tabular-nums shrink-0">
                        {t.range}
                      </span>
                      <span className="text-[14px] text-[#0F172A]">{t.title}</span>
                    </div>
                  ))}
                </div>
                <button
                  onClick={() => setStep(3)}
                  className="w-full h-12 rounded-xl bg-[#0F766E] hover:bg-[#00504A] text-white text-[15px] font-semibold mt-2 cursor-pointer"
                >
                  Chuyển sang Báo cáo sau buổi
                </button>
              </div>
            )}

            {step === 3 && (
              <div className="bg-white border border-[#E2E8F0] rounded-xl p-4 flex flex-col gap-3">
                <h2 className="text-[15px] font-bold">Báo cáo sau buổi & Check-out (Trong 30p)</h2>
                <label className="flex flex-col gap-1">
                  <span className="text-[13px] font-semibold">Sĩ số có mặt</span>
                  <input
                    type="number"
                    defaultValue={12}
                    className="h-11 px-3 rounded-lg border border-[#E2E8F0] tabular-nums"
                  />
                </label>
                <label className="flex flex-col gap-1">
                  <span className="text-[13px] font-semibold">Nhận xét nổi bật (1–2 ý)</span>
                  <textarea
                    rows={3}
                    placeholder="Các bé lắp ráp tập trung, hoàn thành chạy thử mô hình..."
                    className="p-3 rounded-lg border border-[#E2E8F0] text-[14px]"
                  />
                </label>
                <button
                  onClick={() => {
                    setNotice('Đã hoàn tất báo cáo & Check-out tủ sạc thiết bị thành công!');
                    setActiveSession(null);
                  }}
                  className="w-full h-12 rounded-xl bg-[#0F766E] hover:bg-[#00504A] text-white text-[15px] font-semibold cursor-pointer"
                >
                  Chụp tủ sạc & Nộp báo cáo kết thúc ca
                </button>
              </div>
            )}
          </>
        )}
      </main>
    </div>
  );
}
