import { useState } from 'react';
import type { AuthUser } from '@tfa/shared';
import { BrandLogo } from '../../components/BrandLogo';

export default function ParentPortal({
  user,
  onLogout,
}: {
  user: AuthUser;
  onLogout: () => void;
}) {
  const [tab, setTab] = useState<'diary' | 'schedule' | 'account'>('diary');

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#0F172A] pb-20">
      <header className="bg-white border-b border-[#E2E8F0] px-4 py-3 sticky top-0 z-20">
        <div className="max-w-lg mx-auto flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <BrandLogo size={32} />
            <div className="min-w-0">
              <div className="text-[15px] font-bold truncate">Bé Minh Khôi (Bi)</div>
              <div className="text-[12px] text-[#475569] truncate">
                Mầm non Hoa Mai · Lớp Chồi 2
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
        {tab === 'diary' && (
          <>
            {/* Tiến độ tháng */}
            <div className="bg-[#0F766E] text-white rounded-2xl p-5 flex items-center justify-between gap-4">
              <div>
                <div className="text-[12px] text-teal-100 font-medium">Tiến độ Tháng 12/2026</div>
                <div className="text-[20px] font-bold mt-0.5 tabular-nums">Có mặt 4 / 4 buổi</div>
                <div className="text-[13px] text-teal-100 mt-1">
                  Giáo trình hiện tại: ROBO KIT · Step 1
                </div>
              </div>
              <div className="w-12 h-12 rounded-xl bg-white/15 flex items-center justify-center shrink-0">
                <span className="material-symbols-outlined text-[28px]">smart_toy</span>
              </div>
            </div>

            {/* Thẻ Nhật ký buổi học chuẩn Stitch */}
            <article className="bg-white border border-[#E2E8F0] rounded-2xl p-5 flex flex-col gap-4">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <div className="text-[15px] font-bold">Thứ 4, 30/12/2026</div>
                  <div className="text-[13px] text-[#475569] tabular-nums">08:30 – 10:00 (90 phút)</div>
                </div>
                <span className="px-3 py-1 rounded-full bg-[#ECFDF5] text-[#065F46] text-[12px] font-semibold">
                  Bé có mặt
                </span>
              </div>

              <div className="p-3.5 rounded-xl bg-[#F0FDFA] border border-teal-200 flex items-center gap-3">
                <span className="material-symbols-outlined text-[24px] text-[#0F766E]">
                  precision_manufacturing
                </span>
                <div>
                  <div className="text-[12px] font-medium text-[#0F766E]">Mô hình hôm nay</div>
                  <div className="text-[14px] font-bold text-[#0F172A]">
                    EasyBot — Bài 2 · ROBO KIT Step 1
                  </div>
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0]">
                <div className="text-[12px] font-semibold text-[#475569] mb-1">
                  Nhận xét của cô Nguyễn Minh Anh
                </div>
                <p className="text-[14px] text-[#0F172A] leading-relaxed m-0">
                  Hôm nay Bi lắp ráp rất tập trung cùng bạn, tự nối được động cơ và hào hứng khi
                  chạy thử robot thành công.
                </p>
              </div>

              <div>
                <div className="text-[13px] font-semibold text-[#0F172A] mb-2">
                  Khoảnh khắc buổi học
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <div className="aspect-square rounded-xl bg-[#F1F5F9] border border-[#E2E8F0] flex flex-col items-center justify-center text-[#64748B]">
                    <span className="material-symbols-outlined text-[26px]">image</span>
                    <span className="text-[11px] mt-1">Ảnh lớp</span>
                  </div>
                  <div className="aspect-square rounded-xl bg-[#F1F5F9] border border-[#E2E8F0] flex flex-col items-center justify-center text-[#64748B]">
                    <span className="material-symbols-outlined text-[26px]">smart_toy</span>
                    <span className="text-[11px] mt-1">Sản phẩm</span>
                  </div>
                  <div className="aspect-square rounded-xl bg-[#0F172A] text-white flex flex-col items-center justify-center">
                    <span className="material-symbols-outlined text-[28px]">play_circle</span>
                    <span className="text-[11px] mt-1 tabular-nums">Video 0:15</span>
                  </div>
                </div>
                <div className="mt-2.5 flex items-center gap-1.5 text-[12px] text-[#64748B]">
                  <span className="material-symbols-outlined text-[15px] text-[#0F766E]">lock</span>
                  <span>Ảnh & video được bảo mật riêng tư và kiểm duyệt bởi TFA Robotics</span>
                </div>
              </div>
            </article>
          </>
        )}

        {tab === 'schedule' && (
          <div className="bg-white border border-[#E2E8F0] rounded-2xl p-5">
            <h2 className="text-[16px] font-bold mb-2">Lịch học cố định của bé</h2>
            <p className="text-[14px] text-[#475569]">
              Thứ 4 hàng tuần · 08:30 – 10:00 tại Mầm non Hoa Mai (Lớp Chồi 2).
            </p>
          </div>
        )}

        {tab === 'account' && (
          <div className="bg-white border border-[#E2E8F0] rounded-2xl p-5 flex flex-col gap-2">
            <h2 className="text-[16px] font-bold">Thông tin Phụ huynh</h2>
            <div className="text-[14px] text-[#475569]">Họ tên: {user.fullName}</div>
            <div className="text-[14px] text-[#475569] tabular-nums">SĐT: {user.phone}</div>
          </div>
        )}
      </main>

      {/* Bottom Nav 3 tabs */}
      <nav className="fixed bottom-0 inset-x-0 bg-white border-t border-[#E2E8F0] px-4 py-2">
        <div className="max-w-lg mx-auto grid grid-cols-3 gap-2">
          {[
            { id: 'diary', label: 'Nhật ký học', icon: 'auto_stories' },
            { id: 'schedule', label: 'Lịch học', icon: 'calendar_month' },
            { id: 'account', label: 'Tài khoản', icon: 'person' },
          ].map((item) => (
            <button
              key={item.id}
              onClick={() => setTab(item.id as 'diary' | 'schedule' | 'account')}
              className={`flex flex-col items-center py-1 rounded-lg text-[12px] font-semibold cursor-pointer ${
                tab === item.id ? 'text-[#0F766E]' : 'text-[#64748B]'
              }`}
            >
              <span className="material-symbols-outlined text-[22px]">{item.icon}</span>
              <span>{item.label}</span>
            </button>
          ))}
        </div>
      </nav>
    </div>
  );
}
