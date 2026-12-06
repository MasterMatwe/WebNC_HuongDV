import { Home } from 'lucide-react';
import Link from 'next/link';

export function Footer() {
  return (
    <footer className="border-t border-stone-200/80 bg-white">
      <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-8 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div className="flex items-center gap-2.5">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#1f4d3a] text-white">
            <Home className="h-4 w-4" />
          </span>
          <div>
            <p className="text-sm font-bold text-stone-800">AnStay</p>
            <p className="text-xs italic text-stone-500">
              &ldquo;Đi xa để trở về, dừng chân nơi cảm giác như ở nhà.&rdquo;
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-5 text-xs font-medium text-stone-500">
          <Link href="/login" className="hover:text-[#1f4d3a]">
            Đăng nhập
          </Link>
          <Link href="/register" className="hover:text-[#1f4d3a]">
            Tạo tài khoản
          </Link>
          <Link href="/dashboard" className="hover:text-[#1f4d3a]">
            Bảng điều khiển
          </Link>
        </div>
      </div>
    </footer>
  );
}
