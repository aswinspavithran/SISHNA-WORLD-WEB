// Profile identities. NEVER store PINs here — PINs live in server env only.
export type Role = "player" | "developer";

export interface ProfileDef {
  key: "sishna" | "aswin";
  saveId: string;
  displayName: string;
  role: Role;
  accent: string;
}

export const PROFILES: Record<ProfileDef["key"], ProfileDef> = {
  sishna: {
    key: "sishna",
    saveId: "sishna_player_save",
    displayName: "SISHNA",
    role: "player",
    accent: "#8b5cf6",
  },
  aswin: {
    key: "aswin",
    saveId: "aswin_developer_save",
    displayName: "ASWIN",
    role: "developer",
    accent: "#f59e0b",
  },
};

export const PROFILE_LIST: ProfileDef[] = [PROFILES.sishna, PROFILES.aswin];
