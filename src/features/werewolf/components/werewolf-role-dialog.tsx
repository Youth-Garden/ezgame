"use client";

import { WerewolfRole } from "@/features/werewolf/types";
import { Button } from "@/shared/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/shared/components/ui/dialog";
import { PortalProps } from "@/shared/types";
import { useTranslations } from "next-intl";
import Image from "next/image";
import React from "react";

// Step 2 regenerates the role tokens; the witch/lycan/minion images land
// there — the entries below point at their final paths already.
// Exported for the board tiles: a player's own tile and eliminated
// players' tiles show their role portrait (alive strangers show only
// their avatar — showing their role would leak the secret deal).
export const ROLE_IMAGE: Record<WerewolfRole, string> = {
  [WerewolfRole.WEREWOLF]: "/games/werewolf/werewolf.png",
  [WerewolfRole.SEER]: "/games/werewolf/seer.png",
  [WerewolfRole.DOCTOR]: "/games/werewolf/doctor.png",
  [WerewolfRole.GUARDIAN]: "/games/werewolf/guardian.png",
  [WerewolfRole.HUNTER]: "/games/werewolf/hunter.png",
  [WerewolfRole.VILLAGER]: "/games/werewolf/villager.png",
  [WerewolfRole.WITCH]: "/games/werewolf/witch.png",
  [WerewolfRole.LYCAN]: "/games/werewolf/lycan.png",
  [WerewolfRole.MINION]: "/games/werewolf/minion.png",
  [WerewolfRole.FOOL]: "/games/werewolf/fool.png",
  [WerewolfRole.EXECUTIONER]: "/games/werewolf/executioner.png",
  [WerewolfRole.MAYOR]: "/games/werewolf/mayor.png",
  [WerewolfRole.WOLF_SEER]: "/games/werewolf/wolf-seer.png",
  [WerewolfRole.WOLF_CUB]: "/games/werewolf/wolf-cub.png",
  [WerewolfRole.DREAM_WOLF]: "/games/werewolf/dream-wolf.png",
  [WerewolfRole.KITTEN_WOLF]: "/games/werewolf/kitten-wolf.png",
};

export const ROLE_KEY: Record<WerewolfRole, string> = {
  [WerewolfRole.WEREWOLF]: "werewolf",
  [WerewolfRole.SEER]: "seer",
  [WerewolfRole.DOCTOR]: "doctor",
  [WerewolfRole.GUARDIAN]: "guardian",
  [WerewolfRole.HUNTER]: "hunter",
  [WerewolfRole.VILLAGER]: "villager",
  [WerewolfRole.WITCH]: "witch",
  [WerewolfRole.LYCAN]: "lycan",
  [WerewolfRole.MINION]: "minion",
  [WerewolfRole.FOOL]: "fool",
  [WerewolfRole.EXECUTIONER]: "executioner",
  [WerewolfRole.MAYOR]: "mayor",
  [WerewolfRole.WOLF_SEER]: "wolfSeer",
  [WerewolfRole.WOLF_CUB]: "wolfCub",
  [WerewolfRole.DREAM_WOLF]: "dreamWolf",
  [WerewolfRole.KITTEN_WOLF]: "kittenWolf",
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
  /** Names of the werewolves, shown only to the Minion. The Minion's client
      derives them locally from the shared deal seed — no network change. */
  packPlayerNames?: string[];
  /** The Executioner's target name, derived locally the same way. */
  executionerTargetName?: string;
}

export const WerewolfRoleDialog: React.FC<
  PortalProps<WerewolfRoleDialogData>
> = ({ isOpen, onDismiss, data }) => {
  const t = useTranslations("werewolf");

  if (!data) {
    return null;
  }

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onDismiss?.()}>
      <DialogContent showCloseButton={true} className="gap-4 p-5 sm:max-w-sm">
        <DialogHeader>
          <DialogTitle>
            {t("role." + ROLE_KEY[data.role] + ".name")}
          </DialogTitle>
        </DialogHeader>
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
        {data.role === WerewolfRole.MINION && data.packPlayerNames?.length ? (
          <div className="rounded-xl bg-muted/40 px-3 py-2 text-sm text-foreground">
            <span className="font-semibold">{t("role.minion.pack")}: </span>
            {data.packPlayerNames.join(", ")}
          </div>
        ) : null}
        {data.role === WerewolfRole.EXECUTIONER &&
        data.executionerTargetName ? (
          <div className="rounded-xl bg-muted/40 px-3 py-2 text-sm text-foreground">
            <span className="font-semibold">
              {t("role.executioner.target")}:{" "}
            </span>
            {data.executionerTargetName}
          </div>
        ) : null}
        <div className="flex justify-end">
          <Button size="sm" variant="default" onClick={() => onDismiss?.()}>
            {t("dialog.close")}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};
