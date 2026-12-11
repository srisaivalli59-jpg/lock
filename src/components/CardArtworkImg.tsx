import React, { useEffect, useRef, useState } from 'react';
import type { DeskTheme } from '../utils/themeStorage';
import {
  type ArtworkItemDescriptor,
  getCardArtworkUrl,
  hasCardArtworkAsset,
  loadItemArtwork,
  subscribeArtworkCache,
} from './cardArtwork';
import { TopicIconSvg } from './Doodles';

interface CardArtworkVisualProps {
  item: ArtworkItemDescriptor & { accentColor?: string };
  alt?: string;
  decorative?: boolean;
  deskTheme?: DeskTheme;
  imgClassName?: string;
  svgClassName?: string;
  sizeClass?: string;
  fallbackSizeClass?: string;
  shimmerClassName?: string;
}

/**
 * Renders watercolor PNG artwork with on-demand dynamic lazy loading, `decoding="async"`,
 * lightweight warm-paper shimmer placeholder while loading, and clean `mix-blend-multiply`
 * onto guaranteed light-parchment card faces across all themes.
 * Falls back immediately to `TopicIconSvg` for Colors splashes, Custom Topic ink badges, or load failures.
 */
export function CardArtworkVisual({
  item,
  alt,
  decorative = false,
  imgClassName,
  svgClassName,
  sizeClass,
  fallbackSizeClass,
  shimmerClassName,
}: CardArtworkVisualProps) {
  const resolvedImgClass = imgClassName ?? sizeClass ?? 'w-12 h-12';
  const resolvedSvgClass = svgClassName ?? fallbackSizeClass ?? resolvedImgClass;

  const hasRaster = hasCardArtworkAsset(item);
  const [url, setUrl] = useState<string | null>(() => getCardArtworkUrl(item));
  const [decodedUrl, setDecodedUrl] = useState<string | null>(() => getCardArtworkUrl(item));
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);

  useEffect(() => {
    const sync = () => {
      const cached = getCardArtworkUrl(item);
      setUrl(cached);
    };

    sync();
    const unsub = subscribeArtworkCache(sync);

    if (hasRaster && !getCardArtworkUrl(item)) {
      void loadItemArtwork(item).then((loaded) => {
        if (loaded) setUrl(loaded);
      });
    }

    return unsub;
  }, [hasRaster, item.id, item.itemId, item.iconKey, item.label]);

  useEffect(() => {
    if (!url) return;
    const img = imgRef.current;
    if (img && img.complete && img.naturalWidth > 0) {
      setDecodedUrl(url);
    }
  }, [url]);

  if (!hasRaster || (url && failedUrl === url)) {
    return (
      <TopicIconSvg
        iconKey={item.iconKey ?? 'custom-star'}
        color={item.accentColor ?? '#2563EB'}
        label={item.label}
        className={resolvedSvgClass}
      />
    );
  }

  const isReady = Boolean(url && decodedUrl === url);

  return (
    <span className={`relative inline-flex items-center justify-center ${resolvedImgClass}`}>
      {!isReady && (
        <span
          aria-hidden="true"
          data-testid="artwork-shimmer"
          className={`paper-art-shimmer absolute inset-1 rounded-lg ${shimmerClassName ?? ''}`}
        />
      )}
      {url && (
        <img
          ref={imgRef}
          src={url}
          alt={decorative ? '' : alt ?? item.label ?? ''}
          aria-hidden={decorative ? true : undefined}
          decoding="async"
          referrerPolicy="no-referrer"
          draggable={false}
          onLoad={() => setDecodedUrl(url)}
          onError={() => setFailedUrl(url)}
          className={`w-full h-full max-w-full max-h-full object-contain pointer-events-none select-none mix-blend-multiply transition-opacity duration-150 ${
            isReady ? 'opacity-100' : 'opacity-0'
          }`}
        />
      )}
    </span>
  );
}
