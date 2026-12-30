"use client";

import { useState } from "react";
import { useMediaQuery } from "@/shared/hooks/use-match-breakpoint";

const PORTRAIT_PHONE_QUERY = "(orientation: portrait) and (max-width: 639px)";

/** Upright phones get the rotated table until the player picks a side. */
export function useBidaTableOrientation() {
  const isPortraitPhone = useMediaQuery(PORTRAIT_PHONE_QUERY);
  const [manualChoice, setManualChoice] = useState<boolean | null>(null);
  const isVertical = manualChoice ?? isPortraitPhone;

  return {
    isVertical,
    isPortraitPhone,
    toggleOrientation: () => setManualChoice(!isVertical),
  };
}
