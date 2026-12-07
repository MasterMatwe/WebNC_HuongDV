'use client';

import { useState } from 'react';
import { Check, Copy, Landmark, QrCode } from 'lucide-react';
import { VietQrInstruction } from '@homestay/shared-types';
import { formatVnd } from '@/lib/format';

interface VietQrCardProps {
  instruction: VietQrInstruction;
}

/**
 * Deterministic fallback SVG QR pattern so the VietQR frame never looks broken
 * if the user is testing offline or behind a restricted network.
 */
function FallbackQrSvg({ seed }: { seed: string }) {
  const cells: Array<{ x: number; y: number }> = [];
  let hash = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    hash ^= seed.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }

  for (let r = 0; r < 15; r++) {
    for (let c = 0; c < 15; c++) {
      const inTopLeft = r < 5 && c < 5;
      const inTopRight = r < 5 && c >= 10;
      const inBottomLeft = r >= 10 && c < 5;
      if (inTopLeft || inTopRight || inBottomLeft) continue;
      const bit = ((hash >>> ((r * 15 + c) % 24)) ^ (r * 7 + c * 13)) & 1;
      if (bit === 1) {
        cells.push({ x: c, y: r });
      }
    }
  }

  return (
    <svg
      viewBox="0 0 17 17"
      className="h-48 w-48"
      role="img"
      aria-label={`Mã VietQR ${seed}`}
    >
      <rect width="17" height="17" fill="#ffffff" />
      {/* 3 QR finder squares */}
      {[
        [1, 1],
        [11, 1],
        [1, 11],
      ].map(([x, y]) => (
        <g key={`${x}-${y}`} transform={`translate(${x}, ${y})`}>
          <rect width="5" height="5" rx="0.5" fill="#1f4d3a" />
          <rect x="0.8" y="0.8" width="3.4" height="3.4" rx="0.3" fill="#ffffff" />
          <rect x="1.6" y="1.6" width="1.8" height="1.8" rx="0.2" fill="#1f4d3a" />
        </g>
      ))}
      {cells.map((cell) => (
        <rect
          key={`${cell.x}-${cell.y}`}
          x={cell.x + 1}
          y={cell.y + 1}
          width="0.88"
          height="0.88"
          rx="0.15"
          fill="#1c1917"
        />
      ))}
    </svg>
  );
}

export function VietQrCard({ instruction }: VietQrCardProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const copyValue = async (key: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 1800);
    } catch {
      // Clipboard unavailable in insecure context
    }
  };

  const rows = [
    {
      key: 'bank',
      label: 'Ngân hàng',
      value: instruction.bankName,
      copyable: false,
    },
    {
      key: 'account',
      label: 'Số tài khoản',
      value: instruction.accountNumber,
      copyable: true,
      mono: true,
    },
    {
      key: 'owner',
      label: 'Chủ tài khoản',
      value: instruction.accountName,
      copyable: false,
    },
    {
      key: 'amount',
      label: 'Số tiền',
      value: formatVnd(instruction.amount),
      rawCopy: String(instruction.amount),
      copyable: true,
      highlight: true,
    },
    {
      key: 'content',
      label: 'Nội dung chuyển khoản',
      value: instruction.transferContent,
      copyable: true,
      mono: true,
      highlight: true,
    },
  ];

  return (
    <div className="rounded-2xl border border-stone-200 bg-stone-50/70 p-4 sm:p-5">
      <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#1f4d3a]">
        <Landmark className="h-4 w-4" />
        Quét mã VietQR 24/7 — Tự động điền số tiền &amp; nội dung
      </div>

      <div className="mt-4 grid items-center gap-5 sm:grid-cols-12">
        <div className="flex flex-col items-center sm:col-span-5">
          <div className="rounded-2xl border border-stone-200 bg-white p-3 shadow-xs">
            {!imgFailed ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={instruction.qrImageUrl}
                alt={`Mã VietQR chuyển khoản ${instruction.transferContent}`}
                className="h-48 w-48 object-contain"
                onError={() => setImgFailed(true)}
              />
            ) : (
              <FallbackQrSvg seed={instruction.transferContent} />
            )}
          </div>
          <p className="mt-2 inline-flex items-center gap-1 text-[11px] font-medium text-stone-500">
            <QrCode className="h-3.5 w-3.5 text-[#1f4d3a]" />
            Hỗ trợ mọi ứng dụng Ngân hàng &amp; Ví Việt Nam
          </p>
        </div>

        <div className="space-y-2.5 sm:col-span-7">
          {rows.map((row) => (
            <div
              key={row.key}
              className="flex items-center justify-between gap-3 rounded-xl border border-stone-200/80 bg-white px-3.5 py-2.5"
            >
              <div className="min-w-0">
                <p className="text-[11px] font-medium text-stone-500">
                  {row.label}
                </p>
                <p
                  className={`truncate text-sm font-bold ${
                    row.highlight ? 'text-[#1f4d3a]' : 'text-stone-900'
                  } ${row.mono ? 'font-mono' : ''}`}
                >
                  {row.value}
                </p>
              </div>
              {row.copyable && (
                <button
                  type="button"
                  onClick={() => copyValue(row.key, row.rawCopy || row.value)}
                  className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-stone-200 bg-stone-50 px-2.5 py-1.5 text-[11px] font-semibold text-stone-700 hover:bg-stone-100 cursor-pointer"
                >
                  {copiedKey === row.key ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-emerald-600" />
                      Đã chép
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      Sao chép
                    </>
                  )}
                </button>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
