import type { Metadata } from 'next';
import { getSettings } from '@/lib/settings';

interface SocialMetadataOptions {
  title: string;
  description: string;
  path: string;
  image?: string;
  type?: 'website' | 'article';
  publishedTime?: string;
  modifiedTime?: string;
  titleIncludesSiteName?: boolean;
}

function absoluteHttpUrl(value: string | undefined, base?: URL): string | undefined {
  if (!value) return undefined;
  try {
    const url = base ? new URL(value, base) : new URL(value);
    return url.protocol === 'https:' || url.protocol === 'http:' ? url.toString() : undefined;
  } catch {
    return undefined;
  }
}

/** Build consistent social preview metadata using the page's canonical URL and image. */
export async function socialMetadata(options: SocialMetadataOptions): Promise<Pick<Metadata, 'openGraph' | 'twitter'>> {
  const settings = await getSettings();
  let base: URL | undefined;
  try {
    const parsed = new URL(settings.site_url);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') base = parsed;
  } catch {
    // If the configured site URL is invalid, omit absolute URLs from social metadata.
  }

  const title = options.titleIncludesSiteName ? options.title : `${options.title} | ${settings.site_name}`;
  const url = absoluteHttpUrl(options.path, base);
  const image = absoluteHttpUrl(options.image || settings.og_image, base);
  const images = image ? [{ url: image, alt: title }] : undefined;

  const openGraph: NonNullable<Metadata['openGraph']> = options.type === 'article'
    ? {
        type: 'article',
        title,
        description: options.description,
        url,
        siteName: settings.site_name,
        locale: 'en_IN',
        publishedTime: options.publishedTime,
        modifiedTime: options.modifiedTime,
        images,
      }
    : {
        type: 'website',
        title,
        description: options.description,
        url,
        siteName: settings.site_name,
        locale: 'en_IN',
        images,
      };

  return {
    openGraph,
    twitter: {
      card: image ? 'summary_large_image' : 'summary',
      title,
      description: options.description,
      images: image ? [image] : undefined,
    },
  };
}
