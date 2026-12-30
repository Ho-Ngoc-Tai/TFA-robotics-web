import type { AuthUser } from '@tfa/shared';

export default function ParentPortal({
  user,
  onLogout,
}: {
  user: AuthUser;
  onLogout: () => void;
}) {
  return (
    <div>
      <header className="header">
        <div>
          <strong>Cổng Phụ Huynh</strong> · {user.fullName}
        </div>
        <button className="btn btn-outline" onClick={onLogout}>
          Đăng xuất
        </button>
      </header>

      <main className="container">
        <div className="card">
          <h2 style={{ marginTop: 0 }}>Nhật ký học Robotics của bé</h2>
          <p style={{ color: 'var(--muted)' }}>
            Cổng Phụ huynh được tách độc lập (chỉ xem lịch học, điểm danh và ảnh/video đã được
            Quản trị duyệt).
          </p>
        </div>
      </main>
    </div>
  );
}
