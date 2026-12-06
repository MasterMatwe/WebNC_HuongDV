'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { CalendarDays, MapPin, Search, Users } from 'lucide-react';
import { getDefaultDates } from '@/lib/format';
import { DateInputDMY } from '@/components/ui/date-input-dmy';

export function HeroSearchBar() {
  const router = useRouter();
  const defaults = getDefaultDates();

  const [q, setQ] = useState('');
  const [checkIn, setCheckIn] = useState(defaults.checkIn);
  const [checkOut, setCheckOut] = useState(defaults.checkOut);
  const [guests, setGuests] = useState(2);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (q.trim()) params.set('q', q.trim());
    if (checkIn) params.set('checkIn', checkIn);
    if (checkOut) params.set('checkOut', checkOut);
    if (guests > 0) params.set('guests', String(guests));
    router.push(`/explore?${params.toString()}`);
  };

  return (
    <form
      onSubmit={handleSearch}
      className="mx-auto mt-10 max-w-4xl rounded-3xl border border-stone-200/90 bg-white p-3 shadow-lg shadow-stone-200/60"
    >
      <div className="grid gap-2 md:grid-cols-12">
        <div className="flex items-center gap-2.5 rounded-2xl bg-[#faf8f5] px-3.5 py-2.5 md:col-span-4">
          <MapPin className="h-5 w-5 shrink-0 text-[#d96b43]" />
          <div className="min-w-0 flex-1">
            <label
              htmlFor="hero-q"
              className="block text-[10px] font-bold uppercase tracking-wide text-stone-400"
            >
              Điểm đến / Tên homestay
            </label>
            <input
              id="hero-q"
              type="text"
              placeholder="Đà Lạt, Hội An, Sa Pa..."
              value={q}
              onChange={(e) => setQ(e.target.value)}
              className="w-full bg-transparent text-sm font-medium text-stone-800 outline-none placeholder:text-stone-400"
            />
          </div>
        </div>

        <div className="flex items-center gap-2 rounded-2xl bg-[#faf8f5] px-3.5 py-2.5 md:col-span-4">
          <CalendarDays className="h-5 w-5 shrink-0 text-[#1f4d3a]" />
          <div className="grid flex-1 grid-cols-2 gap-2">
            <div>
              <label
                htmlFor="hero-checkin"
                className="block text-[10px] font-bold uppercase tracking-wide text-stone-400"
              >
                Nhận phòng
              </label>
              <DateInputDMY
                id="hero-checkin"
                value={checkIn}
                onChange={setCheckIn}
                compact
              />
            </div>
            <div>
              <label
                htmlFor="hero-checkout"
                className="block text-[10px] font-bold uppercase tracking-wide text-stone-400"
              >
                Trả phòng
              </label>
              <DateInputDMY
                id="hero-checkout"
                value={checkOut}
                min={checkIn}
                onChange={setCheckOut}
                compact
              />
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2.5 rounded-2xl bg-[#faf8f5] px-3.5 py-2.5 md:col-span-2">
          <Users className="h-5 w-5 shrink-0 text-stone-500" />
          <div className="flex-1">
            <label
              htmlFor="hero-guests"
              className="block text-[10px] font-bold uppercase tracking-wide text-stone-400"
            >
              Số khách
            </label>
            <select
              id="hero-guests"
              value={guests}
              onChange={(e) => setGuests(Number(e.target.value))}
              className="w-full bg-transparent text-sm font-semibold text-stone-800 outline-none"
            >
              {[1, 2, 3, 4, 5, 6, 8, 10].map((num) => (
                <option key={num} value={num}>
                  {num} khách
                </option>
              ))}
            </select>
          </div>
        </div>

        <button
          type="submit"
          className="flex items-center justify-center gap-2 rounded-2xl bg-[#d96b43] px-4 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#c55c36] md:col-span-2 cursor-pointer"
        >
          <Search className="h-4 w-4" />
          Tìm phòng
        </button>
      </div>
    </form>
  );
}
