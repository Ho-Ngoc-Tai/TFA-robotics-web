export async function apiFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`/api/v1${path}`, {
    ...init,
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      ...(init?.headers ?? {}),
    },
  });

  if (!res.ok) {
    const body = await res.json().catch(() => null);
    const msg =
      (Array.isArray(body?.message) ? body.message[0] : body?.message) ??
      'Có lỗi xảy ra, vui lòng thử lại';
    throw new Error(msg);
  }

  return res.json() as Promise<T>;
}
