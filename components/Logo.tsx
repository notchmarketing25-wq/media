// شعار Ceen — علامتين صح (✓✓) زي علامات الواتساب: الأولى بلون البراند والتانية أزرق فاتح + اسم Ceen
export function Mark({ className = "h-10", label = "#22D07A", second = "#34B7F1" }: { className?: string; label?: string; second?: string }) {
  return (
    <svg viewBox="0 0 76 56" className={className} aria-hidden fill="none" strokeLinecap="round" strokeLinejoin="round" strokeWidth="9">
      <path d="M4 30 L19 45 L44 12" stroke={label} />
      <path d="M26 30 L41 45 L66 12" stroke={second} />
    </svg>
  );
}
export function Logo({ className = "h-10", label = "#22D07A", text = "#fff" }: { className?: string; label?: string; text?: string }) {
  return (
    <svg viewBox="0 0 200 64" className={`${className} w-auto shrink-0`} style={{ direction: "ltr" }} role="img" aria-label="Ceen">
      <g transform="translate(2 8) scale(.8)" fill="none" strokeLinecap="round" strokeLinejoin="round" strokeWidth="9">
        <path d="M4 30 L19 45 L44 12" stroke={label} />
        <path d="M26 30 L41 45 L66 12" stroke="#34B7F1" />
      </g>
      <text x="68" y="46" direction="ltr" textAnchor="start" fontFamily="Montserrat, Arial Black, sans-serif" fontWeight="900" fontSize="42" letterSpacing="-1" fill={text}>Ceen</text>
    </svg>
  );
}
