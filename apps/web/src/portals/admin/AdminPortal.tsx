import { FormEvent, useEffect, useState } from 'react';
import type { AuthUser, PaginatedResponse } from '@tfa/shared';
import { apiFetch } from '../../lib/api';

type AdminTab = 'schedule' | 'schools' | 'teachers' | 'rules';

interface SchoolItem {
  _id: string;
  name: string;
  address: string;
  latitude: number;
  longitude: number;
  gpsRadiusMeters: number;
  contactName?: string;
}

interface ClassItem {
  _id: string;
  name: string;
  defaultRobotKitCount: number;
  defaultIpadCount: number;
  school: { _id: string; name: string } | null;
}

interface LessonItem {
  _id: string;
  subjectCode: string;
  levelName: string;
  lessonNo: number;
  title: string;
}

interface TeacherItem {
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

interface SessionItem {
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

interface PayrollRule {
  leadBaseRateVnd: number;
  taBaseRateVnd: number;
  standbyAllowanceVnd: number;
  lateThresholdMinutes: number;
  latePenaltyMode: 'FIXED_AMOUNT' | 'PERCENT_OF_SHIFT';
  latePenaltyValue: number;
  absentPenaltyMode: 'FIXED_AMOUNT' | 'PERCENT_OF_SHIFT';
  absentPenaltyValue: number;
}

function formatDateTime(iso: string) {
  const d = new Date(iso);
  return d.toLocaleString('vi-VN', {
    weekday: 'short',
    day: '2-digit',
    month: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export default function AdminPortal({ user, onLogout }: { user: AuthUser; onLogout: () => void }) {
  const [tab, setTab] = useState<AdminTab>('schedule');
  const [sessions, setSessions] = useState<SessionItem[]>([]);
  const [schools, setSchools] = useState<SchoolItem[]>([]);
  const [classes, setClasses] = useState<ClassItem[]>([]);
  const [lessons, setLessons] = useState<LessonItem[]>([]);
  const [teachers, setTeachers] = useState<TeacherItem[]>([]);
  const [rule, setRule] = useState<PayrollRule | null>(null);
  const [notice, setNotice] = useState('');

  // Đề xuất dạy thay
  const [selectedSession, setSelectedSession] = useState<SessionItem | null>(null);
  const [candidates, setCandidates] = useState<SubstituteCandidate[]>([]);
  const [loadingSub, setLoadingSub] = useState(false);

  // Form tạo ca dạy mới
  const [showNewSession, setShowNewSession] = useState(false);
  const [newClassId, setNewClassId] = useState('');
  const [newLessonId, setNewLessonId] = useState('');
  const [newStartTime, setNewStartTime] = useState('');
  const [newLeadId, setNewLeadId] = useState('');
  const [newTaId, setNewTaId] = useState('');

  async function loadAll() {
    const [sesRes, schRes, clsRes, lesRes, teaRes, ruleRes] = await Promise.all([
      apiFetch<PaginatedResponse<SessionItem>>('/sessions?limit=30'),
      apiFetch<PaginatedResponse<SchoolItem>>('/schools?limit=50'),
      apiFetch<PaginatedResponse<ClassItem>>('/schools/classes?limit=50'),
      apiFetch<PaginatedResponse<LessonItem>>('/schools/lessons?limit=50'),
      apiFetch<PaginatedResponse<TeacherItem>>('/teachers?limit=50'),
      apiFetch<PayrollRule>('/payroll-rules'),
    ]);
    setSessions(sesRes.items);
    setSchools(schRes.items);
    setClasses(clsRes.items);
    setLessons(lesRes.items);
    setTeachers(teaRes.items);
    setRule(ruleRes);

    const pending = sesRes.items.find((s) => s.pendingLeave);
    if (pending) {
      void openSuggestions(pending);
    }
  }

  useEffect(() => {
    void loadAll();
  }, []);

  async function openSuggestions(session: SessionItem) {
    setSelectedSession(session);
    setLoadingSub(true);
    try {
      const leavingAssignment = session.assignments.find(
        (a) => a.teacherId === session.pendingLeave?.teacherId,
      );
      const role = leavingAssignment?.role === 'TA' ? 'TA' : 'LEAD';
      const data = await apiFetch<{ candidates: SubstituteCandidate[] }>(
        `/sessions/${session._id}/suggest-substitutes?role=${role}`,
      );
      setCandidates(data.candidates);
    } finally {
      setLoadingSub(false);
    }
  }

  async function confirmSubstitute(candidate: SubstituteCandidate) {
    if (!selectedSession?.pendingLeave) return;
    const leavingAssignment = selectedSession.assignments.find(
      (a) => a.teacherId === selectedSession.pendingLeave?.teacherId,
    );
    const role = leavingAssignment?.role === 'TA' ? 'TA' : 'LEAD';

    await apiFetch(`/sessions/${selectedSession._id}/assign-substitute`, {
      method: 'POST',
      body: JSON.stringify({
        leaveRequestId: selectedSession.pendingLeave._id,
        substituteTeacherId: candidate.teacherId,
        role,
      }),
    });
    setNotice(`Đã phân công ${candidate.fullName} dạy thay thành công.`);
    setSelectedSession(null);
    setCandidates([]);
    await loadAll();
  }

  async function createSession(e: FormEvent) {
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
      setShowNewSession(false);
      setNotice('Đã tạo ca dạy 90 phút và lưu snapshot mức lương.');
      await loadAll();
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'Tạo ca dạy thất bại');
    }
  }

  async function approveTeacherActive(teacherId: string) {
    await apiFetch(`/teachers/${teacherId}/lifecycle`, {
      method: 'PATCH',
      body: JSON.stringify({
        status: 'ACTIVE',
        shadowingCompleted: true,
        mockTeachCompleted: true,
      }),
    });
    setNotice('Đã chuyển giáo viên sang trạng thái Chính thức (đủ điều kiện xếp lớp).');
    await loadAll();
  }

  async function saveRules() {
    if (!rule) return;
    const updated = await apiFetch<PayrollRule>('/payroll-rules', {
      method: 'PUT',
      body: JSON.stringify({
        leadBaseRateVnd: Number(rule.leadBaseRateVnd),
        taBaseRateVnd: Number(rule.taBaseRateVnd),
        standbyAllowanceVnd: Number(rule.standbyAllowanceVnd),
        lateThresholdMinutes: Number(rule.lateThresholdMinutes),
        latePenaltyMode: rule.latePenaltyMode,
        latePenaltyValue: Number(rule.latePenaltyValue),
      }),
    });
    setRule(updated);
    setNotice('Đã lưu quy tắc lương/phạt mới (chỉ áp dụng cho ca mới).');
  }

  const pendingLeaveCount = sessions.filter((s) => s.pendingLeave).length;
  const activeTeachers = teachers.filter((t) => t.teacherProfile?.status === 'ACTIVE');

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-title">TFA Robotics</div>
          <div className="brand-sub">Chi nhánh Bình Dương</div>
        </div>

        <button
          className={`nav-btn ${tab === 'schedule' ? 'active' : ''}`}
          onClick={() => setTab('schedule')}
        >
          <span>Xếp lớp & Dạy thay</span>
          {pendingLeaveCount > 0 && <span className="badge badge-amber num">{pendingLeaveCount}</span>}
        </button>
        <button
          className={`nav-btn ${tab === 'schools' ? 'active' : ''}`}
          onClick={() => setTab('schools')}
        >
          <span>Trường & Lớp học</span>
        </button>
        <button
          className={`nav-btn ${tab === 'teachers' ? 'active' : ''}`}
          onClick={() => setTab('teachers')}
        >
          <span>Giáo viên ({teachers.length})</span>
        </button>
        <button
          className={`nav-btn ${tab === 'rules' ? 'active' : ''}`}
          onClick={() => setTab('rules')}
        >
          <span>Cài đặt Lương & Phạt</span>
        </button>
      </aside>

      <div className="main-area">
        <header className="topbar">
          <div>
            <strong>{user.fullName}</strong> · <span style={{ color: 'var(--muted)' }}>Quản trị viên</span>
          </div>
          <button className="btn btn-outline" onClick={onLogout}>
            Đăng xuất
          </button>
        </header>

        <main className="page-content">
          {notice && <div className="info-banner">{notice}</div>}

          {tab === 'schedule' && (
            <>
              <div className="section-head">
                <h2>Xếp lớp (Field lớp) & Điều phối Dạy thay</h2>
                <button className="btn btn-primary" onClick={() => setShowNewSession((v) => !v)}>
                  {showNewSession ? 'Đóng form' : '+ Tạo ca dạy 90 phút'}
                </button>
              </div>

              {showNewSession && (
                <form className="card" style={{ marginBottom: 20 }} onSubmit={createSession}>
                  <h3 style={{ marginTop: 0 }}>Tạo ca dạy mới</h3>
                  <div className="grid-2">
                    <div className="field">
                      <label>Lớp học</label>
                      <select
                        className="input"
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
                    </div>
                    <div className="field">
                      <label>Giáo trình / Mô hình</label>
                      <select
                        className="input"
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
                    </div>
                    <div className="field">
                      <label>Giờ bắt đầu (tự tính 90 phút)</label>
                      <input
                        className="input num"
                        type="datetime-local"
                        value={newStartTime}
                        onChange={(e) => setNewStartTime(e.target.value)}
                        required
                      />
                    </div>
                    <div className="field">
                      <label>Giáo viên Lead (chỉ GV Chính thức)</label>
                      <select
                        className="input"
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
                    </div>
                    <div className="field">
                      <label>Trợ giảng TA (tùy chọn)</label>
                      <select
                        className="input"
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
                    </div>
                  </div>
                  <button className="btn btn-primary" type="submit">
                    Lưu lịch & Chốt phân công
                  </button>
                </form>
              )}

              <div className="split-layout">
                <div>
                  {sessions.map((s) => (
                    <div
                      key={s._id}
                      className={`session-card ${s.pendingLeave ? 'has-leave' : ''}`}
                    >
                      <div className="section-head" style={{ marginBottom: 8 }}>
                        <div>
                          <strong>
                            {s.school?.name} · {s.classRoom?.name}
                          </strong>
                          <div className="num" style={{ fontSize: 13, color: 'var(--muted)' }}>
                            {formatDateTime(s.startTime)} (90 phút)
                            {s.lesson ? ` · ${s.lesson.title}` : ''}
                          </div>
                        </div>
                        {s.pendingLeave ? (
                          <span className="badge badge-amber">Cần dạy thay</span>
                        ) : (
                          <span className="badge badge-green">Đủ GV</span>
                        )}
                      </div>

                      <div className="tag-list">
                        {s.assignments.map((a) => (
                          <span key={a.teacherId} className="badge badge-slate">
                            {a.role}: {a.teacher?.fullName ?? 'GV'}
                            {a.isSubstitute ? ' (Dạy thay)' : ''}
                          </span>
                        ))}
                      </div>

                      {s.pendingLeave && (
                        <div
                          style={{
                            marginTop: 12,
                            paddingTop: 10,
                            borderTop: '1px solid #fde68a',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            gap: 10,
                            flexWrap: 'wrap',
                          }}
                        >
                          <div style={{ fontSize: 13, color: 'var(--amber-text)' }}>
                            Xin nghỉ ({s.pendingLeave.hoursBeforeSession}h trước giờ):{' '}
                            {s.pendingLeave.reason}
                          </div>
                          <button className="btn btn-primary" onClick={() => openSuggestions(s)}>
                            Xem đề xuất dạy thay
                          </button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>

                <div className="card">
                  <h3 style={{ marginTop: 0, fontSize: 16 }}>Đề xuất người dạy thay (Rule-based)</h3>
                  {!selectedSession ? (
                    <p style={{ color: 'var(--muted)', fontSize: 14 }}>
                      Chọn một ca đang cần dạy thay bên trái để xem danh sách giáo viên trống lịch
                      phù hợp nhất.
                    </p>
                  ) : loadingSub ? (
                    <p style={{ color: 'var(--muted)' }}>Đang lọc lịch trống...</p>
                  ) : candidates.length === 0 ? (
                    <p style={{ color: 'var(--muted)' }}>Không có giáo viên nào trống lịch khung giờ này.</p>
                  ) : (
                    <div>
                      <p style={{ fontSize: 13, color: 'var(--muted)', marginTop: 0 }}>
                        Ca: <strong>{selectedSession.school?.name}</strong> ·{' '}
                        {formatDateTime(selectedSession.startTime)}
                      </p>
                      {candidates.map((c) => (
                        <div
                          key={c.teacherId}
                          style={{
                            border: '1px solid var(--border)',
                            borderRadius: 10,
                            padding: 12,
                            marginBottom: 10,
                          }}
                        >
                          <div
                            style={{
                              display: 'flex',
                              justifyContent: 'space-between',
                              alignItems: 'center',
                              gap: 8,
                            }}
                          >
                            <div>
                              <strong>{c.fullName}</strong>{' '}
                              <span className="badge badge-slate">{c.role}</span>
                            </div>
                            <span className="badge badge-teal num">{c.score} điểm</span>
                          </div>
                          <div className="tag-list">
                            {c.reasons.map((r) => (
                              <span key={r} className="badge badge-green">
                                {r}
                              </span>
                            ))}
                          </div>
                          {selectedSession.pendingLeave && (
                            <button
                              className="btn btn-primary"
                              style={{ marginTop: 10, width: '100%' }}
                              onClick={() => confirmSubstitute(c)}
                            >
                              Chốt {c.fullName} dạy thay
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </>
          )}

          {tab === 'schools' && (
            <div className="card">
              <div className="section-head">
                <h2>Trường mẫu giáo & Lớp học</h2>
              </div>
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Trường mẫu giáo</th>
                      <th>Địa chỉ</th>
                      <th>Tọa độ GPS & Bán kính</th>
                      <th>Liên hệ</th>
                    </tr>
                  </thead>
                  <tbody>
                    {schools.map((sc) => (
                      <tr key={sc._id}>
                        <td>
                          <strong>{sc.name}</strong>
                        </td>
                        <td>{sc.address}</td>
                        <td className="num">
                          {sc.latitude}, {sc.longitude} ({sc.gpsRadiusMeters}m)
                        </td>
                        <td>{sc.contactName ?? '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {tab === 'teachers' && (
            <div className="card">
              <div className="section-head">
                <h2>Danh sách Giáo viên & Trạng thái đào tạo (Điều 6)</h2>
              </div>
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Họ tên</th>
                      <th>Vai trò</th>
                      <th>Khu vực</th>
                      <th>Đào tạo</th>
                      <th>Trạng thái</th>
                      <th>Thao tác</th>
                    </tr>
                  </thead>
                  <tbody>
                    {teachers.map((t) => {
                      const isActive = t.teacherProfile?.status === 'ACTIVE';
                      return (
                        <tr key={t._id}>
                          <td>
                            <strong>{t.fullName}</strong>
                            <div className="num" style={{ fontSize: 13, color: 'var(--muted)' }}>
                              {t.phone}
                            </div>
                          </td>
                          <td>
                            <span className="badge badge-slate">{t.role}</span>
                          </td>
                          <td>{t.teacherProfile?.homeArea ?? '—'}</td>
                          <td style={{ fontSize: 13 }}>
                            Shadowing: {t.teacherProfile?.shadowingCompleted ? 'Đạt' : 'Chưa'} ·
                            Mock: {t.teacherProfile?.mockTeachCompleted ? 'Đạt' : 'Chưa'}
                          </td>
                          <td>
                            <span className={`badge ${isActive ? 'badge-green' : 'badge-amber'}`}>
                              {isActive ? 'Chính thức' : t.teacherProfile?.status ?? 'Thử việc'}
                            </span>
                          </td>
                          <td>
                            {!isActive && (
                              <button
                                className="btn btn-outline"
                                onClick={() => approveTeacherActive(t._id)}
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
          )}

          {tab === 'rules' && rule && (
            <div className="card">
              <div className="section-head">
                <h2>Cấu hình Lương & Phạt động</h2>
              </div>
              <div className="grid-2">
                <div className="field">
                  <label>Lương Lead / ca 90 phút (đ)</label>
                  <input
                    className="input num"
                    type="number"
                    value={rule.leadBaseRateVnd}
                    onChange={(e) => setRule({ ...rule, leadBaseRateVnd: Number(e.target.value) })}
                  />
                </div>
                <div className="field">
                  <label>Lương TA / ca 90 phút (đ)</label>
                  <input
                    className="input num"
                    type="number"
                    value={rule.taBaseRateVnd}
                    onChange={(e) => setRule({ ...rule, taBaseRateVnd: Number(e.target.value) })}
                  />
                </div>
                <div className="field">
                  <label>Phụ cấp Standby / ca (đ)</label>
                  <input
                    className="input num"
                    type="number"
                    value={rule.standbyAllowanceVnd}
                    onChange={(e) =>
                      setRule({ ...rule, standbyAllowanceVnd: Number(e.target.value) })
                    }
                  />
                </div>
                <div className="field">
                  <label>Ngưỡng tính đi muộn (phút)</label>
                  <input
                    className="input num"
                    type="number"
                    value={rule.lateThresholdMinutes}
                    onChange={(e) =>
                      setRule({ ...rule, lateThresholdMinutes: Number(e.target.value) })
                    }
                  />
                </div>
                <div className="field">
                  <label>Kiểu phạt đi muộn</label>
                  <select
                    className="input"
                    value={rule.latePenaltyMode}
                    onChange={(e) =>
                      setRule({
                        ...rule,
                        latePenaltyMode: e.target.value as PayrollRule['latePenaltyMode'],
                      })
                    }
                  >
                    <option value="FIXED_AMOUNT">Số tiền cố định (đ)</option>
                    <option value="PERCENT_OF_SHIFT">Theo % lương ca (%)</option>
                  </select>
                </div>
                <div className="field">
                  <label>Mức phạt đi muộn</label>
                  <input
                    className="input num"
                    type="number"
                    value={rule.latePenaltyValue}
                    onChange={(e) => setRule({ ...rule, latePenaltyValue: Number(e.target.value) })}
                  />
                </div>
              </div>
              <button className="btn btn-primary" onClick={saveRules}>
                Lưu cấu hình mới
              </button>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
