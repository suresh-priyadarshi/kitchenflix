import { getAllProducts } from '@/lib/data';
import { splitProductEmbeds } from '@/lib/markdown';
import { Prose } from './Prose';
import { ProductMiniCard } from './ProductMiniCard';

// Renders editor content (or Markdown) and turns [[product:slug]] markers into live product cards.
// Use this instead of <Prose> anywhere the admin can insert a product card.
export async function Content({ markdown, className = '' }: { markdown: string; className?: string }) {
  if (!markdown) return null;
  if (!/\[\[product:/i.test(markdown)) return <Prose markdown={markdown} className={className} />;

  const [parts, products] = [splitProductEmbeds(markdown), await getAllProducts()];
  return (
    <>
      {parts.map((part, i) => {
        if (part.type === 'md') return part.text.trim() ? <Prose key={i} markdown={part.text} className={className} /> : null;
        const p = products.find((x) => x.slug === part.slug);
        return p ? <ProductMiniCard key={i} p={p} /> : null;
      })}
    </>
  );
}
