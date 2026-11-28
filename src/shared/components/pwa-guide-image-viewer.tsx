"use client";

import { Dialog, DialogContent } from "@/shared/components/ui/dialog";
import type { PortalProps } from "@/shared/types/portal.types";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import Image from "next/image";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type MouseEvent,
  type TouchEvent,
} from "react";

export interface PwaGuideImage {
  src: string;
  alt: string;
  width: number;
  height: number;
}

export interface PwaGuideImageViewerData {
  images: PwaGuideImage[];
  initialIndex: number;
  // Legacy single-image shape (kept working: treated as a one-item list).
  imageSrc?: string;
  width?: number;
  height?: number;
}

// Gallery viewer for the PWA install guide. Rendered as its own portal
// stacked on top of the guide, so the shared backdrop dims the guide below
// it. Uses the shared Dialog, so it inherits the modal open/close animation.
// No card background: the DialogContent is transparent, only the image shows.
// Prev/next arrows sit OUTSIDE the image (flanking it on desktop, in the
// control row under it on mobile) so they never cover the artwork; keyboard
// (Left/Right) and swipe move between the steps; the thumbnail strip below
// jumps to any step. On desktop the dialog spans almost the full viewport
// width and the stage row uses justify-between, so the prev/next arrows sit
// at the screen edges with the image centered between them; the image area
// reserves the current image's aspect ratio, so nothing jumps while images
// load — the image just fades in. Clicking the empty area
// around the image closes the viewer, like the backdrop — the fixed box is
// much wider than a portrait image, so without this the user would have to
// click far outside the box to dismiss.
export function PwaGuideImageViewer({
  isOpen,
  onDismiss,
  data,
}: PortalProps<PwaGuideImageViewerData>) {
  const images = useMemo<PwaGuideImage[]>(() => {
    if (data?.images?.length) return data.images;
    if (data?.imageSrc) {
      return [
        {
          src: data.imageSrc,
          alt: "",
          width: data.width ?? 800,
          height: data.height ?? 600,
        },
      ];
    }
    return [];
  }, [data]);

  const [index, setIndex] = useState(0);
  const [loaded, setLoaded] = useState(false);

  // The portal reuses this component across opens: jump to the image the
  // caller asked for whenever new data is presented.
  useEffect(() => {
    setIndex(
      Math.min(
        Math.max(data?.initialIndex ?? 0, 0),
        Math.max(images.length - 1, 0),
      ),
    );
  }, [data, images.length]);

  // A new image starts unloaded (fade in once it arrives). The timeout is a
  // safety net so a cached image whose load event fires before React attaches
  // the handler can never stay invisible.
  useEffect(() => {
    setLoaded(false);
    const timer = setTimeout(() => setLoaded(true), 1500);
    return () => clearTimeout(timer);
  }, [index, data]);

  const current = images[index];
  const canPrev = index > 0;
  const canNext = index < images.length - 1;

  const goPrev = useCallback(() => setIndex((i) => Math.max(i - 1, 0)), []);
  const goNext = useCallback(
    () => setIndex((i) => Math.min(i + 1, images.length - 1)),
    [images.length],
  );

  // Clicking the empty area inside the dialog (around the image) closes
  // the viewer, like clicking the backdrop. Only clicks that land directly
  // on the container close it — clicks on the image, arrows, counter or
  // thumbnails bubble from a child target and are ignored.
  const handleEmptyClick = useCallback(
    (event: MouseEvent<HTMLDivElement>) => {
      if (event.target === event.currentTarget) onDismiss?.();
    },
    [onDismiss],
  );

  // Keyboard navigation (Esc is already handled by the shared Dialog).
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "ArrowLeft") goPrev();
      if (event.key === "ArrowRight") goNext();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, goPrev, goNext]);

  // Touch swipe: a horizontal swipe moves to the previous/next image.
  const touchStartXRef = useRef<number | null>(null);
  const handleTouchStart = (event: TouchEvent<HTMLDivElement>) => {
    touchStartXRef.current = event.changedTouches[0].clientX;
  };
  const handleTouchEnd = (event: TouchEvent<HTMLDivElement>) => {
    const startX = touchStartXRef.current;
    touchStartXRef.current = null;
    if (startX === null) return;
    const dx = event.changedTouches[0].clientX - startX;
    if (Math.abs(dx) < 50) return;
    if (dx < 0) goNext();
    else goPrev();
  };

  const arrowClass = (enabled: boolean) =>
    `flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-full bg-card text-foreground shadow-lg transition hover:bg-muted focus-visible:outline-2 ${
      enabled ? "" : "cursor-default opacity-30 hover:bg-card"
    }`;

  const counter = images.length > 0 && (
    <div className="flex shrink-0 items-center gap-2 rounded-full bg-black/50 px-3 py-1 text-xs font-medium text-white backdrop-blur-sm">
      <span className="font-mono">
        {index + 1} / {images.length}
      </span>
      {current?.alt && (
        <span className="max-w-[70vw] truncate">{current.alt}</span>
      )}
    </div>
  );

  return (
    <Dialog
      open={isOpen}
      onOpenChange={(open) => {
        if (!open) onDismiss?.();
      }}
    >
      <DialogContent
        sheetType="fullScreen"
        showCloseButton={false}
        onClick={handleEmptyClick}
        className="bg-transparent p-0 shadow-none sm:h-[90vh] sm:w-[calc(100vw-1rem)] sm:max-w-[calc(100vw-1rem)]"
      >
        <div
          className="flex min-h-0 flex-1 flex-col items-center justify-center gap-3 px-2 py-3 sm:px-4"
          onClick={handleEmptyClick}
        >
          {/* Stage row: arrows flank the image on desktop, never over it. */}
          <div
            className="flex min-h-0 w-full flex-1 items-center justify-center gap-2 sm:justify-between sm:gap-4"
            onClick={handleEmptyClick}
            onTouchStart={handleTouchStart}
            onTouchEnd={handleTouchEnd}
          >
            <button
              type="button"
              onClick={goPrev}
              disabled={!canPrev}
              aria-label="Ảnh trước"
              className={`${arrowClass(canPrev)} hidden sm:flex`}
            >
              <ChevronLeft className="h-5 w-5" />
            </button>

            {current && (
              <div
                className="relative h-[75vh] max-h-full max-w-full transition-[width,height] duration-300 ease-[cubic-bezier(0.16,1,0.3,1)]"
                style={{ aspectRatio: `${current.width} / ${current.height}` }}
              >
                {/* Reserved-space placeholder while the image loads. */}
                <div
                  aria-hidden
                  className="absolute inset-0 animate-pulse rounded-2xl bg-white/10"
                />
                <Image
                  src={current.src}
                  alt={current.alt}
                  width={current.width}
                  height={current.height}
                  sizes="(max-width: 640px) 100vw, 1024px"
                  priority
                  onLoad={() => setLoaded(true)}
                  className={`relative h-full w-full rounded-2xl object-contain shadow-2xl transition-opacity duration-300 ${
                    loaded ? "opacity-100" : "opacity-0"
                  }`}
                />
                <button
                  type="button"
                  onClick={() => onDismiss?.()}
                  aria-label="Đóng"
                  className="absolute right-3 top-3 rounded-full bg-card p-2 text-foreground shadow-lg transition-colors hover:bg-muted cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            )}

            <button
              type="button"
              onClick={goNext}
              disabled={!canNext}
              aria-label="Ảnh sau"
              className={`${arrowClass(canNext)} hidden sm:flex`}
            >
              <ChevronRight className="h-5 w-5" />
            </button>
          </div>

          {/* Control row: on mobile the arrows live here (below the image);
              on desktop only the counter shows. */}
          <div className="flex shrink-0 items-center gap-3">
            <button
              type="button"
              onClick={goPrev}
              disabled={!canPrev}
              aria-label="Ảnh trước"
              className={`${arrowClass(canPrev)} sm:hidden`}
            >
              <ChevronLeft className="h-5 w-5" />
            </button>
            {counter}
            <button
              type="button"
              onClick={goNext}
              disabled={!canNext}
              aria-label="Ảnh sau"
              className={`${arrowClass(canNext)} sm:hidden`}
            >
              <ChevronRight className="h-5 w-5" />
            </button>
          </div>

          {images.length > 1 && (
            <div className="flex max-w-full shrink-0 gap-2 overflow-x-auto px-1 pb-1">
              {images.map((image, i) => (
                <button
                  key={image.src}
                  type="button"
                  onClick={() => setIndex(i)}
                  aria-label={image.alt}
                  aria-current={i === index}
                  style={{
                    aspectRatio: `${image.width} / ${image.height}`,
                  }}
                  className={`h-14 shrink-0 cursor-pointer overflow-hidden rounded-lg transition-all ${
                    i === index
                      ? "opacity-100 ring-2 ring-white"
                      : "opacity-60 hover:opacity-100"
                  }`}
                >
                  <Image
                    src={image.src}
                    alt=""
                    width={image.width}
                    height={image.height}
                    className="h-full w-full rounded-lg object-contain bg-card"
                  />
                </button>
              ))}
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
