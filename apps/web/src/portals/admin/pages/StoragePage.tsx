import { useState } from 'react';
import type { SchoolItem } from './CalendarPage';

interface MediaItem {
  id: string;
  schoolName: string;
  className: string;
  type: 'TIMEMARK' | 'VIDEO' | 'EQUIPMENT';
  title: string;
  teacher: string;
  timestamp: string;
  gpsStatus: string;
  sizeLabel: string;
  expiresInDays: number | null;
  approvedForParent: boolean;
  pinnedForever: boolean;
  note?: string;
}

const INITIAL_MEDIA: MediaItem[] = [
  {
    id: 'm1',
    schoolName: 'Mầm non Hoa Mai',
    className: 'Lớp Chồi 2',
    type: 'TIMEMARK',
    title: 'Check-in đầu giờ (Timemark)',
    teacher: 'Nguyễn Minh Anh',
    timestamp: '08:12 · 30/12/2026',
    gpsStatus: 'Đúng vị trí (35m)',
    sizeLabel: '240 KB',
    expiresInDays: 58,
    approvedForParent: false,
    pinnedForever: false,
  },
  {
    id: 'm2',
    schoolName: 'Mầm non Hoa Mai',
    className: 'Lớp Chồi 2',
    type: 'VIDEO',
    title: 'Video 0:15 · Bé chạy thử EasyBot',
    teacher: 'Nguyễn Minh Anh',
    timestamp: '09:42 · 30/12/2026',
    gpsStatus: '720p · Đã nén',
    sizeLabel: '6.4 MB',
    expiresInDays: null,
    approvedForParent: true,
    pinnedForever: true,
  },
  {
    id: 'm3',
    schoolName: 'Mầm non Sao Sáng',
    className: 'Lớp Lá 1',
    type: 'EQUIPMENT',
    title: 'Minh chứng lỗi cảm biến IR bộ #04',
    teacher: 'Lê Thu Hà',
    timestamp: '16:05 · 29/12/2026',
    gpsStatus: 'Cảnh báo thiết bị',
    sizeLabel: '310 KB',
    expiresInDays: 59,
    approvedForParent: false,
    pinnedForever: true,
    note: 'Cảm biến IR bị lỏng dây sau giờ lắp ráp, đã báo Quản trị C.',
  },
];

