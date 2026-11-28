import Image from "next/image";
import Link from "next/link";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { PageTransition } from "@/shared/components/page-transition";
import { Card } from "@/shared/components/ui/card";
import { Badge } from "@/shared/components/ui/badge";
import { Button } from "@/shared/components/ui/button";
import { GAME_CATALOG_CONFIGS } from "@/features/lobby/constants/lobby-config";
import { RouteEnum } from "@/shared/constants/routes";
import { SiteHeader } from "@/shared/components/site-header";

export const metadata: Metadata = {
  title: "About — EzGame",
  description:
    "EzGame is a minimalist realtime online battle platform. No registration, no downloads — open the web and play instantly with friends.",
};

const TECH_STACK = [
  "Next.js 16",
  "React 19",
  "TypeScript",
  "Bun",
  "Supabase Realtime",
  "Tailwind CSS v4",
];

export default async function AboutPage() {
  const tAbout = await getTranslations("about");
  const tApp = await getTranslations("app");
  const tGames = await getTranslations("games");
  const tLobby = await getTranslations("lobby");
  const tNav = await getTranslations("nav");

  const features = [
    { title: tLobby("realtime"), desc: tLobby("realtimeDesc") },
    { title: tLobby("noAuth"), desc: tLobby("noAuthDesc") },
    { title: tLobby("share"), desc: tLobby("shareDesc") },
  ];

  const steps = [
    { title: tAbout("howStep1Title"), desc: tAbout("howStep1Desc") },
    { title: tAbout("howStep2Title"), desc: tAbout("howStep2Desc") },
    { title: tAbout("howStep3Title"), desc: tAbout("howStep3Desc") },
  ];

  return (
    <>
      <SiteHeader />
      <PageTransition
        variant="scale"
        className="min-h-screen bg-background text-foreground font-sans"
      >
        <main className="max-w-5xl w-full mx-auto px-3 sm:px-6 py-6 flex flex-col gap-6 sm:gap-8">
          <Link
            href={RouteEnum.HOME}
            className="self-start text-sm font-medium text-text-secondary hover:text-foreground transition-colors"
          >
            ← {tNav("backToLobby")}
          </Link>

          {/* Hero */}
          <section className="flex flex-col items-center text-center gap-3 pt-2 sm:pt-4">
            <div className="relative w-16 h-16 sm:w-20 sm:h-20 rounded-2xl overflow-hidden shrink-0">
              <Image
                src="/logo.svg"
                alt={tApp("name")}
                fill
                priority
                className="object-contain"
              />
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
              {tAbout("title")}
            </h1>
            <p className="text-sm sm:text-base text-text-secondary font-medium">
              {tApp("tagline")}
            </p>
            <p className="text-xs sm:text-sm text-text-secondary leading-relaxed max-w-xl">
              {tAbout("subtitle")}
            </p>
          </section>

          {/* What is EzGame */}
          <Card variant="solid" className="p-4 sm:p-6 flex flex-col gap-4">
            <h2 className="text-lg sm:text-xl font-bold tracking-tight text-foreground">
              {tAbout("whatTitle")}
            </h2>
            <p className="text-sm text-text-secondary leading-relaxed">
              {tAbout("whatP1")}
            </p>
            <p className="text-sm text-text-secondary leading-relaxed">
              {tAbout("whatP2")}
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {features.map((feature) => (
                <div
                  key={feature.title}
                  className="rounded-xl bg-secondary px-4 py-3 flex flex-col gap-1"
                >
                  <span className="text-sm font-bold text-foreground">
                    {feature.title}
                  </span>
                  <span className="text-xs text-text-secondary">
                    {feature.desc}
                  </span>
                </div>
              ))}
            </div>
          </Card>

          {/* Games overview */}
          <section className="flex flex-col gap-3">
            <div className="flex flex-col gap-1">
              <h2 className="text-lg sm:text-xl font-bold tracking-tight text-foreground">
                {tAbout("gamesTitle")}
              </h2>
              <p className="text-xs sm:text-sm text-text-secondary font-medium">
                {tAbout("gamesSubtitle")}
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {GAME_CATALOG_CONFIGS.map((game) => (
                <Card
                  key={game.id}
                  variant="solid"
                  className="p-3 flex gap-3 items-start"
                >
                  <div className="relative w-16 h-20 shrink-0 rounded-lg overflow-hidden bg-muted/40">
                    <Image
                      src={game.iconSrc}
                      alt={tGames(game.titleKey)}
                      fill
                      sizes="64px"
                      className="object-cover"
                    />
                  </div>
                  <div className="flex flex-col gap-0.5 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-bold uppercase tracking-tight text-foreground truncate">
                        {tGames(game.titleKey)}
                      </span>
                      {game.isBeta ? (
                        <Badge
                          variant="warning"
                          size="sm"
                          className="text-[10px] py-0 px-1.5 shrink-0"
                        >
                          BETA
                        </Badge>
                      ) : null}
                    </div>
                    <span className="text-[11px] font-semibold tracking-wider text-text-secondary uppercase">
                      {tGames(game.badgeKey)}
                    </span>
                    <span className="text-xs text-text-secondary leading-relaxed">
                      {tGames(game.descriptionKey)}
                    </span>
                    <span className="text-[11px] text-text-secondary">
                      {tGames(game.playersKey)}
                    </span>
                  </div>
                </Card>
              ))}
            </div>
            <div className="flex justify-center pt-1">
              <Link href={RouteEnum.HOME}>
                <Button variant="default" size="lg" className="font-bold">
                  {tAbout("browseGames")}
                </Button>
              </Link>
            </div>
          </section>

          {/* How to play */}
          <Card variant="solid" className="p-4 sm:p-6 flex flex-col gap-4">
            <h2 className="text-lg sm:text-xl font-bold tracking-tight text-foreground">
              {tAbout("howTitle")}
            </h2>
            <ol className="flex flex-col gap-4">
              {steps.map((step, index) => (
                <li key={step.title} className="flex gap-3 items-start">
                  <span className="w-7 h-7 shrink-0 rounded-full bg-primary text-primary-foreground flex items-center justify-center text-sm font-bold">
                    {index + 1}
                  </span>
                  <div className="flex flex-col gap-0.5">
                    <span className="text-sm font-bold text-foreground">
                      {step.title}
                    </span>
                    <span className="text-xs sm:text-sm text-text-secondary leading-relaxed">
                      {step.desc}
                    </span>
                  </div>
                </li>
              ))}
            </ol>
          </Card>

          {/* Built with */}
          <Card variant="solid" className="p-4 sm:p-6 flex flex-col gap-3">
            <h2 className="text-lg sm:text-xl font-bold tracking-tight text-foreground">
              {tAbout("techTitle")}
            </h2>
            <p className="text-sm text-text-secondary leading-relaxed">
              {tAbout("techNote")}
            </p>
            <div className="flex flex-wrap gap-2">
              {TECH_STACK.map((tech) => (
                <span
                  key={tech}
                  className="rounded-full bg-secondary px-3 py-1 text-xs font-medium text-foreground"
                >
                  {tech}
                </span>
              ))}
            </div>
          </Card>
        </main>
      </PageTransition>
    </>
  );
}
