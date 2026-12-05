import {
  Box,
  Gift,
  Leaf,
  PackageCheck,
  Phone,
  ShieldCheck,
  Tag,
  UserRound,
  type LucideIcon,
} from "lucide-react";
import type { ReasonIcon } from "@/modules/content/landing-content";

export const REASON_ICON_MAP: Record<ReasonIcon, LucideIcon> = {
  tag: Tag,
  gift: Gift,
  vacuum: PackageCheck,
  phone: Phone,
  user: UserRound,
  box: Box,
  shield: ShieldCheck,
  leaf: Leaf,
};
