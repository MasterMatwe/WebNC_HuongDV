import React from 'react';
import { ShieldCheck, Sparkles, Trees } from 'lucide-react';

interface AuthShellProps {
  title: string;
  subtitle: string;
  children: React.ReactNode;
}

export function AuthShell({ title, subtitle, children }: AuthShellProps) {
  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-12">
      <div className="grid overflow-hidden rounded-3xl border border-stone-200/90 bg-white shadow-xl shadow-stone-200/50 lg:grid-cols-12">
        {/* Left hospitality inspiration panel */}
        <div className="relative hidden flex-col justify-between bg-gradient-to-br from-[#1f4d3a] via-[#265f47] to-[#163628] p-10 text-white lg:col-span-5 lg:flex">
          <div className="absolute inset-0 opacity-15 pointer-events-none">
            <div className="absolute -top-16 -right-16 h-64 w-64 rounded-full bg-[#e8a87c] blur-3xl" />
            <div className="absolute bottom-8 -left-16 h-56 w-56 rounded-full bg-emerald-300 blur-3xl" />
          </div>

          <div className="relative z-10">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-medium text-emerald-100 backdrop-blur-xs">
              <Trees className="h-3.5 w-3.5" />
              Không gian nghỉ dưỡng thân thiện
            </span>
            <h2 className="mt-5 text-2xl font-bold leading-snug tracking-tight">
              Mỗi chuyến đi đều bắt đầu từ một nơi ở ấm cúng.
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-emerald-100/85">
              Đặt homestay dễ dàng cho kỳ nghỉ của bạn, hoặc quản lý phòng, lịch
              trống và doanh thu chuyên nghiệp ngay trên cùng một nền tảng.
            </p>
          </div>

          <div className="relative z-10 space-y-3">
            <div className="rounded-2xl bg-white/10 p-4 backdrop-blur-xs border border-white/10">
              <div className="flex items-start gap-3">
                <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-emerald-300" />
                <div>
                  <p className="text-sm font-semibold">Xác thực an toàn &amp; linh hoạt</p>
                  <p className="mt-0.5 text-xs text-emerald-100/80">
                    Hỗ trợ tên đăng nhập + mật khẩu mã hóa và đăng nhập nhanh qua
                    Google hoặc Facebook.
                  </p>
                </div>
              </div>
            </div>
            <div className="rounded-2xl bg-white/10 p-4 backdrop-blur-xs border border-white/10">
              <div className="flex items-start gap-3">
                <Sparkles className="mt-0.5 h-5 w-5 shrink-0 text-[#f3b68e]" />
                <div>
                  <p className="text-sm font-semibold">Trải nghiệm nghỉ dưỡng trọn vẹn</p>
                  <p className="mt-0.5 text-xs text-emerald-100/80">
                    Tìm phòng theo lịch trống thực tế, trò chuyện trực tiếp cùng
                    chủ nhà và lưu giữ những kỳ nghỉ đáng nhớ.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Right form panel */}
        <div className="p-6 sm:p-10 lg:col-span-7">
          <div className="mb-6">
            <h1 className="text-2xl font-bold tracking-tight text-stone-900">
              {title}
            </h1>
            <p className="mt-1.5 text-sm text-stone-500">{subtitle}</p>
          </div>
          {children}
        </div>
      </div>
    </div>
  );
}
