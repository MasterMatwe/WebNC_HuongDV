import Link from 'next/link';
import {
  ArrowRight,
  Building2,
  CheckCircle2,
  Map as MapIcon,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { ApiSuccessResponse, HomestaySearchResponse } from '@homestay/shared-types';
import { HeroSearchBar } from '@/components/homestay/hero-search-bar';
import { HomestayCard } from '@/components/homestay/homestay-card';
import { callGateway } from '@/lib/bff-client';

const POPULAR_DESTINATIONS = [
  { city: 'Đà Lạt', vibe: 'Rừng thông & săn mây', accent: 'from-emerald-800 to-teal-700' },
  { city: 'Hội An', vibe: 'Phố cổ & biệt thự sông', accent: 'from-amber-700 to-orange-600' },
  { city: 'Sa Pa', vibe: 'Ruộng bậc thang Tây Bắc', accent: 'from-slate-700 to-sky-700' },
  { city: 'Phú Quốc', vibe: 'Bungalow sát bãi biển', accent: 'from-cyan-700 to-teal-600' },
  { city: 'Ninh Bình', vibe: 'Farmstay giữa núi đá', accent: 'from-lime-800 to-emerald-700' },
  { city: 'Đà Nẵng', vibe: 'Biển Mỹ Khê & Workation', accent: 'from-blue-800 to-sky-600' },
];

export const dynamic = 'force-dynamic';

export default async function HomePage() {
  const featuredResult = await callGateway<
    ApiSuccessResponse<HomestaySearchResponse>
  >('/api/v1/search/homestays?sortBy=popular');
  const featuredResponseValid =
    featuredResult.ok &&
    Array.isArray(featuredResult.body?.data?.items);
  const featuredHomestays = featuredResponseValid
    ? featuredResult.body.data.items.slice(0, 4)
    : [];

  return (
    <div>
      {/* Hero Section */}
      <section className="relative overflow-hidden border-b border-stone-200/70 bg-gradient-to-b from-[#f3efe8] to-[#faf8f5]">
        <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-20">
          <div className="mx-auto max-w-3xl text-center">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#1f4d3a]/20 bg-white px-3.5 py-1.5 text-xs font-semibold text-[#1f4d3a] shadow-xs">
              <Sparkles className="h-3.5 w-3.5 text-[#d96b43]" />
              Chạm vào bình yên trên mọi hành trình nghỉ dưỡng
            </span>

            <h1 className="mt-5 text-3xl font-extrabold tracking-tight text-stone-900 sm:text-5xl sm:leading-tight">
              Tìm chốn nghỉ chân ấm cúng,{' '}
              <span className="text-[#1f4d3a]">quản lý homestay</span> thật nhẹ
              nhàng
            </h1>

            <p className="mx-auto mt-4 max-w-2xl text-base leading-relaxed text-stone-600 sm:text-lg">
              Tìm kiếm homestay theo lịch trống thực tế, đặt phòng minh bạch giá
              cả hoặc quản lý danh sách phòng và đơn đặt chuyên nghiệp trên cùng
              một nền tảng.
            </p>

            <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
              <Link
                href="/explore"
                className="inline-flex items-center gap-2 rounded-full bg-[#1f4d3a] px-6 py-3 text-sm font-semibold text-white shadow-md shadow-[#1f4d3a]/20 transition-all hover:bg-[#173b2c]"
              >
                Khám phá tất cả Homestay
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/explore?view=map"
                className="inline-flex items-center gap-2 rounded-full border border-[#1f4d3a]/25 bg-white px-6 py-3 text-sm font-semibold text-[#1f4d3a] transition-colors hover:border-[#1f4d3a] hover:bg-[#1f4d3a]/5"
              >
                <MapIcon className="h-4 w-4" />
                Tìm trên bản đồ
              </Link>
              <Link
                href="/register"
                className="inline-flex items-center gap-2 rounded-full border border-stone-300 bg-white px-6 py-3 text-sm font-semibold text-stone-700 transition-colors hover:border-[#1f4d3a] hover:text-[#1f4d3a]"
              >
                Tạo tài khoản miễn phí
              </Link>
            </div>
          </div>

          <HeroSearchBar />
        </div>
      </section>

      {/* Quick Destination Discovery Strip */}
      <section className="mx-auto max-w-6xl px-4 pt-12 sm:px-6">
        <div className="flex items-end justify-between gap-2">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-[#1f4d3a]">
              Chọn nhanh điểm đến
            </p>
            <h2 className="mt-1 text-xl font-bold tracking-tight text-stone-900">
              Bạn muốn đi đâu kỳ nghỉ này?
            </h2>
          </div>
          <Link
            href="/explore?view=map"
            className="inline-flex items-center gap-1 text-xs font-semibold text-[#d96b43] hover:underline"
          >
            <MapIcon className="h-3.5 w-3.5" />
            Mở bản đồ
          </Link>
        </div>

        <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {POPULAR_DESTINATIONS.map((dest) => (
            <Link
              key={dest.city}
              href={`/explore?city=${encodeURIComponent(dest.city)}`}
              className={`group relative overflow-hidden rounded-2xl bg-gradient-to-br ${dest.accent} p-4 text-white shadow-xs transition-all hover:-translate-y-0.5 hover:shadow-md`}
            >
              <p className="text-sm font-bold">{dest.city}</p>
              <p className="mt-1 text-[11px] text-white/85">{dest.vibe}</p>
            </Link>
          ))}
        </div>
      </section>

      {/* Curated Homestays Showcase */}
      <section id="kham-pha" className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-[#d96b43]">
              Gợi ý điểm dừng chân
            </p>
            <h2 className="mt-1 text-2xl font-bold tracking-tight text-stone-900">
              Những không gian được yêu thích
            </h2>
          </div>
          <Link
            href="/explore"
            className="inline-flex items-center gap-1 text-sm font-semibold text-[#1f4d3a] hover:underline"
          >
            Xem toàn bộ danh sách &amp; bộ lọc
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="mt-7 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {featuredHomestays.map((homestay) => (
            <HomestayCard key={homestay.id} homestay={homestay} />
          ))}
        </div>
        {featuredHomestays.length === 0 && (
          <div
            role={featuredResponseValid ? undefined : 'status'}
            className="mt-7 rounded-2xl border border-stone-200 bg-white p-6 text-center text-sm text-stone-600"
          >
            {featuredResponseValid
              ? 'Chưa có homestay phù hợp để giới thiệu. Hãy khám phá toàn bộ danh sách.'
              : 'Chưa tải được danh sách gợi ý. Bạn vẫn có thể mở trang Khám phá để tìm homestay.'}
            <div className="mt-3">
              <Link
                href="/explore"
                className="font-semibold text-[#1f4d3a] hover:underline"
              >
                Khám phá homestay
              </Link>
            </div>
          </div>
        )}
      </section>

      {/* Guest & Host Value Propositions */}
      <section
        id="cho-chu-nha"
        className="border-t border-stone-200/70 bg-white py-14"
      >
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="grid gap-6 md:grid-cols-2">
            <div className="rounded-3xl border border-stone-200/80 bg-[#faf8f5] p-7">
              <span className="inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-[#1f4d3a]/10 text-[#1f4d3a]">
                <ShieldCheck className="h-6 w-6" />
              </span>
              <h3 className="mt-4 text-xl font-bold text-stone-900">
                Dành cho Khách thuê Homestay
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-stone-600">
                Trải nghiệm tìm kiếm nhanh, thông tin minh bạch và quản lý mọi
                chuyến đi trong một tài khoản duy nhất.
              </p>
              <ul className="mt-4 space-y-2 text-sm text-stone-700">
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-[#1f4d3a]" />
                  Tìm kiếm thông minh, tự động lọc phòng còn trống theo ngày
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-[#1f4d3a]" />
                  Khóa đặt phòng chống trùng lịch &amp; báo giá chi tiết minh bạch
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-[#1f4d3a]" />
                  Quản lý trạng thái đơn đặt phòng &amp; hủy linh hoạt
                </li>
              </ul>
              <Link
                href="/explore"
                className="mt-6 inline-flex items-center gap-2 rounded-full bg-[#1f4d3a] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#173b2c]"
              >
                Tìm Homestay ngay
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>

            <div className="rounded-3xl border border-[#1f4d3a]/20 bg-gradient-to-br from-[#1f4d3a] to-[#163628] p-7 text-white">
              <span className="inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-white/15 text-emerald-200">
                <Building2 className="h-6 w-6" />
              </span>
              <h3 className="mt-4 text-xl font-bold">
                Dành cho Chủ Homestay (Host)
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-emerald-100/85">
                Đăng cơ sở mới trong vài phút, xác nhận đơn đặt phòng của khách
                và mở rộng quy mô dễ dàng.
              </p>
              <ul className="mt-4 space-y-2 text-sm text-emerald-50">
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-emerald-300" />
                  Đăng và quản lý danh sách homestay đồng bộ tức thì
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-emerald-300" />
                  Nhận &amp; xác nhận đơn đặt phòng trực tiếp trên cổng Chủ nhà
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-emerald-300" />
                  Sẵn sàng mở rộng Thanh toán, Báo cáo doanh thu &amp; Chat
                </li>
              </ul>
              <Link
                href="/register?role=HOST"
                className="mt-6 inline-flex items-center gap-2 rounded-full bg-[#d96b43] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#c55c36]"
              >
                Trở thành Chủ Homestay
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
