"use client";
import React from "react";

/**
 * GameButton — the single interactive button primitive for SISHNA WORLD.
 *
 * `primary` and `gold` variants render the AI-generated plate artwork
 * (/assets/ui/buttons/*.webp) as a real background-image while the label stays
 * live HTML text — never a flattened screenshot. Full state support:
 * hover, pressed/active, disabled, focus-visible (keyboard), touch-friendly
 * sizing and `touch-action: manipulation`.
 */
export type GameButtonVariant = "primary" | "gold" | "ghost";
export type GameButtonSize = "sm" | "md" | "lg";

export interface GameButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: GameButtonVariant;
  size?: GameButtonSize;
  fullWidth?: boolean;
}

const PLATE: Partial<Record<GameButtonVariant, string>> = {
  primary: "url(/assets/ui/buttons/btn_primary.webp)",
  gold: "url(/assets/ui/buttons/btn_gold.webp)",
};

const SIZE: Record<GameButtonSize, string> = {
  sm: "min-h-[36px] px-4 py-1.5 text-xs rounded-xl gap-1",
  md: "min-h-[44px] px-6 py-2.5 text-sm rounded-2xl gap-1.5",
  lg: "min-h-[52px] px-8 py-3.5 text-base rounded-2xl gap-2",
};

export default function GameButton({
  variant = "primary",
  size = "md",
  fullWidth = false,
  className = "",
  disabled,
  children,
  ...rest
}: GameButtonProps) {
  const plated = variant !== "ghost";
  const isGold = variant === "gold";

  const base = [
    "relative inline-flex items-center justify-center select-none",
    "font-extrabold tracking-[0.06em] leading-none",
    "transition-[transform,filter,box-shadow] duration-150 ease-out",
    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300",
    "focus-visible:ring-offset-2 focus-visible:ring-offset-[#160b3a]",
    "touch-manipulation active:translate-y-[1px]",
    SIZE[size],
    fullWidth ? "w-full" : "",
    disabled
      ? "opacity-45 grayscale-[0.45] cursor-not-allowed !translate-y-0 !brightness-100"
      : "cursor-pointer hover:-translate-y-[2px] hover:brightness-110 active:scale-[0.98] active:brightness-95",
    plated && !disabled
      ? isGold
        ? "text-[#2c1a04] [text-shadow:0_1px_0_rgba(255,255,255,0.35)] hover:shadow-[0_0_26px_rgba(245,197,66,0.55)]"
        : "text-white [text-shadow:0_1px_3px_rgba(20,8,50,0.6)] hover:shadow-[0_0_26px_rgba(139,92,246,0.55)]"
      : "",
    !plated
      ? "bg-white/7 border border-white/20 text-[#efeaff] hover:bg-white/14 hover:-translate-y-[1px] active:scale-[0.98]"
      : "",
    className,
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <button
      type="button"
      disabled={disabled}
      aria-disabled={disabled || undefined}
      className={base}
      style={
        plated
          ? {
              backgroundImage: PLATE[variant],
              backgroundSize: "100% 100%",
              backgroundRepeat: "no-repeat",
            }
          : undefined
      }
      {...rest}
    >
      {children}
    </button>
  );
}
