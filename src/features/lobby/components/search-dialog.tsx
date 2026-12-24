'use client';

import { InteractiveList } from '@/shared/components/interactive-list';
import { OpenEffect } from '@/shared/components/open-effect';
import { Button } from '@/shared/components/ui/button';
import { Dialog, DialogContent } from '@/shared/components/ui/dialog';
import { Input } from '@/shared/components/ui/input';
import { useAutoFocus } from '@/shared/hooks/use-auto-focus';
import { Icons } from '@/shared/icons';
import type { PortalProps } from '@/shared/types/portal.types';
import { useTranslations } from 'next-intl';
import { useSearchDialog } from '../hooks/use-search-dialog';
import type { GameMetadata } from '../types';
import { SearchGameItem, SearchProfileItem } from './search/search-result-item';

export interface SearchDialogData {
  games: GameMetadata[];
  onSelectGame: (game: GameMetadata) => void;
  onOpenProfile?: () => void;
}

export function SearchDialog({
  isOpen,
  onDismiss,
  data,
}: PortalProps<SearchDialogData>) {
  const tSearch = useTranslations('search');
  const inputRef = useAutoFocus<HTMLInputElement>(isOpen, { selectText: true });

  const {
    profile,
    query,
    selectedIndex,
    setSelectedIndex,
    filteredGames,
    showProfileGroup,
    totalItemsCount,
    handleClose,
    handleSelectGame,
    handleSelectProfile,
    handleQueryChange,
    handleKeyDown,
  } = useSearchDialog({
    games: data?.games,
    onSelectGame: data?.onSelectGame,
    onOpenProfile: data?.onOpenProfile,
    onDismiss,
  });

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && handleClose()}>
      <DialogContent
        showCloseButton={false}
        className="p-0 overflow-hidden sm:w-[560px] sm:max-w-[560px]"
      >
        {/* Search Input Bar */}
        <div className="h-12 flex items-center gap-3 px-4 border-b border-border/50">
          <Icons
            name="search"
            size={16}
            className="text-muted-foreground shrink-0"
          />
          <Input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(event) => handleQueryChange(event.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={tSearch('placeholder')}
            className="h-12 flex-1 rounded-none !bg-transparent text-xs sm:text-sm placeholder:text-muted-foreground focus:ring-0"
          />
          <div className="h-8 w-8 flex items-center justify-end shrink-0">
            {query ? (
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                onClick={() => handleQueryChange('')}
                aria-label={tSearch('clear')}
              >
                <Icons name="close" className="w-4 h-4" />
              </Button>
            ) : (
              <kbd className="hidden sm:inline-flex items-center justify-center h-5 px-1.5 text-[10px] font-semibold text-muted-foreground bg-secondary rounded-md">
                ESC
              </kbd>
            )}
          </div>
        </div>

        {/* Results List */}
        <OpenEffect duration={240}>
          <div className="max-h-[60vh] sm:max-h-[360px] overflow-y-auto p-2">
            <InteractiveList.Root
              selectedIndex={selectedIndex}
              onSelectIndex={(index) => setSelectedIndex(index)}
              pillVariant="secondary"
              className="w-full"
            >
              {filteredGames.length > 0 && (
                <div>
                  <div className="px-2 py-1 text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                    {tSearch('gamesGroup')}
                  </div>

                  <div className="flex flex-col gap-1 mt-1">
                    {filteredGames.map((game: GameMetadata, index: number) => (
                      <InteractiveList.Item key={game.id} index={index}>
                        <SearchGameItem
                          game={game}
                          isSelected={index === selectedIndex}
                          onSelect={() => handleSelectGame(game)}
                          onHover={() => setSelectedIndex(index)}
                        />
                      </InteractiveList.Item>
                    ))}
                  </div>
                </div>
              )}

              {showProfileGroup && (
                <div
                  className={
                    filteredGames.length > 0
                      ? 'mt-2 pt-2 border-t border-border/40'
                      : ''
                  }
                >
                  <div className="px-2 py-1 text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                    {tSearch('profileGroup')}
                  </div>

                  <div className="flex flex-col gap-1 mt-1">
                    <InteractiveList.Item index={filteredGames.length}>
                      <SearchProfileItem
                        profileName={profile.name}
                        avatarUrl={profile.avatarUrl}
                        editProfileLabel={tSearch('editProfile')}
                        isSelected={selectedIndex === filteredGames.length}
                        onSelect={handleSelectProfile}
                        onHover={() => setSelectedIndex(filteredGames.length)}
                      />
                    </InteractiveList.Item>
                  </div>
                </div>
              )}
            </InteractiveList.Root>

            {totalItemsCount === 0 && (
              <div className="py-9 px-4 flex flex-col items-center justify-center text-center select-none">
                <div className="w-11 h-11 rounded-2xl bg-muted/60 flex items-center justify-center text-muted-foreground mb-2.5">
                  <Icons name="search" size={20} className="opacity-60" />
                </div>
                <p className="text-xs sm:text-sm font-semibold text-foreground">
                  {tSearch('empty')}
                </p>
                <p className="text-[11px] sm:text-xs text-muted-foreground mt-1 max-w-[280px] leading-relaxed">
                  {tSearch('searchShortcutNotice')}
                </p>
              </div>
            )}
          </div>
        </OpenEffect>

        {/* Footer Shortcuts */}
        <div className="hidden sm:flex items-center justify-between px-4 py-2 border-t border-border/40 text-[11px] text-muted-foreground bg-secondary/30">
          <div className="flex items-center gap-3">
            <span className="flex items-center gap-1">
              <kbd className="px-1 py-0.5 bg-background rounded text-[10px]">
                ↑
              </kbd>
              <kbd className="px-1 py-0.5 bg-background rounded text-[10px]">
                ↓
              </kbd>
              <span>{tSearch('navigate')}</span>
            </span>
            <span className="flex items-center gap-1">
              <kbd className="px-1.5 py-0.5 bg-background rounded text-[10px]">
                ↵
              </kbd>
              <span>{tSearch('select')}</span>
            </span>
          </div>
          <span className="hidden sm:inline">
            {tSearch('searchShortcutNotice')}
          </span>
        </div>
      </DialogContent>
    </Dialog>
  );
}
