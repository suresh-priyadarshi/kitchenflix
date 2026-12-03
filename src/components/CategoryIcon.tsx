// Category icon: custom SVG (sanitized) if set, otherwise the emoji.
export function CategoryIcon({
  emoji,
  svg,
  size = 20,
  className = '',
}: {
  emoji: string;
  svg?: string;
  size?: number;
  className?: string;
}) {
  if (svg) {
    return (
      <span
        aria-hidden="true"
        className={`kf-svg-icon inline-flex shrink-0 items-center justify-center ${className}`}
        style={{ width: size, height: size }}
        dangerouslySetInnerHTML={{ __html: svg }}
      />
    );
  }
  return (
    <span aria-hidden="true" className={`inline-block shrink-0 text-center ${className}`} style={{ fontSize: size, lineHeight: 1 }}>
      {emoji}
    </span>
  );
}
