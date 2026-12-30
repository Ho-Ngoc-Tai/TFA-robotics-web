import { useEffect, useState } from 'react';
import type { AuthUser, PaginatedResponse } from '@tfa/shared';
import { apiFetch } from '../../lib/api';
import { BrandLogo } from '../../components/BrandLogo';
import { CalendarPage, type SessionItem, type SchoolItem, type ClassItem, type LessonItem, type TeacherItem } from './pages/CalendarPage';
import { PayrollPage, type PayrollRule } from './pages/PayrollPage';
import { StoragePage } from './pages/StoragePage';
import { DirectoryPage } from './pages/DirectoryPage';

type AdminNav = 'calendar' | 'directory' | 'storage' | 'payroll';

export default function AdminPortal({ user, onLogout }: { user: AuthUser; onLogout: () => void }) {
  const [nav, setNav] = useState<AdminNav>('calendar');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [sessions, setSessions] = useState<SessionItem[]>([]);
  const [schools, setSchools] = useState<SchoolItem[]>([]);
  const [classes, setClasses] = useState<ClassItem[]>([]);
  const [lessons, setLessons] = useState<LessonItem[]>([]);
  const [teachers, setTeachers] = useState<TeacherItem[]>([]);
  const [rule, setRule] = useState<PayrollRule | null>(null);
  const [toast, setToast] = useState('');

  async function loadAll() {
    const [sesRes, schRes, clsRes, lesRes, teaRes, ruleRes] = await Promise.all([
      apiFetch<PaginatedResponse<SessionItem>>('/sessions?limit=40'),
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
  }

  useEffect(() => {
    void loadAll();
  }, []);

  function notify(msg: string) {
    setToast(msg);
    window.setTimeout(() => setToast(''), 4500);
  }

  const pendingLeaves = sessions.filter((s) => s.pendingLeave).length;

  const navItems: { id: AdminNav; label: string; icon: string; badge?: number }[] = [
    { id: 'calendar', label: 'Lịch & Xếp lớp', icon: 'calendar_month', badge: pendingLeaves },
    { id: 'directory', label: 'Trường & Giáo viên', icon: 'school' },
    { id: 'storage', label: 'Lưu trữ & Thiết bị', icon: 'perm_media' },
    { id: 'payroll', label: 'Bảng công & Lương', icon: 'payments' },
  ];

  return (
    <div className="min-h-screen flex bg-[#F8FAFC] text-[#0F172A]">
      {/* Sidebar Desktop */}
      <aside className="hidden lg:flex lg:flex-col w-[240px] bg-white border-r border-[#E2E8F0] shrink-0">
        <div className="px-5 py-5 border-b border-[#E2E8F0] flex items-center gap-3">
          <BrandLogo size={36} />
          <div className="min-w-0">
            <div className="text-[16px] font-bold leading-tight truncate">TFA Robotics</div>
            <div className="text-[12px] text-[#475569] truncate">TFA Bình Dương</div>
          </div>
        </div>

        <nav className="flex-1 p-3 flex flex-col gap-1">
          {navItems.map((item) => {
            const active = nav === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setNav(item.id)}
                className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-[14px] font-medium transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#F0FDFA] text-[#0F766E] font-semibold'
                    : 'text-[#475569] hover:bg-[#F8FAFC] hover:text-[#0F172A]'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <span className="material-symbols-outlined text-[20px]">{item.icon}</span>
                  <span>{item.label}</span>
                </span>
                {item.badge ? (
                  <span className="px-2 py-0.5 text-[12px] font-semibold rounded-full bg-[#FFFBEB] text-[#B45309] tabular-nums">
                    {item.badge}
                  </span>
                ) : null}
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-[#E2E8F0]">
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <div className="text-[14px] font-semibold truncate">{user.fullName}</div>
              <div className="text-[12px] text-[#64748B]">Quản trị viên</div>
            </div>
            <button
              onClick={onLogout}
              title="Đăng xuất"
              className="p-2 rounded-lg text-[#475569] hover:text-[#0F172A] hover:bg-[#F1F5F9] cursor-pointer"
            >
              <span className="material-symbols-outlined text-[20px]">logout</span>
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Mobile Top Bar */}
        <header className="lg:hidden bg-white border-b border-[#E2E8F0] px-4 py-3 flex items-center justify-between sticky top-0 z-20">
          <div className="flex items-center gap-2.5">
            <BrandLogo size={32} />
            <span className="font-bold text-[15px]">TFA Robotics</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setMobileMenuOpen((v) => !v)}
              className="p-2 rounded-lg border border-[#E2E8F0] text-[#0F172A]"
              aria-label="Mở menu"
            >
              <span className="material-symbols-outlined text-[20px]">
                {mobileMenuOpen ? 'close' : 'menu'}
              </span>
            </button>
            <button
              onClick={onLogout}
              className="p-2 rounded-lg border border-[#E2E8F0] text-[#475569]"
              aria-label="Đăng xuất"
            >
              <span className="material-symbols-outlined text-[20px]">logout</span>
            </button>
          </div>
        </header>

        {mobileMenuOpen && (
          <div className="lg:hidden bg-white border-b border-[#E2E8F0] px-3 py-2 flex flex-wrap gap-1.5">
            {navItems.map((item) => (
              <button
                key={item.id}
                onClick={() => {
                  setNav(item.id);
                  setMobileMenuOpen(false);
                }}
                className={`px-3 py-2 rounded-lg text-[13px] font-medium flex items-center gap-1.5 ${
                  nav === item.id ? 'bg-[#F0FDFA] text-[#0F766E] font-semibold' : 'text-[#475569]'
                }`}
              >
                <span className="material-symbols-outlined text-[18px]">{item.icon}</span>
                {item.label}
              </button>
            ))}
          </div>
        )}

        {toast && (
          <div className="mx-4 lg:mx-6 mt-4 px-4 py-3 rounded-lg bg-[#ECFDF5] border border-emerald-200 text-[#065F46] text-[14px] font-medium flex items-center gap-2">
            <span className="material-symbols-outlined text-[18px]">check_circle</span>
            <span>{toast}</span>
          </div>
        )}

        <main className="flex-1 p-4 lg:p-6 w-full mx-auto">
          {nav === 'calendar' && (
            <CalendarPage
              sessions={sessions}
              schools={schools}
              classes={classes}
              lessons={lessons}
              teachers={teachers}
              onRefresh={loadAll}
              onNotify={notify}
            />
          )}
          {nav === 'directory' && (
            <DirectoryPage
              schools={schools}
              classes={classes}
              teachers={teachers}
              onRefresh={loadAll}
              onNotify={notify}
            />
          )}
          {nav === 'storage' && <StoragePage schools={schools} />}
          {nav === 'payroll' && (
            <PayrollPage
              teachers={teachers}
              sessions={sessions}
              rule={rule}
              onRuleUpdated={(r) => {
                setRule(r);
                notify('Đã lưu quy tắc lương/phạt mới (giữ nguyên snapshot ca cũ).');
              }}
            />
          )}
        </main>
      </div>
    </div>
  );
}
