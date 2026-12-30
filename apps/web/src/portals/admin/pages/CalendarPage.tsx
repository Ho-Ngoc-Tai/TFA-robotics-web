import { FormEvent, useMemo, useState } from 'react';
import { apiFetch } from '../../../lib/api';

export interface SchoolItem {
  _id: string;
  name: string;
  address: string;
  latitude: number;
  longitude: number;
  gpsRadiusMeters: number;
  contactName?: string;
}

export interface ClassItem {
  _id: string;
  name: string;
  defaultRobotKitCount: number;
  defaultIpadCount: number;
  school: { _id: string; name: string } | null;
}

export interface LessonItem {
  _id: string;
  subjectCode: string;
  levelName: string;
  lessonNo: number;
  title: string;
}

export interface TeacherItem {
  _id: string;
  fullName: string;
  phone: string;
  role: 'LEAD' | 'TA';
  teacherProfile?: {
    status: string;
    shadowingCompleted: boolean;
    mockTeachCompleted: boolean;
    homeArea?: string;
  };
}

export interface SessionItem {
  _id: string;
  startTime: string;
  endTime: string;
  status: string;
  school: { _id: string; name: string } | null;
  classRoom: { _id: string; name: string } | null;
  lesson: { title: string; subjectCode: string } | null;
  pendingLeave: {
    _id: string;
    teacherId: string;
    reason: string;
    hoursBeforeSession: number;
  } | null;
  assignments: {
    teacherId: string;
    role: 'LEAD' | 'TA' | 'STANDBY';
    isSubstitute: boolean;
    appliedBaseRateVnd: number;
    teacher: { fullName: string; phone: string } | null;
  }[];
}

interface SubstituteCandidate {
  teacherId: string;
  fullName: string;
  phone: string;
  role: string;
  homeArea: string | null;
  distanceKm: number | null;
  score: number;
  reasons: string[];
}

const WEEK_DAYS = ['Thứ 2', 'Thứ 3', 'Thứ 4', 'Thứ 5', 'Thứ 6', 'Thứ 7', 'Chủ nhật'];

function getStartOfWeek(ref: Date) {
  const d = new Date(ref);
  const day = d.getDay();
  const diff = day === 0 ? -6 : 1 - day;
  d.setDate(d.getDate() + diff);
  d.setHours(0, 0, 0, 0);
  return d;
}

function formatHourRange(startIso: string, endIso: string) {
  const fmt = (iso: string) =>
    new Date(iso).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
  return `${fmt(startIso)} – ${fmt(endIso)}`;
}

