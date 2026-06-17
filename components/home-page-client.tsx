"use client";

import { HeroLuxury } from "@/components/HeroLuxury";
import type { Produit } from "@/types";

type Props = { produitsActifs: Produit[] };

export function HomePageClient({ produitsActifs }: Props) {
  return <HeroLuxury produitsActifs={produitsActifs} />;
}
