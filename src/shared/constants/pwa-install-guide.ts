import type { InstallPlatformTab } from "@/shared/hooks/use-pwa-install";

/**
 * One step of the PWA install guide: instruction text plus the guide
 * image shown for it.
 */
export interface GuideStep {
  stepNumber: string;
  text: string;
  imageSrc: string;
  width: number;
  height: number;
}

/**
 * i18n keys of the guide step texts in the `profile` namespace.
 */
type PwaGuideStepKey =
  | "pwaIosStep1"
  | "pwaIosStep2"
  | "pwaIosStep3"
  | "pwaAndroidStep1"
  | "pwaAndroidStep2"
  | "pwaAndroidStep3"
  | "pwaDesktopStep1"
  | "pwaDesktopStep2"
  | "pwaDesktopStep3";

/**
 * Install guide steps per platform. The texts come from the `profile`
 * namespace, so the data is a factory taking the translate function.
 *
 * Real pixel size of each guide image, so thumbnails and the viewer keep
 * the right aspect (measured 2026-11-27: desktop images are landscape
 * 1920x1280, mobile ones portrait — ios 1152x2048, 1152x2048, 1008x2128;
 * android 1280x1920, 1152x2048, 1120x2240).
 */
export function getPlatformSteps(
  t: (key: PwaGuideStepKey) => string,
): Record<InstallPlatformTab, GuideStep[]> {
  return {
    ios: [
      {
        stepNumber: "1",
        text: t("pwaIosStep1"),
        imageSrc: "/images/pwa-guide/ios-step1.png",
        width: 1152,
        height: 2048,
      },
      {
        stepNumber: "2",
        text: t("pwaIosStep2"),
        imageSrc: "/images/pwa-guide/ios-step2.png",
        width: 1152,
        height: 2048,
      },
      {
        stepNumber: "3",
        text: t("pwaIosStep3"),
        imageSrc: "/images/pwa-guide/ios-step3.png",
        width: 1008,
        height: 2128,
      },
    ],
    android: [
      {
        stepNumber: "1",
        text: t("pwaAndroidStep1"),
        imageSrc: "/images/pwa-guide/android-step1.png",
        width: 1280,
        height: 1920,
      },
      {
        stepNumber: "2",
        text: t("pwaAndroidStep2"),
        imageSrc: "/images/pwa-guide/android-step2.png",
        width: 1152,
        height: 2048,
      },
      {
        stepNumber: "3",
        text: t("pwaAndroidStep3"),
        imageSrc: "/images/pwa-guide/android-step3.png",
        width: 1120,
        height: 2240,
      },
    ],
    desktop: [
      {
        stepNumber: "1",
        text: t("pwaDesktopStep1"),
        imageSrc: "/images/pwa-guide/desktop-step1.png",
        width: 1920,
        height: 1280,
      },
      {
        stepNumber: "2",
        text: t("pwaDesktopStep2"),
        imageSrc: "/images/pwa-guide/desktop-step2.png",
        width: 1920,
        height: 1280,
      },
      {
        stepNumber: "3",
        text: t("pwaDesktopStep3"),
        imageSrc: "/images/pwa-guide/desktop-step3.png",
        width: 1920,
        height: 1280,
      },
    ],
  };
}
