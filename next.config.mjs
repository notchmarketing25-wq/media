/** @type {import('next').NextConfig} */
// إعدادات خفيفة على الذاكرة عشان البيلد يعدّي على استضافات محدودة الموارد.
// فحص الأنواع بنعمله قبل الرفع بـ `npm run lint` (tsc --noEmit).
export default {
  poweredByHeader: false,
  images: { unoptimized: true },
  typescript: { ignoreBuildErrors: true },
  eslint: { ignoreDuringBuilds: true },
  productionBrowserSourceMaps: false,
  async headers() {
    return [{ source: "/:path*", headers: [
      { key: "X-Frame-Options", value: "SAMEORIGIN" },
      { key: "Content-Security-Policy", value: "frame-ancestors 'self'" },
      { key: "X-Content-Type-Options", value: "nosniff" },
      { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
      { key: "Strict-Transport-Security", value: "max-age=15552000" },
      { key: "Permissions-Policy", value: "camera=(self), microphone=(), geolocation=()" },
    ] }];
  },
  experimental: { cpus: 1, workerThreads: false, webpackMemoryOptimizations: true, webpackBuildWorker: false },
};
