import { FormEvent, useState } from 'react';
import type { AuthUser } from '@tfa/shared';
import { apiFetch } from '../lib/api';
import { BrandLogo } from '../components/BrandLogo';

interface LoginPageProps {
  onSuccess: (user: AuthUser) => void;
}

export function LoginPage({ onSuccess }: LoginPageProps) {
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [remember, setRemember] = useState(true);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const data = await apiFetch<{ user: AuthUser }>('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ phone: phone.replace(/\s+/g, ''), password }),
      });
      onSuccess(data.user);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Đăng nhập thất bại');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen grid grid-cols-1 lg:grid-cols-12 bg-[#F8FAFC] text-[#0F172A]">
      {/* Cột trái: Form đăng nhập */}
      <main className="lg:col-span-6 bg-white flex flex-col justify-between px-6 py-8 sm:px-10 lg:px-12">
        <header className="w-full max-w-md mx-auto flex items-center gap-3">
          <BrandLogo size={40} />
          <div className="flex flex-col">
            <span className="text-[20px] font-semibold leading-none tracking-[-0.2px] text-[#0F172A]">
              TFA Robotics
            </span>
            <span className="text-[13px] text-[#475569] mt-1">
              Quản trị lớp học · Giáo viên · Phụ huynh
            </span>
          </div>
        </header>

        <section className="w-full max-w-md mx-auto py-8 flex flex-col gap-6">
          <div className="flex flex-col gap-1.5">
            <h1 className="text-[24px] font-bold leading-8 tracking-[-0.3px] text-[#0F172A]">
              Đăng nhập hệ thống
            </h1>
            <p className="text-[14px] leading-5 text-[#475569]">
              Sử dụng số điện thoại đã đăng ký để truy cập cổng thông tin học tập và quản lý lớp
              học.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            <label className="flex flex-col gap-1.5 w-full">
              <span className="text-[14px] font-medium text-[#0F172A]">Số điện thoại</span>
              <input
                type="tel"
                inputMode="tel"
                autoComplete="tel"
                placeholder="0900 000 001"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                required
                className="w-full h-11 px-4 rounded-lg bg-white border border-[#E2E8F0] text-[#0F172A] placeholder:text-[#64748B] text-[15px] tabular-nums focus:outline-none focus:border-[#0F766E] focus:ring-1 focus:ring-[#0F766E] transition-colors"
              />
            </label>

            <label className="flex flex-col gap-1.5 w-full">
              <span className="text-[14px] font-medium text-[#0F172A]">Mật khẩu</span>
              <div className="relative flex items-center w-full">
                <input
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  placeholder="Nhập mật khẩu"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  className="w-full h-11 pl-4 pr-11 rounded-lg bg-white border border-[#E2E8F0] text-[#0F172A] placeholder:text-[#64748B] text-[15px] focus:outline-none focus:border-[#0F766E] focus:ring-1 focus:ring-[#0F766E] transition-colors"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                  className="absolute right-2 inline-flex items-center justify-center w-8 h-8 rounded-md text-[#475569] hover:text-[#0F172A] hover:bg-[#F8FAFC] transition-colors"
                >
                  <span className="material-symbols-outlined text-[20px]">
                    {showPassword ? 'visibility_off' : 'visibility'}
                  </span>
                </button>
              </div>
            </label>

            <div className="flex items-center justify-between pt-1">
              <label className="inline-flex items-center gap-2 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={remember}
                  onChange={(e) => setRemember(e.target.checked)}
                  className="w-4 h-4 rounded border-[#E2E8F0] accent-[#0F766E] cursor-pointer"
                />
                <span className="text-[14px] text-[#0F172A]">Ghi nhớ đăng nhập</span>
              </label>
            </div>

            {error && (
              <p role="alert" className="text-[13px] font-medium text-[#BA1A1A] bg-red-50 border border-red-200 rounded-lg px-3 py-2">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full h-11 px-6 rounded-lg bg-[#0F766E] hover:bg-[#00504A] disabled:opacity-60 text-white text-[15px] font-semibold transition-colors cursor-pointer"
            >
              {loading ? 'Đang đăng nhập...' : 'Đăng nhập'}
            </button>
          </form>
        </section>

        <footer className="w-full max-w-md mx-auto pt-4 border-t border-[#E2E8F0]">
          <p className="text-[13px] text-[#475569]">
            Cần cấp tài khoản hoặc đặt lại mật khẩu? Liên hệ đội ngũ Quản trị viên TFA Bình Dương
            (Telegram).
          </p>
        </footer>
      </main>

      {/* Cột phải: Sơ đồ mô-đun Robotics hình học chuẩn Stitch */}
      <aside className="hidden lg:flex lg:col-span-6 bg-[#F8FAFC] border-l border-[#E2E8F0] flex-col justify-between p-10 overflow-hidden">
        <div className="flex items-center justify-between">
          <span className="text-[14px] font-medium text-[#475569]">
            TFA Bình Dương · Cổng Học viện
          </span>
          <span className="text-[13px] text-[#64748B]">Phiên bản 2026</span>
        </div>

        <div className="flex items-center justify-center py-6">
          <svg
            className="w-full max-w-md h-auto"
            viewBox="0 0 420 360"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            <g stroke="#E2E8F0" strokeWidth="1">
              <line x1="30" y1="60" x2="390" y2="60" strokeDasharray="4 4" />
              <line x1="30" y1="180" x2="390" y2="180" strokeDasharray="4 4" />
              <line x1="30" y1="300" x2="390" y2="300" strokeDasharray="4 4" />
              <line x1="90" y1="20" x2="90" y2="340" strokeDasharray="4 4" />
              <line x1="210" y1="20" x2="210" y2="340" strokeDasharray="4 4" />
              <line x1="330" y1="20" x2="330" y2="340" strokeDasharray="4 4" />
            </g>
            <g stroke="#0F766E" strokeWidth="1.5" strokeLinecap="round">
              <path d="M138 110 H174" />
              <path d="M246 110 H282" />
              <path d="M210 146 V194" />
              <path d="M138 242 H174" />
              <path d="M246 242 H282" />
            </g>
            <g>
              <rect x="66" y="74" width="72" height="72" rx="12" fill="#FFFFFF" stroke="#E2E8F0" strokeWidth="1.25" />
              <circle cx="102" cy="110" r="14" stroke="#0F766E" strokeWidth="1.75" />
              <circle cx="102" cy="110" r="4" fill="#0F766E" />

              <rect x="174" y="74" width="72" height="72" rx="12" fill="#0F766E" />
              <rect x="192" y="96" width="36" height="28" rx="6" stroke="#FFFFFF" strokeWidth="1.75" />
              <circle cx="203" cy="110" r="2.5" fill="#FFFFFF" />
              <circle cx="217" cy="110" r="2.5" fill="#FFFFFF" />
              <line x1="210" y1="96" x2="210" y2="88" stroke="#FFFFFF" strokeWidth="1.75" strokeLinecap="round" />

              <rect x="282" y="74" width="72" height="72" rx="12" fill="#FFFFFF" stroke="#E2E8F0" strokeWidth="1.25" />
              <rect x="304" y="96" width="28" height="28" rx="6" stroke="#0F172A" strokeWidth="1.5" />
              <circle cx="318" cy="110" r="5" fill="#0F766E" />

              <rect x="66" y="206" width="72" height="72" rx="12" fill="#FFFFFF" stroke="#E2E8F0" strokeWidth="1.25" />
              <path d="M88 234 H116 M88 244 H110 M88 254 H104" stroke="#475569" strokeWidth="2" strokeLinecap="round" />

              <rect x="174" y="206" width="72" height="72" rx="12" fill="#FFFFFF" stroke="#E2E8F0" strokeWidth="1.25" />
              <rect x="194" y="226" width="12" height="12" rx="3" fill="#0F766E" />
              <rect x="214" y="226" width="12" height="12" rx="3" stroke="#E2E8F0" strokeWidth="1.5" />
              <rect x="194" y="246" width="32" height="12" rx="3" stroke="#475569" strokeWidth="1.5" />

              <rect x="282" y="206" width="72" height="72" rx="12" fill="#FFFFFF" stroke="#E2E8F0" strokeWidth="1.25" />
              <path d="M304 252 L314 240 L322 246 L332 232" stroke="#0F766E" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
              <circle cx="332" cy="232" r="3" fill="#0F766E" />
            </g>
            <g fill="#0F766E">
              <circle cx="156" cy="110" r="3" />
              <circle cx="264" cy="110" r="3" />
              <circle cx="210" cy="170" r="3" />
              <circle cx="156" cy="242" r="3" />
              <circle cx="264" cy="242" r="3" />
            </g>
          </svg>
        </div>

        <div className="bg-white border border-[#E2E8F0] rounded-xl p-6 flex flex-col gap-1.5">
          <h2 className="text-[18px] font-semibold text-[#0F172A]">
            Nền tảng Robotics & STEM Mầm non
          </h2>
          <p className="text-[14px] text-[#475569] leading-relaxed">
            Xếp lớp trực quan, chấm công Timemark + GPS minh bạch, tự động đề xuất dạy thay và lưu
            trữ nhật ký học tập riêng tư cho phụ huynh.
          </p>
        </div>
      </aside>
    </div>
  );
}
