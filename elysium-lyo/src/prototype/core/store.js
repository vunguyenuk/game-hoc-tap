// Lưu/đọc dữ liệu trong trình duyệt một cách an toàn.
// (Ở chế độ ẩn danh hoặc bị chặn, localStorage có thể báo lỗi — khi đó game vẫn chạy bình thường.)

const PREFIX = 'elysium-lyo.';

export function load(key, fallback = null) {
  try {
    const raw = localStorage.getItem(PREFIX + key);
    return raw === null ? fallback : JSON.parse(raw);
  } catch {
    return fallback;
  }
}

export function save(key, value) {
  try {
    localStorage.setItem(PREFIX + key, JSON.stringify(value));
  } catch {
    /* bỏ qua */
  }
}

/** Bộ phát sự kiện nhỏ: on('tên', hàm) / emit('tên', dữ liệu) */
export class Emitter {
  constructor() { this.handlers = {}; }
  on(name, fn) { (this.handlers[name] ||= []).push(fn); return () => this.off(name, fn); }
  off(name, fn) { const list = this.handlers[name]; if (list) this.handlers[name] = list.filter((f) => f !== fn); }
  emit(name, data) { (this.handlers[name] || []).forEach((fn) => fn(data)); }
}
