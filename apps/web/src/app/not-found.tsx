import Link from 'next/link';
import { Compass, Home } from 'lucide-react';

export default function NotFoundPage() {
  return (
    <div className="mx-auto flex min-h-[60vh] max-w-xl flex-col items-center justify-center px-4 text-center">
      <p className="text-6xl font-extrabold text-[#1f4d3a]">404</p>
      <h1 className="mt-3 text-2xl font-bold text-stone-900">
        Không tìm thấy trang bạn yêu cầu
      </h1>
      <p className="mt-2 text-sm text-stone-500">
        Đường dẫn có thể đã thay đổi hoặc homestay này không còn hoạt động.
      </p>
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 rounded-full bg-[#1f4d3a] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#173b2c]"
        >
          <Home className="h-4 w-4" />
          Về trang chủ
        </Link>
        <Link
          href="/explore"
          className="inline-flex items-center gap-1.5 rounded-full border border-stone-200 bg-white px-5 py-2.5 text-sm font-semibold text-stone-700 hover:bg-stone-50"
        >
          <Compass className="h-4 w-4" />
          Khám phá Homestay
        </Link>
      </div>
    </div>
  );
}
