import type { AvatarConfig } from "@/lib/save/types";

/**
 * Identity presets + modular wardrobe (TASK-025 / TASK-026).
 *
 * Visual source of truth: DEVELOPMENT/references/Sishna and Aswin Character Sheets.png
 * The base body/rig never changes — every item is a Partial<AvatarConfig> patch
 * (colors, hair style, dress overlay, backpack) applied on top of the same rig.
 * Changing clothes must NEVER alter face or body identity.
 */

export type IdentityKey = "sishna" | "aswin";

/** Canonical looks straight from the reference sheet. */
export const IDENTITY_PRESETS: Record<IdentityKey, AvatarConfig> = {
  sishna: {
    style: "rose",
    hairColor: "#1a1210",
    outfitColor: "#6e1f36", // wine/maroon kurta
    pantsColor: "#efe7d7", // cream salwar
    accessory: "none",
    hairStyle: "ponytail",
    dress: "kurta",
    backpack: true,
    skinTone: "#c08a5e",
  },
  aswin: {
    style: "sky",
    hairColor: "#151216",
    outfitColor: "#1c1b20", // black button shirt
    pantsColor: "#8b94a3", // light-grey jeans
    accessory: "none",
    hairStyle: "curly",
    dress: "none",
    backpack: true,
    skinTone: "#cf9a70",
  },
};

export function identityForSave(saveId: string): AvatarConfig | null {
  if (saveId === "sishna_player_save") return { ...IDENTITY_PRESETS.sishna };
  if (saveId === "aswin_developer_save") return { ...IDENTITY_PRESETS.aswin };
  return null;
}

export type WardrobeCategory = "identity" | "casual" | "traditional" | "western" | "special";

export interface WardrobeItem {
  id: string;
  label: string;
  category: WardrobeCategory;
  /** Applied onto the avatar draft — never touches face/body fields. */
  patch: Partial<AvatarConfig>;
}

export const WARDROBE_CATEGORIES: { id: WardrobeCategory; label: string; icon: string }[] = [
  { id: "identity", label: "Identity", icon: "✦" },
  { id: "casual", label: "Casual", icon: "👕" },
  { id: "traditional", label: "Traditional", icon: "🪷" },
  { id: "western", label: "Western", icon: "👗" },
  { id: "special", label: "Special", icon: "✨" },
];

export const WARDROBE: WardrobeItem[] = [
  // ── Identity ──
  { id: "id_sishna", label: "Sishna Look", category: "identity", patch: IDENTITY_PRESETS.sishna },
  { id: "id_aswin", label: "Aswin Look", category: "identity", patch: IDENTITY_PRESETS.aswin },

  // ── Casual ──
  { id: "cas_tee_blue", label: "Blue Tee & Jeans", category: "casual", patch: { outfitColor: "#3b6fd4", pantsColor: "#3f4b63", dress: "none", hairStyle: "short" } },
  { id: "cas_hoodie", label: "Amber Hoodie", category: "casual", patch: { outfitColor: "#f59e0b", pantsColor: "#39414f", dress: "none" } },
  { id: "cas_kurta_casual", label: "Casual Kurti", category: "casual", patch: { outfitColor: "#2f9e77", pantsColor: "#f0efe9", dress: "kurta" } },
  { id: "cas_holiday", label: "Holiday Tee", category: "casual", patch: { outfitColor: "#e85d75", pantsColor: "#e9e2d0", dress: "none" } },

  // ── Traditional (incl. sarees) ──
  { id: "trd_kurta", label: "Maroon Kurta Set", category: "traditional", patch: IDENTITY_PRESETS.sishna },
  { id: "trd_kasavu", label: "Kerala Kasavu Saree", category: "traditional", patch: { outfitColor: "#f7f1de", pantsColor: "#f7f1de", dress: "saree", hairStyle: "ponytail" } },
  { id: "trd_silk_red", label: "Silk Saree — Ruby", category: "traditional", patch: { outfitColor: "#b31e30", pantsColor: "#b31e30", dress: "saree" } },
  { id: "trd_silk_blue", label: "Silk Saree — Royal", category: "traditional", patch: { outfitColor: "#274690", pantsColor: "#274690", dress: "saree" } },
  { id: "trd_salwar", label: "Salwar Kameez — Teal", category: "traditional", patch: { outfitColor: "#147d78", pantsColor: "#efe7d7", dress: "kurta" } },
  { id: "trd_anarkali", label: "Anarkali — Rose", category: "traditional", patch: { outfitColor: "#d66496", pantsColor: "#f7f1de", dress: "gown" } },

  // ── Western ──
  { id: "wst_summer", label: "Summer Dress", category: "western", patch: { outfitColor: "#f2a65a", pantsColor: "#f2a65a", dress: "gown" } },
  { id: "wst_floral", label: "Floral Dress", category: "western", patch: { outfitColor: "#e77fb3", pantsColor: "#e77fb3", dress: "gown" } },
  { id: "wst_party", label: "Party Dress", category: "western", patch: { outfitColor: "#221f2b", pantsColor: "#221f2b", dress: "gown", accessory: "none" } },
  { id: "wst_denim", label: "Denim Day", category: "western", patch: { outfitColor: "#e9e4da", pantsColor: "#5a7fa6", dress: "none" } },

  // ── Special ──
  { id: "spc_birthday", label: "Birthday Queen", category: "special", patch: { outfitColor: "#8b5cf6", pantsColor: "#c084fc", dress: "gown", accessory: "bow" } },
  { id: "spc_beach", label: "Beach Day", category: "special", patch: { outfitColor: "#35c5d8", pantsColor: "#f6e7c1", dress: "none" } },
  { id: "spc_adventure", label: "Adventure Gear", category: "special", patch: { outfitColor: "#4b7f52", pantsColor: "#5b5f4a", dress: "none", backpack: true } },
  { id: "spc_carnival", label: "Carnival Lights", category: "special", patch: { outfitColor: "#e0509a", pantsColor: "#3b2b5f", dress: "none", accessory: "cap" } },
];
