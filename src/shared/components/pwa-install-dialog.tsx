"use client";

import { PwaGuideImageViewer } from "@/shared/components/pwa-guide-image-viewer";
import { Button } from "@/shared/components/ui/button";
import { Card } from "@/shared/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/shared/components/ui/dialog";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/shared/components/ui/tabs";
import { usePortal } from "@/shared/hooks/use-portal";
import type { InstallPlatformTab } from "@/shared/hooks/use-pwa-install";
import type { PortalProps } from "@/shared/types/portal.types";
import { useTranslations } from "next-intl";
import Image from "next/image";
import { useEffect, useState } from "react";

export interface PwaInstallDialogData {
  isIos?: boolean;
  isSafari?: boolean;
  isAndroid?: boolean;
  recommendedPlatform?: InstallPlatformTab;
}

interface GuideStep {
  stepNumber: string;
  text: string;
  imageSrc: string;
}

export function PwaInstallDialog({
  isOpen,
  onDismiss,
  data,
}: PortalProps<PwaInstallDialogData>) {
  const t = useTranslations("profile");

  const resolveInitialTab = (): InstallPlatformTab => {
    if (data?.recommendedPlatform) return data.recommendedPlatform;
    if (data?.isIos) return "ios";
    if (data?.isAndroid) return "android";
    return "desktop";
  };

  const [activeTab, setActiveTab] =
    useState<InstallPlatformTab>(resolveInitialTab);

  // The image viewer is its own portal stacked on top of the guide, so the
  // shared backdrop dims the guide below it, and Esc / backdrop click close
  // only the viewer (PortalRenderer always dismisses the top-most portal).
  const [presentViewer, , isViewerOpen] = usePortal(PwaGuideImageViewer, {
    key: "pwa-guide-image-viewer",
  });

  useEffect(() => {
    if (isOpen) {
      setActiveTab(resolveInitialTab());
    }
  }, [isOpen, data?.recommendedPlatform, data?.isIos, data?.isAndroid]);

  // Real pixel size of each guide image, so the viewer keeps the right aspect
  // (desktop images are landscape 1920x1280, mobile ones portrait 1152x2048).
  const GUIDE_IMAGE_SIZE: Record<
    InstallPlatformTab,
    { width: number; height: number }
  > = {
    ios: { width: 1152, height: 2048 },
    android: { width: 1152, height: 2048 },
    desktop: { width: 1920, height: 1280 },
  };

  const platformSteps: Record<InstallPlatformTab, GuideStep[]> = {
    ios: [
      {
        stepNumber: "1",
        text: t("pwaIosStep1"),
        imageSrc: "/images/pwa-guide/ios-step1.png",
      },
      {
        stepNumber: "2",
        text: t("pwaIosStep2"),
        imageSrc: "/images/pwa-guide/ios-step2.png",
      },
      {
        stepNumber: "3",
        text: t("pwaIosStep3"),
        imageSrc: "/images/pwa-guide/ios-step3.png",
      },
    ],
    android: [
      {
        stepNumber: "1",
        text: t("pwaAndroidStep1"),
        imageSrc: "/images/pwa-guide/android-step1.png",
      },
      {
        stepNumber: "2",
        text: t("pwaAndroidStep2"),
        imageSrc: "/images/pwa-guide/android-step2.png",
      },
      {
        stepNumber: "3",
        text: t("pwaAndroidStep3"),
        imageSrc: "/images/pwa-guide/android-step3.png",
      },
    ],
    desktop: [
      {
        stepNumber: "1",
        text: t("pwaDesktopStep1"),
        imageSrc: "/images/pwa-guide/desktop-step1.png",
      },
      {
        stepNumber: "2",
        text: t("pwaDesktopStep2"),
        imageSrc: "/images/pwa-guide/desktop-step2.png",
      },
      {
        stepNumber: "3",
        text: t("pwaDesktopStep3"),
        imageSrc: "/images/pwa-guide/desktop-step3.png",
      },
    ],
  };

  return (
    <Dialog
      open={isOpen}
      onOpenChange={(open) => {
        if (!open && isViewerOpen) return;
        if (!open) onDismiss?.();
      }}
    >
      <DialogContent
        sheetType="fullScreen"
        showCloseButton={true}
        className="sm:max-w-lg overflow-y-hidden"
      >
        <DialogHeader className="items-center text-center pb-1 shrink-0">
          <DialogTitle className="text-lg font-bold tracking-tight">
            {t("pwaGuideTitle")}
          </DialogTitle>
        </DialogHeader>

        <Tabs
          value={activeTab}
          onValueChange={(value) => setActiveTab(value as InstallPlatformTab)}
          className="w-full flex-1 min-h-0 flex flex-col"
        >
          <TabsList className="grid w-full grid-cols-3 rounded-xl shrink-0">
            <TabsTrigger value="ios">{t("pwaTabIos")}</TabsTrigger>
            <TabsTrigger value="android">{t("pwaTabAndroid")}</TabsTrigger>
            <TabsTrigger value="desktop">{t("pwaTabDesktop")}</TabsTrigger>
          </TabsList>

          {(["ios", "android", "desktop"] as InstallPlatformTab[]).map(
            (platform) => (
              <TabsContent
                key={platform}
                value={platform}
                className="mt-3 space-y-2.5 flex-1 min-h-0 overflow-y-auto pr-1"
              >
                {platformSteps[platform].map((item) => (
                  <Card
                    key={item.stepNumber}
                    variant="subtle"
                    className="flex flex-col gap-2.5 p-3 rounded-2xl"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-7 h-7 rounded-xl bg-background flex items-center justify-center shrink-0 text-xs font-bold font-mono text-foreground">
                        {item.stepNumber}
                      </div>
                      <span className="text-xs font-medium text-foreground leading-snug">
                        {item.text}
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        presentViewer({
                          imageSrc: item.imageSrc,
                          ...GUIDE_IMAGE_SIZE[platform],
                        })
                      }
                      aria-label={item.text}
                      className="w-full cursor-zoom-in rounded-xl focus-visible:outline-2 focus-visible:outline-ring"
                    >
                      <Image
                        src={item.imageSrc}
                        alt={item.text}
                        width={800}
                        height={600}
                        className="pointer-events-none w-full h-56 rounded-xl object-contain bg-background"
                      />
                    </button>
                  </Card>
                ))}
              </TabsContent>
            ),
          )}
        </Tabs>

        <DialogFooter className="mt-3 shrink-0">
          <Button
            variant="default"
            size="default"
            onClick={() => onDismiss?.()}
            className="w-full sm:w-auto font-semibold"
          >
            {t("pwaGotIt")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
