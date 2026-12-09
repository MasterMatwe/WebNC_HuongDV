'use client';

import React, { useCallback, useEffect, useState } from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  AlertCircle,
  Building2,
  CheckCircle2,
  Clock,
  FileEdit,
  Loader2,
  MapPin,
  Pencil,
  Plus,
  Save,
  Trash2,
} from 'lucide-react';
import { AmenityKey, Homestay, HomestayCategory } from '@homestay/shared-types';
import { useAuth } from '@/components/providers/auth-provider';
import {
  AMENITY_LABELS,
  CATEGORY_LABELS,
  formatVnd,
  numberToVietnameseWords,
} from '@/lib/format';
import { ImageGalleryPicker } from '@/components/homestay/image-gallery-picker';

const GoogleMapEmbed = dynamic(
  () =>
    import('@/components/homestay/google-map-embed').then(
      (mod) => mod.GoogleMapEmbed
    ),
  { ssr: false }
);

const ALL_AMENITIES = Object.keys(AMENITY_LABELS) as AmenityKey[];

interface HomestayDraft {
  title: string;
  subtitle: string;
  description: string;
  city: string;
  address: string;
  latInput?: string;
  lngInput?: string;
  category: HomestayCategory;
  pricePerNight: number;
  cleaningFee: number;
  maxGuests: number;
  bedrooms: number;
  bathrooms: number;
  highlightTag: string;
  amenities: AmenityKey[];
  images?: string[];
  coverImageUrl?: string;
  savedAt: string;
}

function getDraftStorageKey(userId: string): string {
  return `anstay_homestay_draft_${userId}`;
}

function formatWithCommas(value: number): string {
  if (!Number.isFinite(value) || value <= 0) return '';
  return value.toLocaleString('en-US');
}

function parseCurrencyInput(raw: string): number {
  // Limit to 15 digits (up to 999,999,999,999,999 — 999 nghìn tỷ) to keep exact JS Number precision
  const digits = raw.replace(/\D/g, '').slice(0, 15);
  if (!digits) return 0;
  return Number(digits);
}