export function StoragePage({ schools }: { schools: SchoolItem[] }) {
  const [items, setItems] = useState<MediaItem[]>(INITIAL_MEDIA);
  const [filterType, setFilterType] = useState<'ALL' | MediaItem['type']>('ALL');

  const visible = items.filter((i) => filterType === 'ALL' || i.type === filterType);

  function toggleApprove(id: string) {
    setItems((prev) =>
      prev.map((m) =>
        m.id === id
          ? {
              ...m,
              approvedForParent: !m.approvedForParent,
              pinnedForever: !m.approvedForParent ? true : m.pinnedForever,
              expiresInDays: !m.approvedForParent ? null : 60,
            }
          : m,
      ),
    );
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-[22px] font-bold tracking-[-0.2px] text-[#0F172A]">
            Lưu trữ Media & Thiết bị
          </h1>
          <p className="text-[14px] text-[#475569] mt-0.5">
            Quản lý ảnh Timemark, video ngắn riêng tư (Signed URL) và duyệt hiển thị cho Phụ huynh
            theo Điều 4.
          </p>
        </div>
      </div>

      {/* Thanh trạng thái dung lượng Cloudflare R2 */}
      <div className="bg-white border border-[#E2E8F0] rounded-xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex-1">
          <div className="flex items-center justify-between text-[14px] mb-2">
            <span className="font-semibold text-[#0F172A]">
              Cloudflare R2 Private Bucket ({schools.length} trường đang hoạt động)
            </span>
            <span className="font-bold tabular-nums text-[#0F766E]">4.2 GB / 10 GB miễn phí</span>
          </div>
          <div className="w-full h-2.5 rounded-full bg-[#F1F5F9] overflow-hidden">
            <div className="h-full w-[42%] rounded-full bg-[#0F766E]" />
          </div>
          <p className="text-[12px] text-[#64748B] mt-2">
            Tự động dọn dẹp (Lifecycle): Ảnh/video minh chứng vận hành tự xóa sau 60 ngày. Ảnh đã
            duyệt cho Phụ huynh hoặc được ghim sẽ lưu dài hạn.
          </p>
        </div>
      </div>

      {/* Bộ lọc loại */}
      <div className="flex flex-wrap gap-2">
        {[
          { id: 'ALL', label: 'Tất cả' },
          { id: 'TIMEMARK', label: 'Ảnh Timemark GPS' },
          { id: 'VIDEO', label: 'Video ngắn (15s)' },
          { id: 'EQUIPMENT', label: 'Minh chứng Thiết bị' },
        ].map((f) => (
          <button
            key={f.id}
            onClick={() => setFilterType(f.id as 'ALL' | MediaItem['type'])}
            className={`px-3.5 py-1.5 rounded-full text-[13px] font-medium border cursor-pointer ${
              filterType === f.id
                ? 'bg-[#0F766E] text-white border-[#0F766E]'
                : 'bg-white text-[#475569] border-[#E2E8F0] hover:bg-[#F1F5F9]'
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {/* Gallery Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {visible.map((m) => (
          <div
            key={m.id}
            className={`bg-white rounded-xl border p-4 flex flex-col justify-between gap-3 ${
              m.type === 'EQUIPMENT' ? 'border-amber-300 bg-[#FFFDF7]' : 'border-[#E2E8F0]'
            }`}
          >
            <div>
              {/* Khung preview tối giản */}
              <div className="h-36 rounded-lg bg-[#F1F5F9] border border-[#E2E8F0] flex flex-col items-center justify-center relative overflow-hidden">
                <span className="material-symbols-outlined text-[36px] text-[#64748B]">
                  {m.type === 'VIDEO'
                    ? 'play_circle'
                    : m.type === 'EQUIPMENT'
                      ? 'build_circle'
                      : 'photo_camera'}
                </span>
                <span className="text-[12px] text-[#475569] mt-1 tabular-nums">{m.timestamp}</span>
                <span
                  className={`absolute top-2 right-2 px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                    m.approvedForParent
                      ? 'bg-[#ECFDF5] text-[#065F46]'
                      : m.type === 'EQUIPMENT'
                        ? 'bg-[#FFFBEB] text-[#92400E]'
                        : 'bg-white/90 text-[#475569]'
                  }`}
                >
                  {m.approvedForParent ? 'Phụ huynh xem được' : 'Nội bộ'}
                </span>
              </div>

              <div className="mt-3">
                <div className="text-[14px] font-bold text-[#0F172A]">{m.title}</div>
                <div className="text-[13px] text-[#475569] mt-0.5">
                  {m.schoolName} · {m.className}
                </div>
                <div className="text-[12px] text-[#64748B] mt-1 tabular-nums">
                  GV: {m.teacher} · {m.gpsStatus} · {m.sizeLabel}
                </div>
                {m.note && (
                  <p className="text-[12px] text-[#92400E] bg-[#FFFBEB] rounded-md p-2 mt-2">
                    {m.note}
                  </p>
                )}
              </div>
            </div>

            <div className="pt-3 border-t border-[#E2E8F0] flex items-center justify-between gap-2">
              <span className="text-[12px] text-[#64748B] tabular-nums">
                {m.expiresInDays ? `Tự xóa sau ${m.expiresInDays} ngày` : 'Lưu dài hạn'}
              </span>
              {m.type !== 'EQUIPMENT' && (
                <button
                  onClick={() => toggleApprove(m.id)}
                  className={`px-3 py-1.5 rounded-lg text-[12px] font-semibold cursor-pointer ${
                    m.approvedForParent
                      ? 'bg-[#F1F5F9] text-[#475569] hover:bg-slate-200'
                      : 'bg-[#0F766E] text-white hover:bg-[#00504A]'
                  }`}
                >
                  {m.approvedForParent ? 'Thu hồi duyệt' : 'Duyệt cho Phụ huynh'}
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
