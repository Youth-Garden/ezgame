"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/shared/components/ui/tabs";
import { Badge } from "@/shared/components/ui/badge";

const ROLES = [
  {
    image: "/games/werewolf/werewolf.png",
    nameKey: "werewolfRoleWerewolf",
    descKey: "werewolfRoleWerewolfDesc",
    factionKey: "werewolfFactionWerewolf",
    actKey: "werewolfActNight",
    wakeOrder: 2,
  },
  {
    image: "/games/werewolf/seer.png",
    nameKey: "werewolfRoleSeer",
    descKey: "werewolfRoleSeerDesc",
    factionKey: "werewolfFactionVillage",
    actKey: "werewolfActNight",
    wakeOrder: 3,
  },
  {
    image: "/games/werewolf/doctor.png",
    nameKey: "werewolfRoleDoctor",
    descKey: "werewolfRoleDoctorDesc",
    factionKey: "werewolfFactionVillage",
    actKey: "werewolfActNight",
    wakeOrder: 1,
  },
  {
    image: "/games/werewolf/hunter.png",
    nameKey: "werewolfRoleHunter",
    descKey: "werewolfRoleHunterDesc",
    factionKey: "werewolfFactionVillage",
    actKey: "werewolfActNone",
    wakeOrder: null,
  },
  {
    image: "/games/werewolf/witch.png",
    nameKey: "werewolfRoleWitch",
    descKey: "werewolfRoleWitchDesc",
    factionKey: "werewolfFactionVillage",
    actKey: "werewolfActNight",
    wakeOrder: 4,
  },
  {
    image: "/games/werewolf/villager.png",
    nameKey: "werewolfRoleVillager",
    descKey: "werewolfRoleVillagerDesc",
    factionKey: "werewolfFactionVillage",
    actKey: "werewolfActDay",
    wakeOrder: null,
  },
  {
    image: "/games/werewolf/lycan.png",
    nameKey: "werewolfRoleLycan",
    descKey: "werewolfRoleLycanDesc",
    factionKey: "werewolfFactionVillage",
    actKey: "werewolfActNone",
    wakeOrder: null,
  },
  {
    image: "/games/werewolf/minion.png",
    nameKey: "werewolfRoleMinion",
    descKey: "werewolfRoleMinionDesc",
    factionKey: "werewolfFactionWerewolf",
    actKey: "werewolfActNone",
    wakeOrder: null,
  },
] as const;

const HOW_TO_PLAY = [
  { labelKey: "werewolfNight", descKey: "werewolfNightDesc" },
  { labelKey: "werewolfNightOrder", descKey: "werewolfNightOrderDesc" },
  { labelKey: "werewolfDawn", descKey: "werewolfDawnDesc" },
  { labelKey: "werewolfDayVote", descKey: "werewolfDayVoteDesc" },
  { labelKey: "werewolfHunterShot", descKey: "werewolfHunterShotDesc" },
] as const;

const WIN_RULES = [
  { labelKey: "werewolfVillageWins", descKey: "werewolfVillageWinsDesc" },
  { labelKey: "werewolfWolvesWin", descKey: "werewolfWolvesWinDesc" },
  { labelKey: "werewolfMinionCounts", descKey: "werewolfMinionCountsDesc" },
  { labelKey: "werewolfLycanSeer", descKey: "werewolfLycanSeerDesc" },
  { labelKey: "werewolfPlayers", descKey: "werewolfPlayersDesc" },
] as const;

