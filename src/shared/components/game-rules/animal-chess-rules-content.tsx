'use client';

import { AnimalPieceView } from '@/features/animal-chess/components/animal-piece';
import { AnimalColor, AnimalType } from '@/features/animal-chess/types';
import { useTranslations } from 'next-intl';
import Image from 'next/image';

const ANIMAL_HIERARCHY = [
  AnimalType.ELEPHANT,
  AnimalType.LION,
  AnimalType.TIGER,
  AnimalType.LEOPARD,
  AnimalType.DOG,
  AnimalType.WOLF,
  AnimalType.CAT,
  AnimalType.RAT,
];

export function AnimalChessRulesContent() {
  const tRules = useTranslations('rules');

  const getDesc = (type: AnimalType) => {
    switch (type) {
      case AnimalType.ELEPHANT:
        return tRules('animalElephantDesc');
      case AnimalType.LION:
        return tRules('animalLionDesc');
      case AnimalType.TIGER:
        return tRules('animalTigerDesc');
      case AnimalType.LEOPARD:
        return tRules('animalLeopardDesc');
      case AnimalType.DOG:
        return tRules('animalDogDesc');
      case AnimalType.WOLF:
        return tRules('animalWolfDesc');
      case AnimalType.CAT:
        return tRules('animalCatDesc');
      case AnimalType.RAT:
        return tRules('animalRatDesc');
    }
  };

  return (
    <>
      {/* Animals Hierarchy Table */}
      <div className="p-4 rounded-2xl bg-muted/50 space-y-3">
        <div className="font-black text-xs sm:text-sm text-foreground">
          {tRules('animalPiecesTable')}
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {ANIMAL_HIERARCHY.map((type) => {
            const desc = getDesc(type);
            const [name, detail] = desc.split(' - ');
            return (
              <div
                key={type}
                className="flex items-center gap-3 p-2.5 rounded-xl bg-background/60"
              >
                <div className="w-12 h-14 shrink-0 flex items-center justify-center relative">
                  <AnimalPieceView
                    type={type}
                    color={AnimalColor.BLUE}
                    showRank={true}
                  />
                </div>
                <div className="text-[11px] leading-snug">
                  <strong className="text-foreground block">{name}</strong>
                  <span className="text-muted-foreground">{detail}</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Special rules with authentic terrain assets */}
      <div className="p-4 rounded-2xl bg-muted/50 space-y-3">
        <div className="font-black text-xs sm:text-sm text-foreground">
          {tRules('animalSpecialRules')}
        </div>
        <div className="space-y-2.5">
          <div className="flex items-start gap-3 p-2.5 rounded-xl bg-background/60">
            <Image
              src="/games/animal-chess/terrain-river.png"
              alt="River"
              width={40}
              height={40}
              className="w-10 h-10 rounded-lg object-cover shrink-0 shadow-xs"
            />
            <div className="text-[11px] leading-snug">
              <strong className="text-sky-500 block">
                {tRules('animalRiverTitle')}
              </strong>
              <span className="text-muted-foreground">
                {tRules('animalRiverDesc')}
              </span>
            </div>
          </div>

          <div className="flex items-start gap-3 p-2.5 rounded-xl bg-background/60">
            <Image
              src="/games/animal-chess/terrain-trap.png"
              alt="Trap"
              width={40}
              height={40}
              className="w-10 h-10 rounded-lg object-cover shrink-0 shadow-xs"
            />
            <div className="text-[11px] leading-snug">
              <strong className="text-amber-500 block">
                {tRules('animalTrapTitle')}
              </strong>
              <span className="text-muted-foreground">
                {tRules('animalTrapDesc')}
              </span>
            </div>
          </div>

          <div className="flex items-start gap-3 p-2.5 rounded-xl bg-background/60">
            <Image
              src="/games/animal-chess/terrain-den-blue.png"
              alt="Den"
              width={40}
              height={40}
              className="w-10 h-10 rounded-lg object-cover shrink-0 shadow-xs"
            />
            <div className="text-[11px] leading-snug">
              <strong className="text-emerald-500 block">
                {tRules('animalDenTitle')}
              </strong>
              <span className="text-muted-foreground">
                {tRules('animalDenDesc')}
              </span>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
