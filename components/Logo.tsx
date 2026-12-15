// شعار NOTCH Media — N + كلاكيت + عدسة كاميرا (إعادة رسم SVG من ملف البراند)
export function Logo({ className = "h-10", label = "#0D0F0E", text = "#fff" }: { className?: string; label?: string; text?: string }) {
  return (
    <svg viewBox="0 0 200 150" className={className} role="img" aria-label="NOTCH Media">
      <g transform="rotate(-10 60 40)">
        <rect x="5" y="14" width="118" height="34" fill={label} />
        <text x="64" y="40" textAnchor="middle" fontFamily="Montserrat, Arial Black, sans-serif" fontWeight="900" fontSize="26" letterSpacing="3" fill={text}>MEDIA</text>
      </g>
      <path d="M5 62 H62 L100 140 H5 Z" fill={label} />
      <path d="M80 62 H165 V140 H122 Z" fill={label} transform="translate(0 0)" />
      <path d="M170 74 L195 60 V142 L170 130 Z" fill={label} />
    </svg>
  );
}
