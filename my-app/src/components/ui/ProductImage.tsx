import { useState } from "react";
import { cn } from "@/lib/utils";

export interface ProductImageProps {
  src?: string | null;
  alt: string;
  className?: string;
}

/**
 * Renders a lazy-loaded product image filling its parent container, falling
 * back to a neutral muted block when `src` is missing or fails to load.
 */
export function ProductImage({ src, alt, className }: ProductImageProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);

  if (!src || failedSrc === src) {
    return (
      <div role="img" aria-label={alt} className="h-full w-full bg-muted" />
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      loading="lazy"
      onError={() => setFailedSrc(src)}
      className={cn("h-full w-full object-cover", className)}
    />
  );
}
