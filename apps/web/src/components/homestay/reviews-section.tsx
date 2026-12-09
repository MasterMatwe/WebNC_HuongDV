'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { Loader2, MessageSquareReply, Send, Star } from 'lucide-react';
import {
  HomestayReviewsResponse,
  ReviewCriteriaScores,
} from '@homestay/shared-types';
import { useAuth } from '@/components/providers/auth-provider';
import { formatDateDMY } from '@/lib/format';

interface ReviewsSectionProps {
  homestayId: string;
  homestayTitle: string;
  hostId: string;
}

const CRITERIA_META: Array<{ key: keyof ReviewCriteriaScores; label: string }> = [
  { key: 'cleanliness', label: 'Độ sạch sẽ' },
  { key: 'location', label: 'Vị trí' },
  { key: 'communication', label: 'Giao tiếp với chủ nhà' },
  { key: 'value', label: 'Đáng giá tiền' },
];

export function ReviewsSection({
  homestayId,
  homestayTitle,
  hostId,
}: ReviewsSectionProps) {
  const { user } = useAuth();
  const [data, setData] = useState<HomestayReviewsResponse | null>(null);
  const [loading, setLoading] = useState(true);

  const [criteria, setCriteria] = useState<ReviewCriteriaScores>({
    cleanliness: 5,
    location: 5,
    communication: 5,
    value: 5,
  });
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [replyingId, setReplyingId] = useState<string | null>(null);
  const [replyText, setReplyText] = useState('');
  const [replySubmitting, setReplySubmitting] = useState(false);

  const loadReviews = useCallback(async () => {
    try {
      const res = await fetch(
        `/api/reviews/homestay/${encodeURIComponent(homestayId)}`,
        { cache: 'no-store' }
      );
      if (res.ok) {
        const json = await res.json();
        setData(json.data);
      }
    } finally {
      setLoading(false);
    }
  }, [homestayId]);

  useEffect(() => {
    loadReviews();
  }, [loadReviews]);

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setSubmitting(true);
    setError(null);

    try {
      const res = await fetch('/api/reviews', {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          'x-user-name': encodeURIComponent(user.fullName),
        },
        body: JSON.stringify({
          homestayId,
          homestayTitle,
          hostId,
          criteria,
          comment,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json?.error?.message || 'Gửi đánh giá chưa thành công');
        return;
      }
      setComment('');
      await loadReviews();
    } catch {
      setError('Không thể gửi đánh giá lúc này, vui lòng thử lại sau.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleReply = async (reviewId: string) => {
    if (!user || !replyText.trim()) return;
    setReplySubmitting(true);
    try {
      const res = await fetch(`/api/reviews/${reviewId}/reply`, {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          'x-user-name': encodeURIComponent(user.fullName),
        },
        body: JSON.stringify({ content: replyText }),
      });
      if (res.ok) {
        setReplyingId(null);
        setReplyText('');
        await loadReviews();
      } else {
        const errJson = await res.json().catch(() => null);
        setError(errJson?.error?.message || 'Không thể gửi phản hồi lúc này.');
      }
    } finally {
      setReplySubmitting(false);
    }
  };

  const canReply =
    user && (user.id === hostId || user.role === 'ADMIN');

  return (
    <div className="rounded-3xl border border-stone-200/80 bg-white p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Star className="h-5 w-5 fill-amber-400 text-amber-400" />
          <h2 className="text-lg font-bold text-stone-900">
            Đánh giá &amp; Xếp hạng
          </h2>
        </div>
        {data && data.summary.totalReviews > 0 && (
          <span className="rounded-full bg-amber-50 px-3 py-1 text-xs font-bold text-amber-800 border border-amber-200">
            {data.summary.averageRating.toFixed(1)} / 5.0 ({data.summary.totalReviews}{' '}
            đánh giá)
          </span>
        )}
      </div>

      {/* Criteria Breakdown Bars */}
      {data && data.summary.totalReviews > 0 && (
        <div className="mt-5 grid gap-3 rounded-2xl bg-[#faf8f5] p-4 sm:grid-cols-2">
          {CRITERIA_META.map(({ key, label }) => {
            const val = data.summary.criteriaAverages[key];
            const pct = Math.min(100, Math.round((val / 5) * 100));
            return (
              <div key={key}>
                <div className="flex items-center justify-between text-xs font-semibold text-stone-700">
                  <span>{label}</span>
                  <span>{val.toFixed(1)}</span>
                </div>
                <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-stone-200">
                  <div
                    className="h-full rounded-full bg-[#1f4d3a]"
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Write Review Form */}
      <div className="mt-6 rounded-2xl border border-stone-200/80 bg-[#faf8f5] p-4">
        <h3 className="text-sm font-bold text-stone-900">
          Chia sẻ trải nghiệm của bạn
        </h3>
        {!user ? (
          <p className="mt-2 text-xs text-stone-600">
            Vui lòng{' '}
            <Link
              href="/login"
              className="font-semibold text-[#1f4d3a] hover:underline"
            >
              đăng nhập
            </Link>{' '}
            để viết đánh giá cho homestay này.
          </p>
        ) : (
          <form onSubmit={handleSubmitReview} className="mt-3 space-y-3">
            <div className="grid gap-3 sm:grid-cols-2">
              {CRITERIA_META.map(({ key, label }) => (
                <div
                  key={key}
                  className="flex items-center justify-between rounded-xl bg-white px-3 py-2 border border-stone-200/70"
                >
                  <span className="text-xs font-medium text-stone-700">
                    {label}
                  </span>
                  <div className="flex items-center gap-0.5">
                    {[1, 2, 3, 4, 5].map((score) => (
                      <button
                        key={score}
                        type="button"
                        onClick={() =>
                          setCriteria((prev) => ({ ...prev, [key]: score }))
                        }
                        className="p-0.5 cursor-pointer"
                        aria-label={`${label}: ${score} sao`}
                      >
                        <Star
                          className={`h-4 w-4 ${
                            score <= criteria[key]
                              ? 'fill-amber-400 text-amber-400'
                              : 'text-stone-300'
                          }`}
                        />
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>

            <textarea
              rows={3}
              required
              minLength={10}
              placeholder="Cảm nhận của bạn về không gian, sự sạch sẽ và chủ homestay (tối thiểu 10 ký tự)..."
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              className="w-full rounded-xl border border-stone-200 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-[#1f4d3a]"
            />

            {error && <p className="text-xs font-medium text-red-600">{error}</p>}

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#1f4d3a] px-4 py-2 text-xs font-semibold text-white hover:bg-[#173b2c] disabled:opacity-50 cursor-pointer"
              >
                {submitting ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Send className="h-3.5 w-3.5" />
                )}
                Gửi đánh giá
              </button>
            </div>
          </form>
        )}
      </div>

      {/* Reviews List */}
      <div className="mt-6 space-y-4">
        {loading ? (
          <div className="h-24 animate-pulse rounded-2xl bg-stone-100" />
        ) : !data || data.items.length === 0 ? (
          <p className="text-center text-sm text-stone-500 py-4">
            Chưa có đánh giá nào. Hãy là người đầu tiên chia sẻ trải nghiệm!
          </p>
        ) : (
          data.items.map((review) => (
            <div
              key={review.id}
              className="rounded-2xl border border-stone-200/70 p-4"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-sm font-bold text-stone-900">
                    {review.guestName}
                  </p>
                  <p className="text-[11px] text-stone-400">
                    {formatDateDMY(review.createdAt)}
                  </p>
                </div>
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-bold text-amber-800">
                  <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                  {review.overallRating.toFixed(1)}
                </span>
              </div>

              <p className="mt-2.5 text-sm leading-relaxed text-stone-700">
                {review.comment}
              </p>

              {review.hostReply ? (
                <div className="mt-3 rounded-xl border-l-4 border-[#1f4d3a] bg-[#faf8f5] p-3">
                  <p className="text-xs font-bold text-[#1f4d3a]">
                    Phản hồi từ Chủ nhà ({review.hostReply.hostName})
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-stone-600">
                    {review.hostReply.content}
                  </p>
                </div>
              ) : (
                canReply && (
                  <div className="mt-3">
                    {replyingId === review.id ? (
                      <div className="space-y-2">
                        <textarea
                          rows={2}
                          placeholder="Nhập phản hồi cảm ơn hoặc giải đáp cho khách..."
                          value={replyText}
                          onChange={(e) => setReplyText(e.target.value)}
                          className="w-full rounded-xl border border-stone-200 bg-[#faf8f5] px-3 py-2 text-xs outline-none focus:border-[#1f4d3a] focus:bg-white"
                        />
                        <div className="flex justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              setReplyingId(null);
                              setReplyText('');
                            }}
                            className="rounded-lg border border-stone-200 px-3 py-1.5 text-xs font-semibold text-stone-600 cursor-pointer"
                          >
                            Hủy
                          </button>
                          <button
                            type="button"
                            disabled={replySubmitting}
                            onClick={() => handleReply(review.id)}
                            className="rounded-lg bg-[#1f4d3a] px-3 py-1.5 text-xs font-semibold text-white cursor-pointer"
                          >
                            Gửi phản hồi
                          </button>
                        </div>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setReplyingId(review.id)}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-[#1f4d3a] hover:underline cursor-pointer"
                      >
                        <MessageSquareReply className="h-3.5 w-3.5" />
                        Phản hồi đánh giá này
                      </button>
                    )}
                  </div>
                )
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
}
