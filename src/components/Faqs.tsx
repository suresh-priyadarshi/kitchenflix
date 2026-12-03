import type { Faq } from '@/lib/types';

export function Faqs({ faqs, title = 'Frequently asked questions' }: { faqs: Faq[]; title?: string }) {
  if (!faqs.length) return null;
  return (
    <section id="faq" className="scroll-mt-28 space-y-2">
      <h2 className="text-base font-extrabold text-slate-900">{title}</h2>
      <div className="divide-y divide-slate-100 overflow-hidden rounded-2xl border border-slate-200 bg-white">
        {faqs.map((f) => (
          <details key={f.q} className="group px-4 py-2.5">
            <summary className="cursor-pointer list-none text-[13px] font-semibold text-slate-900 marker:hidden">
              <span className="mr-2 text-amber-600 group-open:hidden">+</span>
              <span className="mr-2 hidden text-amber-600 group-open:inline">−</span>
              {f.q}
            </summary>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-600">{f.a}</p>
          </details>
        ))}
      </div>
    </section>
  );
}

export function faqJsonLd(faqs: Faq[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faqs.map((f) => ({
      '@type': 'Question',
      name: f.q,
      acceptedAnswer: { '@type': 'Answer', text: f.a },
    })),
  };
}
