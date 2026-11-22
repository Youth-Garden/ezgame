import { type AvatarStyle } from "@/shared/lib/avatar";

export interface PlayerProfile {
  id: string;
  name: string;
  avatarSeed: string;
  avatarStyle: AvatarStyle;
  isGuest: boolean;
  avatarUrl: string;
}