export function CalendarPage({
  sessions,
  schools,
  classes,
  lessons,
  teachers,
  onRefresh,
  onNotify,
}: {
  sessions: SessionItem[];
  schools: SchoolItem[];
  classes: ClassItem[];
  lessons: LessonItem[];
  teachers: TeacherItem[];
  onRefresh: () => Promise<void>;
  onNotify: (msg: string) => void;
}) {
  const [weekOffset, setWeekOffset] = useState(0);
  const [schoolFilter, setSchoolFilter] = useState<string>('ALL');
  const [showSunday, setShowSunday] = useState(false);
  const [selectedSession, setSelectedSession] = useState<SessionItem | null>(null);
  const [candidates, setCandidates] = useState<SubstituteCandidate[]>([]);
  const [loadingSub, setLoadingSub] = useState(false);

  // Form tạo ca mới
  const [showCreate, setShowCreate] = useState(false);
  const [newClassId, setNewClassId] = useState('');
  const [newLessonId, setNewLessonId] = useState('');
  const [newStartTime, setNewStartTime] = useState('');
  const [newLeadId, setNewLeadId] = useState('');
  const [newTaId, setNewTaId] = useState('');

  const weekStart = useMemo(() => {
    const base = getStartOfWeek(new Date());
    base.setDate(base.getDate() + weekOffset * 7);
    return base;
  }, [weekOffset]);

  const weekDates = useMemo(() => {
    const count = showSunday ? 7 : 6;
    return Array.from({ length: count }, (_, i) => {
      const d = new Date(weekStart);
      d.setDate(d.getDate() + i);
      return d;
    });
  }, [weekStart, showSunday]);

  const filteredSessions = useMemo(
    () => sessions.filter((s) => schoolFilter === 'ALL' || s.school?._id === schoolFilter),
    [sessions, schoolFilter],
  );

  async function selectSessionForPinning(session: SessionItem) {
    setSelectedSession(session);
    setLoadingSub(true);
    try {
      const leaving = session.assignments.find(
        (a) => a.teacherId === session.pendingLeave?.teacherId,
      );
      const role = leaving?.role === 'TA' ? 'TA' : 'LEAD';
      const data = await apiFetch<{ candidates: SubstituteCandidate[] }>(
        `/sessions/${session._id}/suggest-substitutes?role=${role}`,
      );
      setCandidates(data.candidates);
    } finally {
      setLoadingSub(false);
    }
  }

  async function handlePinSubstitute(c: SubstituteCandidate) {
    if (!selectedSession?.pendingLeave) return;
    const leaving = selectedSession.assignments.find(
      (a) => a.teacherId === selectedSession.pendingLeave?.teacherId,
    );
    const role = leaving?.role === 'TA' ? 'TA' : 'LEAD';

    await apiFetch(`/sessions/${selectedSession._id}/assign-substitute`, {
      method: 'POST',
      body: JSON.stringify({
        leaveRequestId: selectedSession.pendingLeave._id,
        substituteTeacherId: c.teacherId,
        role,
      }),
    });
    onNotify(`Đã ghim ${c.fullName} dạy thay vào ca ${selectedSession.school?.name}.`);
    setSelectedSession(null);
    setCandidates([]);
    await onRefresh();
  }

  async function handleCreateSession(e: FormEvent) {
    e.preventDefault();
    const assignments = [];
    if (newLeadId) assignments.push({ teacherId: newLeadId, role: 'LEAD' });
    if (newTaId) assignments.push({ teacherId: newTaId, role: 'TA' });
    try {
      await apiFetch('/sessions', {
        method: 'POST',
        body: JSON.stringify({
          classRoomId: newClassId,
          lessonId: newLessonId || undefined,
          startTime: new Date(newStartTime).toISOString(),
          assignments,
        }),
      });
      setShowCreate(false);
      onNotify('Đã tạo ca dạy 90 phút và lưu snapshot lương.');
      await onRefresh();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Không thể tạo ca dạy');
    }
  }

  const activeTeachers = teachers.filter((t) => t.teacherProfile?.status === 'ACTIVE');
  const pendingSessions = filteredSessions.filter((s) => s.pendingLeave);

  return (
    <div className="flex flex-col gap-5">
      {/* Header + Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-[22px] font-bold tracking-[-0.2px] text-[#0F172A]">
            Lịch & Xếp lớp (Calendar)
          </h1>
          <p className="text-[14px] text-[#475569] mt-0.5">
            Bấm trực tiếp vào ô ca dạy trên lịch tuần để mở bảng ghim giáo viên & dạy thay.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="inline-flex items-center bg-white border border-[#E2E8F0] rounded-lg p-1">
            <button
              onClick={() => setWeekOffset((w) => w - 1)}
              className="p-1.5 rounded hover:bg-[#F1F5F9] text-[#475569] cursor-pointer"
              title="Tuần trước"
            >
              <span className="material-symbols-outlined text-[18px]">chevron_left</span>
            </button>
            <span className="px-3 text-[14px] font-semibold tabular-nums text-[#0F172A]">
              {weekDates[0].toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit' })} –{' '}
              {weekDates[weekDates.length - 1].toLocaleDateString('vi-VN', {
                day: '2-digit',
                month: '2-digit',
              })}
            </span>
            <button
              onClick={() => setWeekOffset((w) => w + 1)}
              className="p-1.5 rounded hover:bg-[#F1F5F9] text-[#475569] cursor-pointer"
              title="Tuần sau"
            >
              <span className="material-symbols-outlined text-[18px]">chevron_right</span>
            </button>
          </div>

          <button
            onClick={() => setShowSunday((v) => !v)}
            className="h-10 px-3.5 rounded-lg bg-white border border-[#E2E8F0] hover:bg-[#F1F5F9] text-[13px] font-medium text-[#475569] cursor-pointer"
          >
            {showSunday ? 'Ẩn Chủ nhật' : '+ Hiện Chủ nhật'}
          </button>

          <button
            onClick={() => setShowCreate((v) => !v)}
            className="h-10 px-4 rounded-lg bg-[#0F766E] hover:bg-[#00504A] text-white text-[14px] font-semibold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <span className="material-symbols-outlined text-[18px]">add</span>
            <span>Tạo ca 90p</span>
          </button>
        </div>
      </div>

      {/* Bộ lọc trường + cảnh báo nhanh ca cần dạy thay */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => setSchoolFilter('ALL')}
            className={`px-3.5 py-1.5 rounded-full text-[13px] font-medium border transition-colors cursor-pointer ${
              schoolFilter === 'ALL'
                ? 'bg-[#0F766E] text-white border-[#0F766E]'
                : 'bg-white text-[#475569] border-[#E2E8F0] hover:bg-[#F1F5F9]'
            }`}
          >
            Tất cả trường ({schools.length})
          </button>
          {schools.map((sc) => (
            <button
              key={sc._id}
              onClick={() => setSchoolFilter(sc._id)}
              className={`px-3.5 py-1.5 rounded-full text-[13px] font-medium border transition-colors cursor-pointer ${
                schoolFilter === sc._id
                  ? 'bg-[#0F766E] text-white border-[#0F766E]'
                  : 'bg-white text-[#475569] border-[#E2E8F0] hover:bg-[#F1F5F9]'
              }`}
            >
              {sc.name}
            </button>
          ))}
        </div>

        {pendingSessions.length > 0 && (
          <button
            onClick={() => selectSessionForPinning(pendingSessions[0])}
            className="px-3.5 py-1.5 rounded-full bg-[#FFFBEB] border border-amber-300 text-[#92400E] text-[13px] font-semibold inline-flex items-center gap-1.5 hover:bg-amber-100 cursor-pointer"
          >
            <span className="material-symbols-outlined text-[16px]">warning</span>
            <span>Có {pendingSessions.length} ca cần dạy thay — Xử lý ngay</span>
          </button>
        )}
      </div>

      {/* Form tạo ca mới */}
      {showCreate && (
        <form
          onSubmit={handleCreateSession}
          className="bg-white border border-[#E2E8F0] rounded-xl p-5 grid grid-cols-1 md:grid-cols-3 gap-4"
        >
          <label className="flex flex-col gap-1.5">
            <span className="text-[13px] font-semibold">Lớp học</span>
            <select
              className="h-10 px-3 rounded-lg border border-[#E2E8F0] text-[14px]"
              value={newClassId}
              onChange={(e) => setNewClassId(e.target.value)}
              required
            >
              <option value="">-- Chọn lớp --</option>
              {classes.map((c) => (
                <option key={c._id} value={c._id}>
                  {c.school?.name} · {c.name}
                </option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1.5">
            <span className="text-[13px] font-semibold">Mô hình / Giáo trình</span>
            <select
              className="h-10 px-3 rounded-lg border border-[#E2E8F0] text-[14px]"
              value={newLessonId}
              onChange={(e) => setNewLessonId(e.target.value)}
            >
              <option value="">-- Chọn bài học --</option>
              {lessons.map((l) => (
                <option key={l._id} value={l._id}>
                  {l.subjectCode} {l.levelName} · {l.title}
                </option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1.5">
            <span className="text-[13px] font-semibold">Giờ bắt đầu (tự tính 90p)</span>
            <input
              type="datetime-local"
              className="h-10 px-3 rounded-lg border border-[#E2E8F0] text-[14px] tabular-nums"
              value={newStartTime}
              onChange={(e) => setNewStartTime(e.target.value)}
              required
            />
          </label>
          <label className="flex flex-col gap-1.5">
            <span className="text-[13px] font-semibold">Ghim Lead (Chính thức)</span>
            <select
              className="h-10 px-3 rounded-lg border border-[#E2E8F0] text-[14px]"
              value={newLeadId}
              onChange={(e) => setNewLeadId(e.target.value)}
              required
            >
              <option value="">-- Chọn Lead --</option>
              {activeTeachers
                .filter((t) => t.role === 'LEAD')
                .map((t) => (
                  <option key={t._id} value={t._id}>
                    {t.fullName}
                  </option>
                ))}
            </select>
          </label>
          <label className="flex flex-col gap-1.5">
            <span className="text-[13px] font-semibold">Ghim Trợ giảng TA</span>
            <select
              className="h-10 px-3 rounded-lg border border-[#E2E8F0] text-[14px]"
              value={newTaId}
              onChange={(e) => setNewTaId(e.target.value)}
            >
              <option value="">-- Chọn TA --</option>
              {activeTeachers.map((t) => (
                <option key={t._id} value={t._id}>
                  {t.fullName} ({t.role})
                </option>
              ))}
            </select>
          </label>
          <div className="flex items-end gap-2">
            <button
              type="submit"
              className="h-10 px-4 rounded-lg bg-[#0F766E] hover:bg-[#00504A] text-white text-[14px] font-semibold cursor-pointer"
            >
              Lưu vào lịch
            </button>
            <button
              type="button"
              onClick={() => setShowCreate(false)}
              className="h-10 px-4 rounded-lg border border-[#E2E8F0] text-[14px] font-medium cursor-pointer"
            >
              Hủy
            </button>
          </div>
        </form>
      )}

      {/* Full-width Weekly Calendar Grid (không bị bóp nhỏ cột) */}
      <div className="bg-white border border-[#E2E8F0] rounded-xl overflow-x-auto">
        <div
          className={`grid divide-x divide-[#E2E8F0] ${
            showSunday ? 'grid-cols-7 min-w-[1260px]' : 'grid-cols-6 min-w-[1080px]'
          }`}
        >
          {weekDates.map((date, idx) => {
            const dayStr = date.toDateString();
            const isToday = dayStr === new Date().toDateString();
            const daySessions = filteredSessions.filter(
              (s) => new Date(s.startTime).toDateString() === dayStr,
            );

            return (
              <div key={dayStr} className="min-h-[520px] flex flex-col">
                <div
                  className={`px-4 py-3 border-b border-[#E2E8F0] flex items-center justify-between ${
                    isToday ? 'bg-[#F0FDFA]' : 'bg-[#F8FAFC]'
                  }`}
                >
                  <span className="text-[13px] font-semibold text-[#475569]">{WEEK_DAYS[idx]}</span>
                  <span
                    className={`text-[15px] font-bold tabular-nums px-2 py-0.5 rounded-md ${
                      isToday ? 'bg-[#0F766E] text-white' : 'text-[#0F172A]'
                    }`}
                  >
                    {date.getDate()}/{date.getMonth() + 1}
                  </span>
                </div>

                <div className="p-2.5 flex flex-col gap-3 flex-1">
                  {daySessions.length === 0 ? (
                    <div className="text-[13px] text-[#94A3B8] text-center py-10">Trống</div>
                  ) : (
                    daySessions.map((s) => {
                      const isSelected = selectedSession?._id === s._id;
                      const needsSub = Boolean(s.pendingLeave);
                      return (
                        <button
                          key={s._id}
                          onClick={() => selectSessionForPinning(s)}
                          className={`w-full text-left p-3.5 rounded-xl border transition-all cursor-pointer ${
                            needsSub
                              ? 'bg-[#FFFBEB] border-amber-300 hover:border-amber-500'
                              : 'bg-white border-[#E2E8F0] hover:border-[#0F766E] hover:shadow-sm'
                          } ${isSelected ? 'ring-2 ring-[#0F766E]' : ''}`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[12px] font-bold tabular-nums text-[#0F766E]">
                              {formatHourRange(s.startTime, s.endTime)}
                            </span>
                            {needsSub && (
                              <span className="px-2 py-0.5 rounded-full bg-amber-100 text-[#92400E] text-[11px] font-semibold whitespace-nowrap">
                                Cần thay
                              </span>
                            )}
                          </div>

                          <div className="text-[14px] font-bold text-[#0F172A] mt-1.5 leading-snug">
                            {s.school?.name}
                          </div>
                          <div className="text-[13px] text-[#475569] mt-0.5">
                            {s.classRoom?.name}
                            {s.lesson ? ` · ${s.lesson.subjectCode}` : ''}
                          </div>

                          {/* Ghim trực tiếp tên đầy đủ GV trong ô lịch */}
                          <div className="mt-3 flex flex-col gap-1.5">
                            {s.assignments.map((a) => (
                              <div
                                key={a.teacherId}
                                className="flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[#F1F5F9] text-[12px] text-[#0F172A]"
                              >
                                <span className="font-bold text-[#0F766E] shrink-0">
                                  {a.role === 'LEAD' ? 'Lead' : 'TA'}:
                                </span>
                                <span className="font-medium truncate">
                                  {a.teacher?.fullName ?? 'GV'}
                                </span>
                              </div>
                            ))}
                          </div>
                        </button>
                      );
                    })
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Slide-over Drawer: Ghim giáo viên trực tiếp & Đề xuất dạy thay */}
      {selectedSession && (
        <div className="fixed inset-0 z-40 flex justify-end bg-slate-900/25">
          <div className="w-full max-w-[420px] bg-white h-full shadow-2xl border-l border-[#E2E8F0] p-6 flex flex-col gap-4 overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-[#E2E8F0]">
              <div>
                <h2 className="text-[18px] font-bold text-[#0F172A]">Ghim giáo viên trực tiếp</h2>
                <p className="text-[13px] text-[#475569]">
                  Đề xuất tự động theo Standby · Khoảng cách · Lịch trống
                </p>
              </div>
              <button
                onClick={() => setSelectedSession(null)}
                className="p-2 rounded-lg hover:bg-[#F1F5F9] text-[#475569] cursor-pointer"
                aria-label="Đóng"
              >
                <span className="material-symbols-outlined text-[20px]">close</span>
              </button>
            </div>

            <div className="p-4 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0]">
              <div className="text-[15px] font-bold text-[#0F172A]">
                {selectedSession.school?.name} · {selectedSession.classRoom?.name}
              </div>
              <div className="text-[13px] text-[#475569] tabular-nums mt-1">
                {new Date(selectedSession.startTime).toLocaleDateString('vi-VN', {
                  weekday: 'long',
                  day: '2-digit',
                  month: '2-digit',
                })}{' '}
                · {formatHourRange(selectedSession.startTime, selectedSession.endTime)}
              </div>
              {selectedSession.pendingLeave && (
                <div className="mt-3 p-3 rounded-lg bg-[#FFFBEB] border border-amber-200 text-[13px] text-[#92400E]">
                  <strong>
                    Xin nghỉ ({selectedSession.pendingLeave.hoursBeforeSession}h trước ca):
                  </strong>{' '}
                  {selectedSession.pendingLeave.reason}
                </div>
              )}
            </div>

            {loadingSub ? (
              <div className="text-[14px] text-[#64748B] py-6 text-center">
                Đang lọc giáo viên trống lịch...
              </div>
            ) : candidates.length === 0 ? (
              <div className="text-[14px] text-[#64748B] py-6 text-center">
                Không có giáo viên trống lịch khung giờ này.
              </div>
            ) : (
              <div className="flex flex-col gap-3">
                {candidates.map((c) => (
                  <div
                    key={c.teacherId}
                    className="p-4 rounded-xl border border-[#E2E8F0] hover:border-[#0F766E] transition-colors flex flex-col gap-2.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="text-[15px] font-bold text-[#0F172A]">{c.fullName}</div>
                        <div className="text-[13px] text-[#475569] tabular-nums">
                          {c.role} · {c.phone}
                        </div>
                      </div>
                      <span className="px-2.5 py-1 rounded-full bg-[#F0FDFA] text-[#0F766E] text-[12px] font-bold tabular-nums">
                        {c.score} điểm
                      </span>
                    </div>

                    <div className="flex flex-wrap gap-1.5">
                      {c.reasons.map((r) => (
                        <span
                          key={r}
                          className="px-2.5 py-0.5 rounded-md bg-[#ECFDF5] text-[#065F46] text-[12px] font-medium"
                        >
                          {r}
                        </span>
                      ))}
                    </div>

                    {selectedSession.pendingLeave && (
                      <button
                        onClick={() => handlePinSubstitute(c)}
                        className="w-full h-10 rounded-lg bg-[#0F766E] hover:bg-[#00504A] text-white text-[14px] font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <span className="material-symbols-outlined text-[18px]">push_pin</span>
                        <span>Ghim {c.fullName} dạy thay</span>
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
