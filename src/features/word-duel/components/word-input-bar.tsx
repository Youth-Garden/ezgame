"use client";

import { useState, type FormEvent } from "react";
import { useTranslations } from "next-intl";
import { Input } from "@/shared/components/ui/input";
import { Button } from "@/shared/components/ui/button";
import { Icons } from "@/shared/icons";

interface WordInputBarProps {
  expectedLetter: string;
  isMyTurn: boolean;
  disabled: boolean;
  isOpponentOnline?: boolean;
  onSubmitWord: (word: string) => void;
  errorMessage?: string | null;
}

const KEYBOARD_ROWS = [
  ["Q", "W", "E", "R", "T", "Y", "U", "I", "O", "P"],
  ["A", "S", "D", "F", "G", "H", "J", "K", "L"],
  ["Z", "X", "C", "V", "B", "N", "M"],
];

export function WordInputBar({
  expectedLetter,
  isMyTurn,
  disabled,
  isOpponentOnline = false,
  onSubmitWord,
  errorMessage,
}: WordInputBarProps) {
  const t = useTranslations("game");
  const [inputVal, setInputVal] = useState("");
  const [showVirtualKeyboard, setShowVirtualKeyboard] = useState(false);

  const handleSubmit = (event?: FormEvent) => {
    event?.preventDefault();
    if (!inputVal.trim() || disabled || !isMyTurn) return;

    onSubmitWord(inputVal.trim());
    setInputVal("");
  };

  const handleVirtualKeyPress = (char: string) => {
    if (disabled || !isMyTurn) return;
    if (inputVal.length < 15) {
      setInputVal((prev) => prev + char);
    }
  };

  const handleVirtualBackspace = () => {
    if (disabled || !isMyTurn) return;
    setInputVal((prev) => prev.slice(0, -1));
  };

  const placeholderText = !isOpponentOnline
    ? t("waitingForOpponentToJoin")
    : isMyTurn
      ? t("enterWordStartingWith", {
          letter: expectedLetter ? expectedLetter.toUpperCase() : "",
        })
      : t("opponentTyping");

  return (
    <form
      onSubmit={handleSubmit}
      className="w-full flex flex-col gap-2 select-none pt-2"
    >
      <div className="flex items-center gap-2">
        <Input
          type="text"
          value={inputVal}
          onChange={(event) => setInputVal(event.target.value.toUpperCase())}
          placeholder={placeholderText}
          disabled={disabled || !isMyTurn}
          inputSize="lg"
          maxLength={15}
          className="uppercase font-bold tracking-wider !bg-card !text-foreground placeholder:!text-muted-foreground/60 !border-none !shadow-none ring-0 outline-none pr-24 sm:pr-28 text-xs sm:text-sm"
          rightElement={
            <div className="flex items-center gap-1.5">
              <Button
                type="button"
                variant={showVirtualKeyboard ? "default" : "secondary"}
                size="icon-sm"
                onClick={() => setShowVirtualKeyboard((prev) => !prev)}
                title={t("toggleVirtualKeyboard")}
                aria-label={t("toggleVirtualKeyboard")}
              >
                <Icons name="keyboard" size={16} />
              </Button>
              <Button
                type="submit"
                variant="default"
                size="sm"
                disabled={disabled || !isMyTurn || !inputVal.trim()}
                className="gap-1 font-bold h-8 px-2.5 sm:px-3 text-xs"
              >
                <span className="hidden xs:inline">{t("send")}</span>
                <Icons name="arrow-right" size={14} />
              </Button>
            </div>
          }
        />
      </div>

      {/* On-screen Virtual Keyboard */}
      {showVirtualKeyboard && (
        <div className="w-full p-2 rounded-xl bg-card border-none shadow-none flex flex-col items-center gap-1.5 animate-in fade-in slide-in-from-bottom-2 duration-150">
          {KEYBOARD_ROWS.map((row, rowIndex) => (
            <div
              key={rowIndex}
              className="flex items-center justify-center gap-1 w-full"
            >
              {row.map((char) => (
                <button
                  key={char}
                  type="button"
                  disabled={disabled || !isMyTurn}
                  onClick={() => handleVirtualKeyPress(char)}
                  className="flex-1 max-w-[42px] h-9 sm:h-10 rounded-lg bg-secondary hover:bg-secondary/70 active:scale-95 text-foreground font-bold text-xs sm:text-sm flex items-center justify-center transition-all disabled:opacity-40 cursor-pointer border-none shadow-none"
                >
                  {char}
                </button>
              ))}
              {rowIndex === 2 && (
                <button
                  type="button"
                  disabled={disabled || !isMyTurn || inputVal.length === 0}
                  onClick={handleVirtualBackspace}
                  className="flex-1 max-w-[54px] h-9 sm:h-10 rounded-lg bg-secondary hover:bg-secondary/80 active:scale-95 text-foreground text-xs font-semibold flex items-center justify-center transition-all disabled:opacity-40 cursor-pointer border-none shadow-none"
                  title={t("deleteChar")}
                >
                  <Icons name="delete" size={16} />
                </button>
              )}
            </div>
          ))}
        </div>
      )}

      {errorMessage && (
        <span className="text-xs font-semibold text-destructive px-2 animate-in fade-in">
          {errorMessage}
        </span>
      )}
    </form>
  );
}
