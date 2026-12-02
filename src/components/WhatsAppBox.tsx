export function WhatsAppBox({ url, title, text }: { url: string; title: string; text: string }) {
  if (!url) return null;
  return (
    <section className="rounded-2xl border border-emerald-200 bg-emerald-50 p-6 md:flex md:items-center md:justify-between md:gap-6">
      <div>
        <p className="text-xs font-bold uppercase tracking-wider text-emerald-700">WhatsApp channel</p>
        <h2 className="mt-1 text-xl font-bold text-slate-900">{title}</h2>
        <p className="mt-1 text-sm text-slate-600">{text}</p>
      </div>
      <a
        href={url}
        target="_blank"
        rel="noopener"
        className="mt-4 inline-block shrink-0 rounded-xl bg-emerald-600 px-5 py-3 text-sm font-bold text-white hover:bg-emerald-500 md:mt-0"
      >
        Follow on WhatsApp
      </a>
    </section>
  );
}
