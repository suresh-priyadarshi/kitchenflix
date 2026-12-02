import type { Faq } from '@/lib/types';

export function Faqs({ faqs, title = 'Frequently asked questions' }: { faqs: Faq[]; title?: string }) {
  if (!faqs.length) return null;
  return (
    <section id="faq" className="space-y-3">
      <h2 className="text-xl font-bold text-slate-900">{title}</h2>
      <div className="divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white">
        {faqs.map((f) => (
          <details key={f.q} className="group p-4">
            <summary className="cursor-pointer list-none text-sm font-semibold text-slate-900 marker:hidden">
              <span className="mr-2 text-amber-600 group-open:hidden">+</span>
              <span className="mr-2 hidden text-amber-600 group-open:inline">−</span>
              {f.q}
            </summary>
            <p className="mt-2 text-sm text-slate-600">{f.a}</p>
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
