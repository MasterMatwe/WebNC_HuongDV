import Link from 'next/link';
import { AnStayMark } from '@/components/ui/brand-logo';

export function Footer() {
  return (
    <footer className="border-t border-stone-200/80 bg-white">
      <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-8 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div className="flex items-center gap-3">
          <AnStayMark className="h-9 w-9 shrink-0" />
          <div>
            <p className="text-sm font-extrabold tracking-tight">
              <span className="text-[#1f4d3a]">An</span>
              <span className="text-[#d96b43]">Stay</span>
            </p>
            <p className="text-xs italic text-stone-500">
              &ldquo;Đi xa để trở về, dừng chân nơi cảm giác như ở nhà.&rdquo;
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-5 text-xs font-medium text-stone-500">
          <Link href="/explore" className="hover:text-[#1f4d3a]">
            Khám phá Homestay
          </Link>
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
