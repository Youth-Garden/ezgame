"use client";

import Image from "next/image";
import { useTranslations } from "next-intl";

const ROLES = [
  {
    image: "/games/werewolf/werewolf.png",
    nameKey: "werewolfRoleWerewolf",
    descKey: "werewolfRoleWerewolfDesc",
  },
  {
    image: "/games/werewolf/seer.png",
    nameKey: "werewolfRoleSeer",
    descKey: "werewolfRoleSeerDesc",
  },
  {
    image: "/games/werewolf/doctor.png",
    nameKey: "werewolfRoleDoctor",
    descKey: "werewolfRoleDoctorDesc",
  },
  {
    image: "/games/werewolf/hunter.png",
    nameKey: "werewolfRoleHunter",
    descKey: "werewolfRoleHunterDesc",
  },
  {
    image: "/games/werewolf/villager.png",
    nameKey: "werewolfRoleVillager",
    descKey: "werewolfRoleVillagerDesc",
  },
] as const;

const HOW_TO_PLAY = [
  { labelKey: "werewolfNight", descKey: "werewolfNightDesc" },
  { labelKey: "werewolfDawn", descKey: "werewolfDawnDesc" },
  { labelKey: "werewolfDayVote", descKey: "werewolfDayVoteDesc" },
  { labelKey: "werewolfHunterShot", descKey: "werewolfHunterShotDesc" },
] as const;

const WIN_RULES = [
  { labelKey: "werewolfVillageWins", descKey: "werewolfVillageWinsDesc" },
  { labelKey: "werewolfWolvesWin", descKey: "werewolfWolvesWinDesc" },
  { labelKey: "werewolfPlayers", descKey: "werewolfPlayersDesc" },
] as const;

export function WerewolfRulesContent() {
  const tRules = useTranslations("rules");

  return (
    <>
      {/* Roles Card with role tokens */}
      <div className="p-4 rounded-2xl bg-muted/50 space-y-3">
        <div className="font-black text-xs sm:text-sm text-foreground">
          {tRules("werewolfRoles")}
        </div>
        <p className="text-[11px] text-muted-foreground leading-relaxed">
          {tRules("werewolfDesc")}
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {ROLES.map((role) => (
            <div
              key={role.nameKey}
              className="flex items-center gap-3 p-3 rounded-xl bg-background/60"
            >
              <Image
                src={role.image}
                alt={tRules(role.nameKey)}
                width={40}
                height={40}
                className="w-10 h-10 rounded-xl object-cover shrink-0"
              />
              <div>
                <strong className="text-xs text-foreground block">
                  {tRules(role.nameKey)}
                </strong>
                <span className="text-[11px] text-muted-foreground">
                  {tRules(role.descKey)}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>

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
