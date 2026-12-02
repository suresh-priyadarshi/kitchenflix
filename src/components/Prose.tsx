import { renderContent } from '@/lib/html';

// Renders editor HTML (sanitized) or legacy Markdown.
export function Prose({ markdown, className = '' }: { markdown: string; className?: string }) {
  return <div className={`kf-prose ${className}`} dangerouslySetInnerHTML={{ __html: renderContent(markdown) }} />;
}
