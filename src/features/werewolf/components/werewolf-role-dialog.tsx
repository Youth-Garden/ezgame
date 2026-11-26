"use client";

import { WerewolfRole } from "@/features/werewolf/types";
import { Button } from "@/shared/components/ui/button";
import { PortalProps } from "@/shared/types";
import Image from "next/image";
import { useTranslations } from "next-intl";
import React from "react";

const ROLE_IMAGE: Record<WerewolfRole, string> = {
  [WerewolfRole.WEREWOLF]: "/games/werewolf/werewolf.png",
  [WerewolfRole.SEER]: "/games/werewolf/seer.png",
  [WerewolfRole.DOCTOR]: "/games/werewolf/doctor.png",
  [WerewolfRole.HUNTER]: "/games/werewolf/hunter.png",
  [WerewolfRole.VILLAGER]: "/games/werewolf/villager.png",
};

const ROLE_KEY: Record<WerewolfRole, string> = {
  [WerewolfRole.WEREWOLF]: "werewolf",
  [WerewolfRole.SEER]: "seer",
  [WerewolfRole.DOCTOR]: "doctor",
  [WerewolfRole.HUNTER]: "hunter",
  [WerewolfRole.VILLAGER]: "villager",
};

export interface WerewolfRoleDialogProps {
  isOpen: boolean;
  onDismiss: () => void;
  data?: {
    roleName?: string;
    factionName?: string;
    roleDescription?: string;
  };
}

export interface WerewolfRoleDialogData {
  role: WerewolfRole;
}

export const WerewolfRoleDialog: React.FC<
  PortalProps<WerewolfRoleDialogData>
> = ({ isOpen, onDismiss, data }) => {
  const t = useTranslations("werewolf");

  if (!isOpen || !data) {
    return null;
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-background/80 p-4">
      <div className="flex w-full max-w-sm flex-col gap-4 rounded-2xl bg-card p-5 shadow-lg">
        <h2 className="text-base font-semibold text-foreground">
          {t("role." + ROLE_KEY[data.role] + ".name")}
        </h2>
        <Image
          src={ROLE_IMAGE[data.role]}
          alt={t("role." + ROLE_KEY[data.role] + ".name")}
          width={160}
          height={160}
          className="mx-auto rounded-2xl object-cover"
        />
        <p className="text-sm text-muted-foreground">
          {t("role." + ROLE_KEY[data.role] + ".desc")}
        </p>
        <div className="flex justify-end">
          <Button size="sm" variant="default" onClick={() => onDismiss?.()}>
            {t("dialog.close")}
          </Button>
        </div>
      </div>
    </div>
  );
};
