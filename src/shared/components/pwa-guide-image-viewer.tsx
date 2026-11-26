"use client";

import Image from "next/image";
import { X } from "lucide-react";
import { Dialog, DialogContent } from "@/shared/components/ui/dialog";
import type { PortalProps } from "@/shared/types/portal.types";

export interface PwaGuideImageViewerData {
  imageSrc: string;
  width: number;
  height: number;
}

// Image viewer for the PWA install guide. Rendered as its own portal stacked
// on top of the guide, so the shared backdrop dims the guide below it.
// Uses the shared Dialog, so it inherits the modal open/close animation.
// No card background: the DialogContent is transparent, only the image shows.
export function PwaGuideImageViewer({
  isOpen,
  onDismiss,
  data,
}: PortalProps<PwaGuideImageViewerData>) {
  return (
    <Dialog
      open={isOpen}
      onOpenChange={(open) => {
        if (!open) onDismiss?.();
      }}
    >
      <DialogContent
        showCloseButton={false}
        className="bg-transparent p-0 shadow-none sm:max-w-5xl"
      >
        <div className="relative">
          {data?.imageSrc && (
            <Image
              src={data.imageSrc}
              alt=""
              width={data.width}
              height={data.height}
              className="max-h-[85vh] w-auto max-w-[92vw] rounded-2xl object-contain shadow-2xl"
            />
          )}
          <button
            type="button"
            onClick={() => onDismiss?.()}
            aria-label="Đóng"
            className="absolute top-3 right-3 rounded-full bg-card p-2 text-foreground shadow-lg hover:bg-muted transition-colors cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
