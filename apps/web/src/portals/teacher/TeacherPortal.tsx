import { useEffect, useState } from 'react';
import type { AuthUser, PaginatedResponse } from '@tfa/shared';
import { apiFetch } from '../../lib/api';

interface MySession {
  _id: string;
  startTime: string;
  endTime: string;
  school: { name: string; address: string } | null;
  classRoom: { name: string; defaultRobotKitCount: number; defaultIpadCount: number } | null;
  lesson: { title: string } | null;
  pendingLeave: { _id: string; reason: string; hoursBeforeSession: number } | null;
}

export default function TeacherPortal({
  user,
  onLogout,
}: {
  user: AuthUser;
  onLogout: () => void;
}) {
  const [sessions, setSessions] = useState<MySession[]>([]);
  const [leaveSessionId, setLeaveSessionId] = useState<string | null>(null);
  const [reason, setReason] = useState('');
  const [notice, setNotice] = useState('');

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

  return (
    <div>
      <header className="topbar">
        <div>
          <strong>Cổng Giáo Viên ({user.role})</strong> · {user.fullName}
        </div>
        <button className="btn btn-outline" onClick={onLogout}>
          Đăng xuất
        </button>
      </header>

      <main className="container">
        {notice && <div className="info-banner">{notice}</div>}
        <h2 style={{ marginTop: 0 }}>Lịch dạy sắp tới của tôi</h2>

        {sessions.length === 0 ? (
          <div className="card">Hiện chưa có ca dạy nào trong tuần này.</div>
        ) : (
          sessions.map((s) => (
            <div key={s._id} className="session-card">
              <div className="section-head" style={{ marginBottom: 6 }}>
                <div>
                  <strong>
                    {s.school?.name} · {s.classRoom?.name}
                  </strong>
                  <div className="num" style={{ fontSize: 13, color: 'var(--muted)' }}>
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
                {s.pendingLeave ? (
                  <span className="badge badge-amber">Đã gửi xin nghỉ</span>
                ) : (
                  <button
                    className="btn btn-danger-outline"
                    onClick={() => setLeaveSessionId(s._id)}
                  >
                    Xin nghỉ ca
                  </button>
                )}
              </div>

              {s.lesson && (
                <div style={{ fontSize: 14, marginTop: 6 }}>
                  Mô hình buổi học: <strong>{s.lesson.title}</strong>
                </div>
              )}
              <div style={{ fontSize: 13, color: 'var(--muted)', marginTop: 4 }}>
                {s.school?.address} · Thiết bị chuẩn: {s.classRoom?.defaultRobotKitCount} Robot,{' '}
                {s.classRoom?.defaultIpadCount} iPad
              </div>

              {leaveSessionId === s._id && (
                <div style={{ marginTop: 12, paddingTop: 12, borderTop: '1px solid var(--border)' }}>
                  <div className="field">
                    <label>Lý do xin nghỉ ca</label>
                    <input
                      className="input"
                      placeholder="Nhập lý do rõ ràng (báo trước 24h theo Điều 2.3)..."
                      value={reason}
                      onChange={(e) => setReason(e.target.value)}
                    />
                  </div>
                  <div style={{ display: 'flex', gap: 8 }}>
                    <button className="btn btn-primary" onClick={() => submitLeave(s._id)}>
                      Gửi yêu cầu
                    </button>
                    <button className="btn btn-outline" onClick={() => setLeaveSessionId(null)}>
                      Hủy
                    </button>
                  </div>
                </div>
              )}
            </div>
          ))
        )}
      </main>
    </div>
  );
}