export default function HostHomestaysPage() {
  const router = useRouter();
  const { user, loading } = useAuth();

  const [items, setItems] = useState<Homestay[]>([]);
  const [fetching, setFetching] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingHomestayId, setEditingHomestayId] = useState<string | null>(
    null
  );

  const [title, setTitle] = useState('');
  const [subtitle, setSubtitle] = useState('');
  const [description, setDescription] = useState('');
  const [city, setCity] = useState('Đà Lạt');
  const [address, setAddress] = useState('');
  const [latInput, setLatInput] = useState('');
  const [lngInput, setLngInput] = useState('');
  const [showMapPreview, setShowMapPreview] = useState(false);
  const [category, setCategory] = useState<HomestayCategory>('cabin');
  const [pricePerNight, setPricePerNight] = useState(900000);
  const [cleaningFee, setCleaningFee] = useState(100000);
  const [maxGuests, setMaxGuests] = useState(4);
  const [bedrooms, setBedrooms] = useState(2);
  const [bathrooms, setBathrooms] = useState(1);
  const [highlightTag, setHighlightTag] = useState('Mới đăng');
  const [amenities, setAmenities] = useState<AmenityKey[]>([
    'wifi',
    'kitchen',
    'ac',
  ]);
  const [images, setImages] = useState<string[]>([]);
  const [coverImageUrl, setCoverImageUrl] = useState<string>('');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [savedDraft, setSavedDraft] = useState<HomestayDraft | null>(null);
  const [autoSavedAt, setAutoSavedAt] = useState<string | null>(null);

  const isHost = user?.role === 'HOST' || user?.role === 'ADMIN';

  const resetFormFields = useCallback(() => {
    setTitle('');
    setSubtitle('');
    setDescription('');
    setCity('Đà Lạt');
    setAddress('');
    setLatInput('');
    setLngInput('');
    setShowMapPreview(false);
    setCategory('cabin');
    setPricePerNight(900000);
    setCleaningFee(100000);
    setMaxGuests(4);
    setBedrooms(2);
    setBathrooms(1);
    setHighlightTag('Mới đăng');
    setAmenities(['wifi', 'kitchen', 'ac']);
    setImages([]);
    setCoverImageUrl('');
    setAutoSavedAt(null);
  }, []);

  const buildCurrentDraft = useCallback(
    (): HomestayDraft => ({
      title,
      subtitle,
      description,
      city,
      address,
      latInput,
      lngInput,
      category,
      pricePerNight,
      cleaningFee,
      maxGuests,
      bedrooms,
      bathrooms,
      highlightTag,
      amenities,
      images,
      coverImageUrl,
      savedAt: new Date().toISOString(),
    }),
    [
      title,
      subtitle,
      description,
      city,
      address,
      latInput,
      lngInput,
      category,
      pricePerNight,
      cleaningFee,
      maxGuests,
      bedrooms,
      bathrooms,
      highlightTag,
      amenities,
      images,
      coverImageUrl,
    ]
  );

  const persistDraft = useCallback(
    (draft: HomestayDraft) => {
      if (!user) return;
      try {
        localStorage.setItem(getDraftStorageKey(user.id), JSON.stringify(draft));
        setSavedDraft(draft);
        setAutoSavedAt(draft.savedAt);
      } catch {
        // Fallback if images exceed localStorage quota: save text draft without large base64 payloads
        try {
          const lightDraft: HomestayDraft = {
            ...draft,
            images: [],
            coverImageUrl: '',
          };
          localStorage.setItem(
            getDraftStorageKey(user.id),
            JSON.stringify(lightDraft)
          );
          setSavedDraft(lightDraft);
          setAutoSavedAt(lightDraft.savedAt);
        } catch {
          // ignore
        }
      }
    },
    [user]
  );

  const clearDraft = useCallback(() => {
    if (!user) return;
    try {
      localStorage.removeItem(getDraftStorageKey(user.id));
    } catch {
      // ignore
    }
    setSavedDraft(null);
    setAutoSavedAt(null);
  }, [user]);

  const loadDraftIntoForm = useCallback((draft: HomestayDraft) => {
    setTitle(draft.title || '');
    setSubtitle(draft.subtitle || '');
    setDescription(draft.description || '');
    setCity(draft.city || 'Đà Lạt');
    setAddress(draft.address || '');
    setLatInput(draft.latInput || '');
    setLngInput(draft.lngInput || '');
    setCategory(draft.category || 'cabin');
    setPricePerNight(draft.pricePerNight ?? 900000);
    setCleaningFee(draft.cleaningFee ?? 100000);
    setMaxGuests(draft.maxGuests ?? 4);
    setBedrooms(draft.bedrooms ?? 2);
    setBathrooms(draft.bathrooms ?? 1);
    setHighlightTag(draft.highlightTag || 'Mới đăng');
    setAmenities(
      Array.isArray(draft.amenities) && draft.amenities.length > 0
        ? draft.amenities
        : ['wifi', 'kitchen', 'ac']
    );
    const draftImgs = Array.isArray(draft.images) ? draft.images : [];
    setImages(draftImgs);
    setCoverImageUrl(draft.coverImageUrl || draftImgs[0] || '');
    setAutoSavedAt(draft.savedAt);
    setError(null);
    setShowForm(true);
  }, []);

  // Load any previously saved draft on page open
  useEffect(() => {
    if (!user || !isHost) return;
    try {
      const raw = localStorage.getItem(getDraftStorageKey(user.id));
      if (raw) {
        const parsed = JSON.parse(raw) as HomestayDraft;
        if (parsed && typeof parsed === 'object') {
          setSavedDraft(parsed);
        }
      }
    } catch {
      // ignore malformed draft
    }
  }, [user, isHost]);

  // Auto-save draft while user is creating a new listing (500ms debounce; paused while editing an existing listing)
  useEffect(() => {
    if (!showForm || editingHomestayId || !user || !isHost) return;
    const hasContent = Boolean(
      title.trim() ||
        subtitle.trim() ||
        description.trim() ||
        address.trim() ||
        images.length > 0
    );
    if (!hasContent) return;

    const timer = setTimeout(() => {
      persistDraft(buildCurrentDraft());
    }, 500);

    return () => clearTimeout(timer);
  }, [
    showForm,
    editingHomestayId,
    user,
    isHost,
    title,
    subtitle,
    description,
    address,
    images.length,
    buildCurrentDraft,
    persistDraft,
  ]);

  const handleSaveDraftClick = () => {
    const draft = buildCurrentDraft();
    persistDraft(draft);
    setShowForm(false);
    setError(null);
    setSuccessMsg(
      `Đã lưu bản nháp "${
        draft.title.trim() || 'Homestay chưa đặt tên'
      }" thành công. Bạn có thể quay lại hoàn thiện bất cứ lúc nào!`
    );
  };

  const loadMine = useCallback(async () => {
    if (!user || !isHost) return;
    setFetching(true);
    try {
      const res = await fetch('/api/homestays/mine', { cache: 'no-store' });
      if (res.ok) {
        const json = await res.json();
        setItems(json?.data?.items || []);
      }
    } finally {
      setFetching(false);
    }
  }, [user, isHost]);

  useEffect(() => {
    if (!loading && !user) {
      router.replace('/login');
    }
  }, [loading, user, router]);

  useEffect(() => {
    if (user && isHost) {
      loadMine();
    } else if (user) {
      setFetching(false);
    }
  }, [user, isHost, loadMine]);

  const toggleAmenity = (key: AmenityKey) => {
    setAmenities((prev) =>
      prev.includes(key) ? prev.filter((a) => a !== key) : [...prev, key]
    );
  };

  const startEditHomestay = (homestay: Homestay) => {
    setEditingHomestayId(homestay.id);
    setTitle(homestay.title);
    setSubtitle(homestay.subtitle);
    setDescription(homestay.description);
    setCity(homestay.city);
    setAddress(homestay.address);
    setLatInput(
      homestay.location?.lat !== undefined ? String(homestay.location.lat) : ''
    );
    setLngInput(
      homestay.location?.lng !== undefined ? String(homestay.location.lng) : ''
    );
    setShowMapPreview(Boolean(homestay.location));
    setCategory(homestay.category);
    setPricePerNight(homestay.pricePerNight);
    setCleaningFee(homestay.cleaningFee);
    setMaxGuests(homestay.maxGuests);
    setBedrooms(homestay.bedrooms);
    setBathrooms(homestay.bathrooms);
    setHighlightTag(homestay.highlightTag || '');
    setAmenities(
      homestay.amenities?.length ? homestay.amenities : ['wifi', 'kitchen', 'ac']
    );
    setImages(homestay.images || []);
    setCoverImageUrl(homestay.coverImageUrl || homestay.images?.[0] || '');
    setAutoSavedAt(null);
    setError(null);
    setSuccessMsg(null);
    setShowForm(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const cancelEditMode = () => {
    setEditingHomestayId(null);
    resetFormFields();
    setError(null);
    setShowForm(false);
  };

  const handleSubmitForm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setSubmitting(true);
    setError(null);
    setSuccessMsg(null);

    const parsedLat = latInput.trim() ? Number(latInput.trim()) : NaN;
    const parsedLng = lngInput.trim() ? Number(lngInput.trim()) : NaN;
    const validLocation =
      Number.isFinite(parsedLat) &&
      Number.isFinite(parsedLng) &&
      parsedLat >= -90 &&
      parsedLat <= 90 &&
      parsedLng >= -180 &&
      parsedLng <= 180
        ? { lat: parsedLat, lng: parsedLng }
        : undefined;

    const payload = {
      title,
      subtitle,
      description,
      city,
      address,
      location: validLocation,
      category,
      pricePerNight,
      cleaningFee,
      maxGuests,
      bedrooms,
      bathrooms,
      highlightTag,
      amenities,
      images,
      coverImageUrl: coverImageUrl || images[0] || undefined,
    };

    try {
      const isEditing = Boolean(editingHomestayId);
      const endpoint = isEditing
        ? `/api/homestays/${encodeURIComponent(editingHomestayId!)}`
        : '/api/homestays';

      const res = await fetch(endpoint, {
        method: isEditing ? 'PATCH' : 'POST',
        headers: {
          'content-type': 'application/json',
          'x-user-name': encodeURIComponent(user.fullName),
        },
        body: JSON.stringify(payload),
      });

      const json = await res.json();
      if (!res.ok) {
        setError(
          json?.error?.message ||
            (isEditing
              ? 'Không thể cập nhật thông tin homestay'
              : 'Không thể đăng homestay')
        );
        return;
      }

      if (isEditing) {
        setSuccessMsg(
          `Đã cập nhật thông tin "${json.data.homestay.title}" thành công!`
        );
        setEditingHomestayId(null);
      } else {
        setSuccessMsg(
          `Đã đăng "${json.data.homestay.title}" thành công! Homestay đã hiển thị ngay trên trang Khám phá.`
        );
        clearDraft();
      }

      resetFormFields();
      setShowForm(false);
      await loadMine();
    } catch {
      setError('Không thể kết nối tới dịch vụ quản lý phòng.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: string) => {
    setDeleteError(null);
    setDeletingId(id);
    try {
      const res = await fetch(`/api/homestays/${encodeURIComponent(id)}`, {
        method: 'DELETE',
      });
      const json = await res.json().catch(() => null);
      if (!res.ok) {
        setDeleteError(
          json?.error?.message || 'Không thể xóa homestay. Vui lòng thử lại.'
        );
        return;
      }

      if (editingHomestayId === id) {
        cancelEditMode();
      }
      setItems((current) => current.filter((homestay) => homestay.id !== id));
    } catch {
      setDeleteError('Không thể kết nối để xóa homestay. Vui lòng thử lại.');
    } finally {
      setDeletingId(null);
    }
  };

  if (loading || !user) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-[#1f4d3a]" />
      </div>
    );
  }

  if (!isHost) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center">
        <Building2 className="mx-auto h-12 w-12 text-stone-300" />
        <h1 className="mt-4 text-xl font-bold text-stone-900">
          Khu vực dành riêng cho Chủ Homestay (HOST)
        </h1>
        <p className="mt-2 text-sm text-stone-500">
          Tài khoản hiện tại của bạn đang ở vai trò Khách thuê. Hãy đăng ký tài
          khoản Chủ Homestay hoặc đăng nhập bằng tài khoản mẫu{' '}
          <code className="font-bold">chuhomestay / 123456</code> để trải nghiệm
          đăng và quản lý phòng.
        </p>
        <div className="mt-6 flex justify-center gap-3">
          <Link
            href="/explore"
            className="rounded-full bg-[#1f4d3a] px-5 py-2.5 text-sm font-semibold text-white"
          >
            Khám phá Homestay
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-stone-900">
            Quản lý Homestay của tôi
          </h1>
          <p className="mt-1 text-sm text-stone-500">
            Đăng phòng mới, lưu bản nháp khi cần và đón nhận đơn đặt từ khách lưu trú.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {savedDraft && !showForm && (
            <button
              type="button"
              onClick={() => loadDraftIntoForm(savedDraft)}
              className="inline-flex items-center gap-1.5 rounded-full border border-amber-300 bg-amber-50 px-4 py-2.5 text-sm font-semibold text-amber-900 transition-colors hover:bg-amber-100 cursor-pointer"
            >
              <FileEdit className="h-4 w-4" />
              Tiếp tục bản nháp
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              if (editingHomestayId) {
                setEditingHomestayId(null);
                resetFormFields();
                setShowForm(true);
              } else {
                setShowForm((prev) => !prev);
              }
            }}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#1f4d3a] px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-[#173b2c] cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            {showForm && !editingHomestayId
              ? 'Đóng biểu mẫu'
              : 'Đăng Homestay mới'}
          </button>
        </div>
      </div>

      {successMsg && (
        <div className="mt-4 flex items-center gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm font-medium text-emerald-800">
          <CheckCircle2 className="h-5 w-5 shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}
      {deleteError && (
        <div
          role="alert"
          className="mt-4 flex items-center gap-2 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm font-medium text-red-700"
        >
          <AlertCircle className="h-5 w-5 shrink-0" />
          <span>{deleteError}</span>
        </div>
      )}

      {/* Saved Draft Banner when form is closed */}
      {savedDraft && !showForm && (
        <div className="mt-5 flex flex-col justify-between gap-4 rounded-3xl border border-amber-200 bg-amber-50/70 p-5 sm:flex-row sm:items-center">
          <div className="flex items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-amber-100 text-amber-800">
              <FileEdit className="h-5 w-5" />
            </span>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full bg-amber-200/80 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-amber-900">
                  Bản nháp chưa đăng
                </span>
                <span className="inline-flex items-center gap-1 text-xs text-amber-800/80">
                  <Clock className="h-3 w-3" />
                  Lưu lúc{' '}
                  {new Date(savedDraft.savedAt).toLocaleTimeString('vi-VN', {
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </span>
              </div>
              <p className="mt-1 text-sm font-bold text-stone-900">
                {savedDraft.title.trim() || 'Homestay chưa đặt tên'}
              </p>
              <p className="text-xs text-stone-600">
                {savedDraft.city || 'Chưa nhập thành phố'} •{' '}
                {formatVnd(savedDraft.pricePerNight)}/đêm
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => loadDraftIntoForm(savedDraft)}
              className="rounded-xl bg-[#1f4d3a] px-4 py-2 text-xs font-semibold text-white hover:bg-[#173b2c] cursor-pointer"
            >
              Tiếp tục chỉnh sửa
            </button>
            <button
              type="button"
              onClick={() => {
                clearDraft();
                resetFormFields();
              }}
              className="rounded-xl border border-amber-300 bg-white px-3.5 py-2 text-xs font-semibold text-amber-900 hover:bg-amber-100 cursor-pointer"
            >
              Xóa nháp
            </button>
          </div>
        </div>
      )}

      {showForm && (
        <form
          onSubmit={handleSubmitForm}
          className="mt-6 space-y-4 rounded-3xl border border-stone-200 bg-white p-6 shadow-sm"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2.5">
              <h2 className="text-lg font-bold text-stone-900">
                {editingHomestayId
                  ? 'Chỉnh sửa thông tin Homestay'
                  : 'Thông tin Homestay mới'}
              </h2>
              {editingHomestayId && (
                <span className="inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-amber-800">
                  <Pencil className="h-3 w-3" />
                  Đang chỉnh sửa
                </span>
              )}
            </div>
            {!editingHomestayId && autoSavedAt && (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700 border border-emerald-200">
                <CheckCircle2 className="h-3.5 w-3.5" />
                Đã tự động lưu nháp lúc{' '}
                {new Date(autoSavedAt).toLocaleTimeString('vi-VN', {
                  hour: '2-digit',
                  minute: '2-digit',
                  second: '2-digit',
                })}
              </span>
            )}
          </div>

          {error && (
            <div className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-bold text-stone-700">
                Tên Homestay *
              </label>
              <input
                type="text"
                required
                placeholder="Ví dụ: Đồi Mây Pine Villa"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full rounded-xl border border-stone-200 bg-[#faf8f5] px-3.5 py-2.5 text-sm outline-none focus:border-[#1f4d3a] focus:bg-white"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold text-stone-700">
                Tỉnh / Thành phố *
              </label>
              <input
                type="text"
                required
                placeholder="Đà Lạt, Hội An, Đà Nẵng..."
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="w-full rounded-xl border border-stone-200 bg-[#faf8f5] px-3.5 py-2.5 text-sm outline-none focus:border-[#1f4d3a] focus:bg-white"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-bold text-stone-700">
                Mô tả ngắn (hiển thị trên thẻ) *
              </label>
              <input
                type="text"
                required
                placeholder="Villa view thung lũng yên tĩnh, sân BBQ riêng"
                value={subtitle}
                onChange={(e) => setSubtitle(e.target.value)}
                className="w-full rounded-xl border border-stone-200 bg-[#faf8f5] px-3.5 py-2.5 text-sm outline-none focus:border-[#1f4d3a] focus:bg-white"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold text-stone-700">
                Địa chỉ cụ thể *
              </label>
              <input
                type="text"
                required
                placeholder="Phường 3, TP. Đà Lạt, Lâm Đồng"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                className="w-full rounded-xl border border-stone-200 bg-[#faf8f5] px-3.5 py-2.5 text-sm outline-none focus:border-[#1f4d3a] focus:bg-white"
              />
            </div>
          </div>

          {/* Optional GPS Coordinates + Live Google Maps Preview */}
          <div className="rounded-2xl border border-stone-200/80 bg-[#faf8f5] p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-xs font-bold text-stone-800">
                  Vị trí trên Google Maps{' '}
                  <span className="font-normal text-stone-400">
                    (Tọa độ GPS tùy chọn — nếu bỏ trống sẽ tự định vị theo địa chỉ)
                  </span>
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowMapPreview((prev) => !prev)}
                className="inline-flex items-center gap-1 rounded-lg border border-[#1f4d3a]/30 bg-white px-3 py-1.5 text-xs font-semibold text-[#1f4d3a] hover:bg-[#1f4d3a]/5 cursor-pointer"
              >
                <MapPin className="h-3.5 w-3.5" />
                {showMapPreview ? 'Ẩn bản đồ' : 'Xem trước Google Maps'}
              </button>
            </div>

            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <input
                type="text"
                placeholder="Vĩ độ (Lat) — VD: 11.9267"
                value={latInput}
                onChange={(e) => setLatInput(e.target.value)}
                className="w-full rounded-xl border border-stone-200 bg-white px-3 py-2 text-xs outline-none focus:border-[#1f4d3a]"
              />
              <input
                type="text"
                placeholder="Kinh độ (Lng) — VD: 108.4455"
                value={lngInput}
                onChange={(e) => setLngInput(e.target.value)}
                className="w-full rounded-xl border border-stone-200 bg-white px-3 py-2 text-xs outline-none focus:border-[#1f4d3a]"
              />
            </div>

            {showMapPreview && (address.trim() || city.trim() || (latInput.trim() && lngInput.trim())) && (
              <div className="mt-3">
                <GoogleMapEmbed
                  title={title.trim() || 'Vị trí Homestay mới'}
                  address={address.trim() || city.trim()}
                  city={city}
                  location={
                    latInput.trim() &&
                    lngInput.trim() &&
                    Number.isFinite(Number(latInput)) &&
                    Number.isFinite(Number(lngInput))
                      ? { lat: Number(latInput), lng: Number(lngInput) }
                      : undefined
                  }
                  heightClass="h-64"
                />
              </div>
            )}
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-stone-700">
              Mô tả chi tiết *
            </label>
            <textarea
              rows={3}
              required
              placeholder="Giới thiệu không gian, trải nghiệm nổi bật và điểm tham quan gần đó..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full rounded-xl border border-stone-200 bg-[#faf8f5] px-3.5 py-2.5 text-sm outline-none focus:border-[#1f4d3a] focus:bg-white"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-bold text-stone-700">
                Loại hình
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as HomestayCategory)}
                className="w-full rounded-xl border border-stone-200 bg-[#faf8f5] px-3 py-2.5 text-sm outline-none"
              >
                {Object.entries(CATEGORY_LABELS).map(([k, label]) => (
                  <option key={k} value={k}>
                    {label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold text-stone-700">
                Tối đa khách
              </label>
              <input
                type="number"
                min={1}
                max={30}
                value={maxGuests}
                onChange={(e) => setMaxGuests(Number(e.target.value))}
                className="w-full rounded-xl border border-stone-200 bg-[#faf8f5] px-3 py-2.5 text-sm outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold text-stone-700">
                Phòng ngủ / Phòng tắm
              </label>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="number"
                  min={1}
                  max={20}
                  value={bedrooms}
                  onChange={(e) => setBedrooms(Number(e.target.value))}
                  className="w-full rounded-xl border border-stone-200 bg-[#faf8f5] px-3 py-2.5 text-sm outline-none"
                />
                <input
                  type="number"
                  min={1}
                  max={20}
                  value={bathrooms}
                  onChange={(e) => setBathrooms(Number(e.target.value))}
                  className="w-full rounded-xl border border-stone-200 bg-[#faf8f5] px-3 py-2.5 text-sm outline-none"
                />
              </div>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-bold text-stone-700">
                Giá / đêm (VND)
              </label>
              <div className="relative">
                <input
                  type="text"
                  inputMode="numeric"
                  required
                  placeholder="900,000"
                  value={formatWithCommas(pricePerNight)}
                  onChange={(e) =>
                    setPricePerNight(parseCurrencyInput(e.target.value))
                  }
                  className="w-full rounded-xl border border-stone-200 bg-[#faf8f5] py-2.5 pl-3.5 pr-8 text-sm font-semibold text-stone-900 outline-none focus:border-[#1f4d3a] focus:bg-white"
                />
                <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs font-semibold text-stone-400">
                  đ
                </span>
              </div>
              <p className="mt-1.5 text-xs leading-relaxed font-medium text-[#1f4d3a]">
                Bằng chữ: {numberToVietnameseWords(pricePerNight)}
              </p>
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold text-stone-700">
                Phí dọn dẹp (VND)
              </label>
              <div className="relative">
                <input
                  type="text"
                  inputMode="numeric"
                  placeholder="100,000"
                  value={cleaningFee === 0 ? '0' : formatWithCommas(cleaningFee)}
                  onChange={(e) =>
                    setCleaningFee(parseCurrencyInput(e.target.value))
                  }
                  className="w-full rounded-xl border border-stone-200 bg-[#faf8f5] py-2.5 pl-3.5 pr-8 text-sm font-semibold text-stone-900 outline-none focus:border-[#1f4d3a] focus:bg-white"
                />
                <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs font-semibold text-stone-400">
                  đ
                </span>
              </div>
              <p className="mt-1.5 text-xs leading-relaxed font-medium text-stone-500">
                Bằng chữ:{' '}
                {cleaningFee === 0
                  ? 'Miễn phí (Không đồng)'
                  : numberToVietnameseWords(cleaningFee)}
              </p>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-bold text-stone-700">
                Nhãn nổi bật
              </label>
              <input
                type="text"
                value={highlightTag}
                onChange={(e) => setHighlightTag(e.target.value)}
                className="w-full rounded-xl border border-stone-200 bg-[#faf8f5] px-3.5 py-2 text-sm outline-none"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-bold text-stone-700">
                Tiện nghi
              </label>
              <div className="flex flex-wrap gap-1.5">
                {ALL_AMENITIES.map((key) => {
                  const active = amenities.includes(key);
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => toggleAmenity(key)}
                      className={`rounded-full border px-2.5 py-1 text-[11px] font-semibold cursor-pointer ${
                        active
                          ? 'border-[#1f4d3a] bg-[#1f4d3a] text-white'
                          : 'border-stone-200 bg-white text-stone-600'
                      }`}
                    >
                      {AMENITY_LABELS[key]}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

            <ImageGalleryPicker
              images={images}
              coverImageUrl={coverImageUrl}
              onChange={(nextImgs, nextCover) => {
                setImages(nextImgs);
                setCoverImageUrl(nextCover);
              }}
            />

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-stone-100 pt-4">
            {editingHomestayId ? (
              <span className="text-xs text-stone-500">
                Các thay đổi sẽ được cập nhật trực tiếp lên trang hiển thị khách hàng.
              </span>
            ) : (
              <button
                type="button"
                onClick={() => {
                  clearDraft();
                  resetFormFields();
                }}
                className="text-xs font-semibold text-stone-500 hover:text-red-600 cursor-pointer"
              >
                Xóa trắng &amp; hủy nháp
              </button>
            )}

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={editingHomestayId ? cancelEditMode : () => setShowForm(false)}
                className="rounded-xl border border-stone-200 px-4 py-2.5 text-sm font-semibold text-stone-600 hover:bg-stone-50 cursor-pointer"
              >
                {editingHomestayId ? 'Hủy chỉnh sửa' : 'Đóng'}
              </button>
              {!editingHomestayId && (
                <button
                  type="button"
                  onClick={handleSaveDraftClick}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#1f4d3a]/30 bg-[#1f4d3a]/5 px-4 py-2.5 text-sm font-semibold text-[#1f4d3a] transition-colors hover:bg-[#1f4d3a]/10 cursor-pointer"
                >
                  <Save className="h-4 w-4" />
                  Lưu nháp
                </button>
              )}
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center gap-2 rounded-xl bg-[#1f4d3a] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#173b2c] disabled:opacity-50 cursor-pointer"
              >
                {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                {editingHomestayId ? 'Lưu thay đổi' : 'Đăng Homestay'}
              </button>
            </div>
          </div>
        </form>
      )}

      {/* Host's Homestay List */}
      <div className="mt-6">
        {fetching ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-44 animate-pulse rounded-2xl bg-stone-200/70" />
            ))}
          </div>
        ) : items.length === 0 ? (
          <div className="rounded-3xl border border-stone-200 bg-white p-12 text-center">
            <p className="text-sm font-medium text-stone-500">
              Bạn chưa đăng homestay nào. Bấm &ldquo;Đăng Homestay mới&rdquo; để bắt đầu đón khách!
            </p>
          </div>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {items.map((h) => (
              <div
                key={h.id}
                className={`overflow-hidden rounded-2xl border bg-white shadow-xs transition-all ${
                  editingHomestayId === h.id
                    ? 'border-[#1f4d3a] ring-2 ring-[#1f4d3a]/25'
                    : 'border-stone-200/80'
                }`}
              >
                <div
                  className={`relative flex h-36 flex-col justify-between bg-gradient-to-br ${h.coverGradient} p-4 text-white overflow-hidden`}
                >
                  {(h.coverImageUrl || h.images?.[0]) && (
                    <>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={h.coverImageUrl || h.images?.[0]}
                        alt={h.title}
                        className="absolute inset-0 h-full w-full object-cover"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/65 via-black/20 to-black/25" />
                    </>
                  )}
                  <div className="relative z-10 flex items-center justify-between gap-2">
                    <span className="w-fit rounded-full bg-white/20 px-2.5 py-0.5 text-[11px] font-semibold backdrop-blur-xs">
                      {CATEGORY_LABELS[h.category]}
                    </span>
                    {h.images && h.images.length > 0 && (
                      <span className="rounded-full bg-black/40 px-2 py-0.5 text-[10px] font-semibold backdrop-blur-xs">
                        {h.images.length} ảnh
                      </span>
                    )}
                  </div>
                  <p className="relative z-10 flex items-center gap-1 text-xs font-medium">
                    <MapPin className="h-3.5 w-3.5" />
                    {h.city}
                  </p>
                </div>
                <div className="p-4">
                  <Link
                    href={`/homestays/${h.id}`}
                    className="font-bold text-stone-900 hover:text-[#1f4d3a]"
                  >
                    {h.title}
                  </Link>
                  <p className="mt-1 line-clamp-1 text-xs text-stone-500">
                    {h.address}
                  </p>
                  <div className="mt-3 flex items-center justify-between border-t border-stone-100 pt-3">
                    <span className="text-sm font-extrabold text-[#1f4d3a]">
                      {formatVnd(h.pricePerNight)}/đêm
                    </span>
                    <div className="flex items-center gap-1.5">
                      <Link
                        href={`/homestays/${h.id}`}
                        className="rounded-lg px-2 py-1 text-xs font-semibold text-stone-600 hover:bg-stone-100 hover:text-[#1f4d3a]"
                      >
                        Xem
                      </Link>
                      <button
                        type="button"
                        onClick={() => startEditHomestay(h)}
                        title="Chỉnh sửa homestay"
                        className="inline-flex items-center gap-1 rounded-lg border border-[#1f4d3a]/25 bg-[#1f4d3a]/5 px-2.5 py-1 text-xs font-semibold text-[#1f4d3a] hover:bg-[#1f4d3a]/15 cursor-pointer"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                        Chỉnh sửa
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(h.id)}
                        title="Xóa homestay"
                        aria-label={`Xóa ${h.title}`}
                        disabled={deletingId !== null}
                        className="rounded-lg p-1.5 text-stone-400 hover:bg-red-50 hover:text-red-600 cursor-pointer"
                      >
                        {deletingId === h.id ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <Trash2 className="h-4 w-4" />
                        )}
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
