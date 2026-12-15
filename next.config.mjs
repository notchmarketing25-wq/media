/** @type {import('next').NextConfig} */
// إعدادات خفيفة على الذاكرة عشان البيلد يعدّي على استضافات محدودة الموارد.
// فحص الأنواع بنعمله قبل الرفع بـ `npm run lint` (tsc --noEmit).
export default {
  poweredByHeader: false,
  images: { unoptimized: true },
  typescript: { ignoreBuildErrors: true },
  eslint: { ignoreDuringBuilds: true },
  productionBrowserSourceMaps: false,
  experimental: { cpus: 1, workerThreads: false, webpackMemoryOptimizations: true, webpackBuildWorker: false },
};
