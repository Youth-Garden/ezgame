"use client";

import type { FormEvent, RefObject } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@/shared/components/ui/button";
import { Input } from "@/shared/components/ui/input";
import { Icons } from "@/shared/icons";

export interface RoomJoinTabProps {
  inputRef: RefObject<HTMLInputElement | null>;
  roomCodeInput: string;
  onRoomCodeChange: (value: string) => void;
  isJoining: boolean;
  errorMsg: string;
  onSubmit: (event: FormEvent) => void;
}

export function RoomJoinTab({
  inputRef,
  roomCodeInput,
  onRoomCodeChange,
  isJoining,
  errorMsg,
  onSubmit,
}: RoomJoinTabProps) {
  const t = useTranslations("modal");

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <div>
        <label
          htmlFor="room-code-input"
          className="block text-xs font-semibold text-foreground mb-1.5"
        >
          {t("inputLabel")}
        </label>
        <Input
          ref={inputRef}
          id="room-code-input"
          type="text"
          value={roomCodeInput}
          onChange={(event) =>
            onRoomCodeChange(event.target.value.toUpperCase())
          }
          placeholder={t("inputPlaceholder")}
          maxLength={8}
        />
        <p className="text-[11px] text-muted-foreground mt-1.5">
          {t("joinRoleNotice")}
        </p>
      </div>

      {errorMsg && (
        <div className="p-2.5 rounded-xl bg-destructive/10 text-destructive text-xs flex items-center gap-2">
          <Icons name="alert-circle" size={14} className="shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      <Button
        variant="default"
        size="lg"
        type="submit"
        disabled={isJoining}
        className="w-full font-semibold gap-2"
      >
        {isJoining ? (
          <>
            <div className="w-4 h-4 border-2 border-primary-foreground/30 border-t-primary-foreground rounded-full animate-spin" />
            <span>{t("joiningBtn")}</span>
          </>
        ) : (
          <>
            <Icons name="arrow-right" size={16} />
            <span>{t("joinBtn")}</span>
          </>
        )}
      </Button>
    </form>
  );
}