export function WerewolfRulesContent() {
  const tRules = useTranslations("rules");
  const [activeRole, setActiveRole] = useState<string>(ROLES[0].nameKey);
  const tabsListWrapRef = useRef<HTMLDivElement>(null);
  const firstRunRef = useRef(true);

  useEffect(() => {
    if (firstRunRef.current) {
      firstRunRef.current = false;
      return;
    }
    tabsListWrapRef.current
      ?.querySelector('[data-slot="tabs-trigger"][data-state="active"]')
      ?.scrollIntoView({
        behavior: "smooth",
        inline: "center",
        block: "nearest",
      });
  }, [activeRole]);

  return (
    <>
      <Tabs value={activeRole} onValueChange={setActiveRole}>
        <div className="p-4 rounded-2xl bg-muted/50 space-y-3">
          <div className="font-black text-xs sm:text-sm text-foreground">
            {tRules("werewolfRoles")}
          </div>
          <p className="text-[11px] text-muted-foreground leading-relaxed">
            {tRules("werewolfDesc")}
          </p>
          <div ref={tabsListWrapRef}>
            <TabsList
              variant="line"
              className="justify-start overflow-x-auto border-b border-border p-0 scrollbar-none"
            >
              {ROLES.map((role) => (
                <TabsTrigger
                  key={role.nameKey}
                  value={role.nameKey}
                  className="flex-none rounded-none border-b-2 border-transparent px-2 -mb-px data-[state=active]:border-primary"
                >
                  {tRules(role.nameKey)}
                </TabsTrigger>
              ))}
            </TabsList>
          </div>
          {ROLES.map((role) => (
            <TabsContent key={role.nameKey} value={role.nameKey}>
              <div className="overflow-hidden rounded-2xl border border-border bg-background/60 shadow-sm">
                <div className="flex gap-4 p-4 sm:p-5">
                  <Image
                    src={role.image}
                    alt={tRules(role.nameKey)}
                    width={96}
                    height={96}
                    className="h-24 w-24 shrink-0 rounded-2xl object-cover shadow-sm ring-1 ring-border"
                  />
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <strong className="text-base font-black leading-tight text-foreground sm:text-lg">
                        {tRules(role.nameKey)}
                      </strong>
                      <Badge
                        variant={
                          role.factionKey === "werewolfFactionWerewolf"
                            ? "destructive"
                            : "success"
                        }
                        size="sm"
                      >
                        {tRules(role.factionKey)}
                      </Badge>
                    </div>
                    <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
                      {tRules(role.descKey)}
                    </p>
                  </div>
                </div>
                <div className="grid grid-cols-2 divide-x divide-border border-t border-border bg-muted/40">
                  <div className="px-4 py-3">
                    <div className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                      {tRules("werewolfActLabel")}
                    </div>
                    <div className="mt-0.5 text-sm font-semibold text-foreground">
                      {tRules(role.actKey)}
                    </div>
                  </div>
                  <div className="px-4 py-3">
                    <div className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                      {tRules("werewolfWakeLabel")}
                    </div>
                    <div className="mt-0.5 text-sm font-semibold text-foreground">
                      {role.wakeOrder === null
                        ? tRules("werewolfWakeNone")
                        : tRules("werewolfWakeOrder", {
                            order: role.wakeOrder,
                          })}
                    </div>
                  </div>
                </div>
              </div>
            </TabsContent>
          ))}
        </div>
      </Tabs>

      {/* How To Play Card */}
      <div className="p-4 rounded-2xl bg-muted/50 space-y-2.5">
        <div className="font-black text-xs sm:text-sm text-foreground">
          {tRules("werewolfHowToPlay")}
        </div>
        <ul className="space-y-1.5 pl-4 list-disc text-xs text-muted-foreground leading-relaxed">
          {HOW_TO_PLAY.map((step) => (
            <li key={step.labelKey}>
              <strong className="text-foreground">
                {tRules(step.labelKey)}
              </strong>{" "}
              {tRules(step.descKey)}
            </li>
          ))}
        </ul>
      </div>

      {/* Win Rules Card */}
      <div className="p-4 rounded-2xl bg-muted/50 space-y-2.5">
        <div className="font-black text-xs sm:text-sm text-foreground">
          {tRules("werewolfWinRules")}
        </div>
        <ul className="space-y-1.5 pl-4 list-disc text-xs text-muted-foreground leading-relaxed">
          {WIN_RULES.map((rule) => (
            <li key={rule.labelKey}>
              <strong className="text-foreground">
                {tRules(rule.labelKey)}
              </strong>{" "}
              {tRules(rule.descKey)}
            </li>
          ))}
        </ul>
      </div>
    </>
  );
}
