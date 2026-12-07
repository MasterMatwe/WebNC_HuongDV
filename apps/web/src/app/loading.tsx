import { Loader2 } from 'lucide-react';

export default function GlobalLoading() {
  return (
    <div className="mx-auto flex min-h-[60vh] max-w-6xl flex-col items-center justify-center gap-3 px-4">
      <Loader2 className="h-8 w-8 animate-spin text-[#1f4d3a]" />
      <p className="text-sm font-medium text-stone-500">
        Đang tải không gian nghỉ dưỡng...
      </p>
    </div>
  );
}
