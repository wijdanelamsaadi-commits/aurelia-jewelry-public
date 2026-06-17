"use client";

import Link from "next/link";
import Image from "next/image";
import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Search, ShoppingBag } from "lucide-react";
import type { Produit } from "@/types";
import { cn } from "@/lib/utils";

type CategoryKey = "necklaces" | "bracelets" | "rings" | "earrings";

type LuxuryItem = {
  key: CategoryKey;
  label: string;
  href: string;
  objectClass: string;
};

const items: LuxuryItem[] = [
  {
    key: "necklaces",
    label: "Necklaces",
    href: "/collections/colliers",
    objectClass: "is-necklace",
  },
  {
    key: "bracelets",
    label: "Bracelets",
    href: "/collections/bracelets",
    objectClass: "is-bracelet",
  },
  {
    key: "rings",
    label: "Rings",
    href: "/collections/bagues",
    objectClass: "is-ring",
  },
  {
    key: "earrings",
    label: "Earrings",
    href: "/collections/boucles-doreilles",
    objectClass: "is-earrings",
  },
];

const titleLetters = "AURELIA".split("");

export function HeroLuxury({ produitsActifs: _produitsActifs }: { produitsActifs: Produit[] }) {
  void _produitsActifs;

  const [activeKey, setActiveKey] = useState<CategoryKey>("rings");
  const activeItem = items.find((item) => item.key === activeKey) ?? items[2];

  return (
    <section className="luxury-reference-hero relative h-screen min-h-[720px] overflow-hidden bg-[#030303] text-[#f8efd9]">
      <div className="absolute inset-0 luxury-reference-marble" />
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_34%_72%,rgba(210,154,48,0.28),transparent_26%),radial-gradient(circle_at_72%_26%,rgba(201,168,76,0.12),transparent_30%),linear-gradient(90deg,rgba(0,0,0,0.05),rgba(0,0,0,0.58)_55%,rgba(0,0,0,0.88))]" />
      <div className="luxury-floor-layer absolute inset-x-0 bottom-0 h-[34%]" />

      <header className="absolute left-0 right-0 top-0 z-30 flex items-start justify-between px-8 pt-6 lg:px-12">
        <Link href="/" className="luxury-mini-logo">
          <Image
            src="/assets/crown.png"
            alt=""
            aria-hidden
            width={55}
            height={55}
            className="luxury-logo-crown"
          />
          <span>AURELIA</span>
        </Link>

        <div className="flex items-center gap-5 text-[#e1ad48]">
          <Link href="/collections" className="luxury-top-icon" aria-label="Search collections">
            <Search className="h-7 w-7" strokeWidth={1.25} />
          </Link>
          <Link href="/panier" className="luxury-top-icon relative" aria-label="Open cart">
            <ShoppingBag className="h-7 w-7" strokeWidth={1.25} />
            <span className="absolute -right-2 -top-2 grid h-6 min-w-6 place-items-center rounded-full bg-[#d8a447] px-1 text-[0.7rem] font-bold text-black">
              0
            </span>
          </Link>
        </div>
      </header>

      <div className="relative z-10 grid h-full grid-cols-1 lg:grid-cols-[45%_55%]">
        <div className="luxury-left-showcase relative hidden items-center justify-center pt-10 lg:flex">
          <div className="luxury-dome absolute" />
          <div className="luxury-dome luxury-dome-outer absolute" />
          <div className="luxury-gold-spotlight absolute" />
          <div className="luxury-gold-dust absolute" />

          <div className="luxury-showcase-stage relative flex items-center justify-center">
            <div className="luxury-ceiling-light absolute" />
            <div className="luxury-main-orbit absolute" />

            <AnimatePresence mode="popLayout">
              <motion.div
                key={activeItem.key}
                className={cn("luxury-main-object", activeItem.objectClass)}
                initial={{ opacity: 0, filter: "blur(6px)" }}
                animate={{ opacity: 1, filter: "blur(0px)" }}
                exit={{ opacity: 0, filter: "blur(3px)" }}
                transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
              >
                <motion.div
                  className="luxury-main-entry"
                  initial={{ y: 0, rotateY: -18, rotateZ: -2 }}
                  animate={{
                    y: [0, -12, 0],
                    rotateY: [-18, 18, -18],
                    rotateZ: [-2, 2, -2],
                  }}
                  exit={{ y: -70, scale: 0.7 }}
                  transition={{
                    y: { repeat: Infinity, duration: 3.5, ease: "easeInOut" },
                    rotateY: { repeat: Infinity, duration: 6, ease: "easeInOut" },
                    rotateZ: { repeat: Infinity, duration: 5, ease: "easeInOut" },
                  }}
                >
                  <span
                    className={cn("luxury-real-object luxury-real-object-main", activeItem.objectClass)}
                    role="img"
                    aria-label={activeItem.label}
                  />
                </motion.div>
              </motion.div>
            </AnimatePresence>

            <div className="luxury-showcase-base absolute" />
            <div className="luxury-showcase-top absolute" />
          </div>
        </div>

        <div className="relative flex flex-col items-center justify-center px-6 pb-[13rem] pt-28 text-center sm:px-10 lg:pb-[12rem] lg:pt-14">
          <div className="mb-2 hidden lg:block">
            <Image
              src="/assets/crown.png"
              alt=""
              aria-hidden
              width={55}
              height={55}
              className="luxury-title-crown"
            />
          </div>

          <motion.h1
            initial="hidden"
            animate="show"
            className="flex justify-center gap-[0.065em] font-heading text-[clamp(4.3rem,8.5vw,9rem)] font-medium leading-[0.82] tracking-[0.09em] text-[#f8e4b8] luxury-reference-title"
            aria-label="AURELIA"
          >
            {titleLetters.map((letter, index) => (
              <motion.span
                key={`${letter}-${index}`}
                variants={{
                  hidden: { opacity: 0, y: 32, filter: "blur(8px)" },
                  show: {
                    opacity: 1,
                    y: 0,
                    filter: "blur(0px)",
                    transition: {
                      delay: index * 0.055,
                      duration: 0.6,
                      ease: [0.22, 1, 0.36, 1],
                    },
                  },
                }}
              >
                {letter}
              </motion.span>
            ))}
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.58, duration: 0.45 }}
            className="mt-6 text-xs font-medium uppercase tracking-[0.58em] text-[#f9f1dd] sm:text-base"
          >
            LUXURY JEWELRY BOUTIQUE
          </motion.p>

          <motion.div
            initial={{ opacity: 0, scaleX: 0.45 }}
            animate={{ opacity: 1, scaleX: 1 }}
            transition={{ delay: 0.76, duration: 0.45 }}
            className="luxury-divider mt-8"
            aria-hidden
          />

          <motion.p
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.95, duration: 0.45 }}
            className="mt-8 font-heading text-2xl leading-9 tracking-[0.06em] text-[#fff8ea]/92"
          >
            Timeless beauty. Precious moments.
            <br />
            Crafted for your elegance.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 18, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ delay: 1.12, duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
            className="mt-10"
          >
            <Link href="/collections" className="luxury-reference-button group">
              <span>ENTER BOUTIQUE</span>
              <span className="text-4xl leading-none transition group-hover:translate-x-2">
                &rsaquo;
              </span>
            </Link>
          </motion.div>
        </div>
      </div>

      <div className="luxury-category-row absolute z-20 flex">
        {items.map((item, index) => (
          <motion.div
            key={item.key}
            initial={{ opacity: 0, y: 40 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 1.05 + index * 0.08, duration: 0.42 }}
          >
            <Link
  href={item.href}
  onMouseEnter={() => setActiveKey(item.key)}
  onFocus={() => setActiveKey(item.key)}
  onClick={(e) => {
    e.preventDefault();
    setActiveKey(item.key);
  }}
  className={cn(
    "luxury-socle-item group",
    item.objectClass,
    activeKey === item.key && "is-active",
  )}
>
              <span className="luxury-category-object">
                <span
                  className={cn("luxury-real-object luxury-real-object-small", item.objectClass)}
                  role="img"
                  aria-label={item.label}
                />
              </span>
              <span className="luxury-small-socle" aria-hidden />
              <span className="mt-3 text-[0.78rem] font-semibold uppercase tracking-[0.24em] text-[#f0bd55]">
                {item.label}
              </span>
              <span className="mt-2 text-[0.62rem] uppercase tracking-[0.22em] text-[#f8e8bd]">
                Discover
              </span>
              <span className="mt-2 h-px w-8 bg-[#e3ad45]" />
            </Link>
          </motion.div>
        ))}
      </div>
    </section>
  );
}
