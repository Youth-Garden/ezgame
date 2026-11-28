'use client';

import { PwaGuideImageViewer } from '@/shared/components/pwa-guide-image-viewer';
import { Button } from '@/shared/components/ui/button';
import { Card } from '@/shared/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/shared/components/ui/dialog';
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from '@/shared/components/ui/tabs';
import { usePortal } from '@/shared/hooks/use-portal';
import type { InstallPlatformTab } from '@/shared/hooks/use-pwa-install';
import type { PortalProps } from '@/shared/types/portal.types';
import { useTranslations } from 'next-intl';
import Image from 'next/image';
import { useEffect, useState } from 'react';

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
  width: number;
  height: number;
}

export function PwaInstallDialog({
  isOpen,
  onDismiss,
  data,
}: PortalProps<PwaInstallDialogData>) {
  const t = useTranslations('profile');

  const resolveInitialTab = (): InstallPlatformTab => {
    if (data?.recommendedPlatform) return data.recommendedPlatform;
    if (data?.isIos) return 'ios';
    if (data?.isAndroid) return 'android';
    return 'desktop';
  };

  const [activeTab, setActiveTab] =
    useState<InstallPlatformTab>(resolveInitialTab);

  // The image viewer is its own portal stacked on top of the guide, so the
  // shared backdrop dims the guide below it, and Esc / backdrop click close
  // only the viewer (PortalRenderer always dismisses the top-most portal).
  const [presentViewer, , isViewerOpen] = usePortal(PwaGuideImageViewer, {
    key: 'pwa-guide-image-viewer',
  });

  useEffect(() => {
    if (isOpen) {
      setActiveTab(resolveInitialTab());
    }
  }, [isOpen, data?.recommendedPlatform, data?.isIos, data?.isAndroid]);

  // Real pixel size of each guide image, so thumbnails and the viewer keep
  // the right aspect (measured 2026-11-27: desktop images are landscape
  // 1920x1280, mobile ones portrait — ios 1152x2048, 1152x2048, 1008x2128;
  // android 1280x1920, 1152x2048, 1120x2240).
  const platformSteps: Record<InstallPlatformTab, GuideStep[]> = {
    ios: [
      {
        stepNumber: '1',
        text: t('pwaIosStep1'),
        imageSrc: '/images/pwa-guide/ios-step1.png',
        width: 1152,
        height: 2048,
      },
      {
        stepNumber: '2',
        text: t('pwaIosStep2'),
        imageSrc: '/images/pwa-guide/ios-step2.png',
        width: 1152,
        height: 2048,
      },
      {
        stepNumber: '3',
        text: t('pwaIosStep3'),
        imageSrc: '/images/pwa-guide/ios-step3.png',
        width: 1008,
        height: 2128,
      },
    ],
    android: [
      {
        stepNumber: '1',
        text: t('pwaAndroidStep1'),
        imageSrc: '/images/pwa-guide/android-step1.png',
        width: 1280,
        height: 1920,
      },
      {
        stepNumber: '2',
        text: t('pwaAndroidStep2'),
        imageSrc: '/images/pwa-guide/android-step2.png',
        width: 1152,
        height: 2048,
      },
      {
        stepNumber: '3',
        text: t('pwaAndroidStep3'),
        imageSrc: '/images/pwa-guide/android-step3.png',
        width: 1120,
        height: 2240,
      },
    ],
    desktop: [
      {
        stepNumber: '1',
        text: t('pwaDesktopStep1'),
        imageSrc: '/images/pwa-guide/desktop-step1.png',
        width: 1920,
        height: 1280,
      },
      {
        stepNumber: '2',
        text: t('pwaDesktopStep2'),
        imageSrc: '/images/pwa-guide/desktop-step2.png',
        width: 1920,
        height: 1280,
      },
      {
        stepNumber: '3',
        text: t('pwaDesktopStep3'),
        imageSrc: '/images/pwa-guide/desktop-step3.png',
        width: 1920,
        height: 1280,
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
        className="sm:w-[32rem] sm:max-w-lg overflow-y-hidden transition-[width] duration-300 ease-[cubic-bezier(0.16,1,0.3,1)]"
      >
        <DialogHeader className="items-center text-center pb-2 shrink-0">
          <DialogTitle className="text-lg font-bold tracking-tight">
            {t('pwaGuideTitle')}
          </DialogTitle>
        </DialogHeader>

        <Tabs
          value={activeTab}
          onValueChange={(value) => setActiveTab(value as InstallPlatformTab)}
          className="w-full flex-1 min-h-0 flex flex-col pt-1"
        >
          <TabsList className="grid w-full grid-cols-3 rounded-xl shrink-0">
            <TabsTrigger value="ios">{t('pwaTabIos')}</TabsTrigger>
            <TabsTrigger value="android">{t('pwaTabAndroid')}</TabsTrigger>
            <TabsTrigger value="desktop">{t('pwaTabDesktop')}</TabsTrigger>
          </TabsList>

          {(['ios', 'android', 'desktop'] as InstallPlatformTab[]).map(
            (platform) => (
              <TabsContent
                key={platform}
                value={platform}
                className="mt-3 space-y-2.5 flex-1 min-h-0 overflow-y-auto pr-1"
              >
                {platformSteps[platform].map((item, index) => (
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
                          images: platformSteps[platform].map((step) => ({
                            src: step.imageSrc,
                            alt: step.text,
                            width: step.width,
                            height: step.height,
                          })),
                          initialIndex: index,
                        })
                      }
                      aria-label={item.text}
                      className="flex w-full cursor-zoom-in justify-center rounded-xl focus-visible:outline-2 focus-visible:outline-ring"
                    >
                      <div
                        className="relative overflow-hidden rounded-xl bg-background"
                        style={{
                          aspectRatio: `${item.width} / ${item.height}`,
                          width: `min(100%, ${Math.round((400 * item.width) / item.height)}px)`,
                        }}
                      >
                        <Image
                          src={item.imageSrc}
                          alt={item.text}
                          width={item.width}
                          height={item.height}
                          sizes="(max-width: 640px) 90vw, 480px"
                          className="pointer-events-none h-full w-full rounded-xl object-contain"
                        />
                      </div>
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
            {t('pwaGotIt')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
