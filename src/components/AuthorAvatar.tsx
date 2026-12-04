// Round author picture, or a person icon when no photo is set.
export function AuthorAvatar({ name, photo, size = 28 }: { name: string; photo?: string; size?: number }) {
  if (photo) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={photo} alt={name} width={size} height={size} className="shrink-0 rounded-full object-cover" style={{ width: size, height: size }} />;
  }
  return (
    <span
      aria-hidden="true"
      className="inline-grid shrink-0 place-items-center rounded-full bg-amber-100 text-amber-700"
      style={{ width: size, height: size }}
    >
      <svg width={size * 0.58} height={size * 0.58} viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="10" cy="6.5" r="3.2" />
        <path d="M3.5 17c.6-3.2 3.3-5 6.5-5s5.9 1.8 6.5 5" />
      </svg>
    </span>
  );
}
