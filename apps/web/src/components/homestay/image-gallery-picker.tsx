'use client';

import React, { useRef, useState } from 'react';
import { ImagePlus, Link2, Loader2, Star, X } from 'lucide-react';

interface ImageGalleryPickerProps {
  images: string[];
  coverImageUrl: string;
  onChange: (images: string[], coverImageUrl: string) => void;
  maxImages?: number;
}

async function compressImageFile(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Không thể đọc tệp hình ảnh'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Tệp không phải hình ảnh hợp lệ'));
      img.onload = () => {
        const maxWidth = 1280;
        const scale = img.width > maxWidth ? maxWidth / img.width : 1;
        const width = Math.round(img.width * scale);
        const height = Math.round(img.height * scale);

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(String(reader.result));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', 0.82));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export function ImageGalleryPicker({
  images,
  coverImageUrl,
  onChange,
  maxImages = 8,
}: ImageGalleryPickerProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [urlInput, setUrlInput] = useState('');
  const [processing, setProcessing] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    e.target.value = '';
    if (files.length === 0) return;

    const remainingSlots = maxImages - images.length;
    if (remainingSlots <= 0) {
      setLocalError(`Bạn chỉ có thể tải tối đa ${maxImages} hình ảnh.`);
      return;
    }

    setLocalError(null);
    setProcessing(true);
    try {
      const selected = files.slice(0, remainingSlots);
      const compressed: string[] = [];
      for (const file of selected) {
        if (!file.type.startsWith('image/')) continue;
        const dataUrl = await compressImageFile(file);
        compressed.push(dataUrl);
      }

      if (compressed.length === 0) {
        setLocalError('Vui lòng chọn tệp hình ảnh hợp lệ (JPG, PNG, WebP).');
        return;
      }

      const nextImages = [...images, ...compressed];
      const nextCover = coverImageUrl || nextImages[0] || '';
      onChange(nextImages, nextCover);
    } catch (err) {
      setLocalError(
        err instanceof Error ? err.message : 'Lỗi khi xử lý hình ảnh'
      );
    } finally {
      setProcessing(false);
    }
  };

  const handleAddUrl = () => {
    const trimmed = urlInput.trim();
    if (!trimmed) return;
    if (!/^https?:\/\/.+/i.test(trimmed)) {
      setLocalError('Đường dẫn ảnh phải bắt đầu bằng http:// hoặc https://');
      return;
    }
    if (images.length >= maxImages) {
      setLocalError(`Bạn chỉ có thể thêm tối đa ${maxImages} hình ảnh.`);
      return;
    }
    if (images.includes(trimmed)) {
      setLocalError('Hình ảnh này đã có trong danh sách.');
      return;
    }
    setLocalError(null);
    const nextImages = [...images, trimmed];
    const nextCover = coverImageUrl || trimmed;
    onChange(nextImages, nextCover);
    setUrlInput('');
  };

  const handleRemove = (index: number) => {
    const removed = images[index];
    const nextImages = images.filter((_, i) => i !== index);
    const nextCover =
      removed === coverImageUrl ? nextImages[0] || '' : coverImageUrl;
    onChange(nextImages, nextCover);
  };

  const handleSelectCover = (imgUrl: string) => {
    onChange(images, imgUrl);
  };

  return (
    <div className="space-y-3 rounded-2xl border border-stone-200/90 bg-[#faf8f5] p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-xs font-bold text-stone-800">
            Hình ảnh minh họa Homestay ({images.length}/{maxImages})
          </p>
          <p className="text-[11px] text-stone-500">
            Tải ảnh từ thiết bị hoặc dán link ảnh, sau đó chọn 1 ảnh làm{' '}
            <strong>Ảnh bìa</strong> hiển thị ngoài danh sách.
          </p>
        </div>

        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          multiple
          onChange={handleFileChange}
          className="hidden"
        />

        <button
          type="button"
          disabled={processing || images.length >= maxImages}
          onClick={() => fileInputRef.current?.click()}
          className="inline-flex items-center gap-1.5 rounded-xl bg-[#1f4d3a] px-3.5 py-2 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-[#173b2c] disabled:opacity-50 cursor-pointer"
        >
          {processing ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <ImagePlus className="h-4 w-4" />
          )}
          {processing ? 'Đang xử lý ảnh...' : 'Thêm hình ảnh'}
        </button>
      </div>

      {/* Optional URL paste input */}
      <div className="flex flex-col gap-2 sm:flex-row">
        <div className="relative flex-1">
          <Link2 className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-stone-400" />
          <input
            type="url"
            placeholder="Hoặc dán đường dẫn ảnh (https://...)"
            value={urlInput}
            onChange={(e) => setUrlInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                handleAddUrl();
              }
            }}
            className="w-full rounded-xl border border-stone-200 bg-white py-2 pl-9 pr-3 text-xs outline-none focus:border-[#1f4d3a]"
          />
        </div>
        <button
          type="button"
          onClick={handleAddUrl}
          disabled={!urlInput.trim() || images.length >= maxImages}
          className="rounded-xl border border-stone-200 bg-white px-3.5 py-2 text-xs font-semibold text-stone-700 hover:border-[#1f4d3a] hover:text-[#1f4d3a] disabled:opacity-50 cursor-pointer"
        >
          Thêm từ link
        </button>
      </div>

      {localError && (
        <p className="text-xs font-medium text-red-600">{localError}</p>
      )}

      {/* Gallery Grid with Cover Picker */}
      {images.length === 0 ? (
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className="flex w-full flex-col items-center justify-center rounded-2xl border-2 border-dashed border-stone-300 bg-white/70 px-4 py-8 text-center transition-colors hover:border-[#1f4d3a]/50 hover:bg-white cursor-pointer"
        >
          <ImagePlus className="h-8 w-8 text-stone-400" />
          <p className="mt-2 text-xs font-semibold text-stone-700">
            Bấm để chọn ảnh phòng, sân vườn, không gian homestay
          </p>
          <p className="mt-0.5 text-[11px] text-stone-400">
            Hỗ trợ chọn nhiều ảnh cùng lúc (JPG, PNG, WebP — tự động tối ưu dung lượng)
          </p>
        </button>
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
          {images.map((imgUrl, idx) => {
            const isCover = imgUrl === coverImageUrl;
            return (
              <div
                key={`${idx}-${imgUrl.slice(0, 24)}`}
                className={`group relative overflow-hidden rounded-2xl border-2 bg-white transition-all ${
                  isCover
                    ? 'border-[#1f4d3a] shadow-md ring-2 ring-[#1f4d3a]/20'
                    : 'border-stone-200 hover:border-stone-300'
                }`}
              >
                <div className="relative aspect-[4/3] w-full overflow-hidden bg-stone-100">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={imgUrl}
                    alt={`Ảnh homestay ${idx + 1}`}
                    className="h-full w-full object-cover"
                  />

                  <button
                    type="button"
                    aria-label="Xóa hình ảnh"
                    onClick={() => handleRemove(idx)}
                    className="absolute right-1.5 top-1.5 flex h-6 w-6 items-center justify-center rounded-full bg-black/60 text-white transition-colors hover:bg-red-600 cursor-pointer"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>

                  {isCover && (
                    <span className="absolute left-1.5 top-1.5 inline-flex items-center gap-1 rounded-full bg-[#1f4d3a] px-2 py-0.5 text-[10px] font-bold text-white shadow-xs">
                      <Star className="h-3 w-3 fill-amber-300 text-amber-300" />
                      Ảnh bìa
                    </span>
                  )}
                </div>

                <div className="p-2">
                  {isCover ? (
                    <p className="text-center text-[11px] font-bold text-[#1f4d3a]">
                      Đang là ảnh bìa
                    </p>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleSelectCover(imgUrl)}
                      className="w-full rounded-lg border border-stone-200 bg-[#faf8f5] py-1 text-[11px] font-semibold text-stone-700 transition-colors hover:border-[#1f4d3a] hover:bg-[#1f4d3a]/10 hover:text-[#1f4d3a] cursor-pointer"
                    >
                      Chọn làm ảnh bìa
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
