import "server-only";
import { createHash } from "node:crypto";

export type OfferSection = "surveys" | "offers";

export interface OfferwallPlacement {
  id: "cpx" | "bitlabs";
  name: string;
  section: OfferSection;
  /** Short line under the name on the tile. */
  tagline: string;
  /** What actually happens, shown before the user opens the wall. */
  blurb: string;
  typicalTime: string;
  typicalReward: string;
  /** Tile colour + monogram, so tiles are recognisable without partner logos. */
  tile: { bg: string; fg: string; mark: string };
  /** Env vars needed to render the wall (shown to admins only). */
  requiredEnv: string[];
  /** Null when not configured. */
  url: string | null;
}

/**
 * Builds offerwall placements for one user. The user id is injected on the
 * server; for CPX we also sign it so it can't be swapped in the browser.
 */
export function getOfferwalls(userId: string, email?: string): OfferwallPlacement[] {
  const cpxAppId = process.env.NEXT_PUBLIC_CPX_APP_ID;
  const cpxHash = process.env.CPX_SECURE_HASH;
  let cpxUrl: string | null = null;
  if (cpxAppId && cpxHash) {
    const secure = createHash("md5").update(`${userId}-${cpxHash}`).digest("hex");
    const u = new URL("https://offers.cpx-research.com/index.php");
    u.searchParams.set("app_id", cpxAppId);
    u.searchParams.set("ext_user_id", userId);
    u.searchParams.set("secure_hash", secure);
    if (email) u.searchParams.set("email", email);
    cpxUrl = u.toString();
  }

  const bitlabsToken = process.env.NEXT_PUBLIC_BITLABS_UID || process.env.NEXT_PUBLIC_BITLABS_TOKEN;
  let bitlabsUrl: string | null = null;
  if (bitlabsToken) {
    const u = new URL("https://web.bitlabs.ai/");
    u.searchParams.set("uid", userId);
    u.searchParams.set("token", bitlabsToken);
    bitlabsUrl = u.toString();
  }

  return [
    {
      id: "cpx",
      name: "CPX Research",
      section: "surveys",
      tagline: "Surveys",
      blurb: "Short surveys matched to your profile. If one ends early, you just weren't the right fit. Try the next.",
      typicalTime: "5 to 20 min",
      typicalReward: "Up to 250 pts",
      tile: { bg: "#0F172A", fg: "#3DDC97", mark: "CPX" },
      requiredEnv: ["NEXT_PUBLIC_CPX_APP_ID", "CPX_SECURE_HASH"],
      url: cpxUrl,
    },
    {
      id: "bitlabs",
      name: "BitLabs",
      section: "offers",
      tagline: "Games, apps & surveys",
      blurb: "Play a game to a certain level or try an app. Each offer lists exactly what you need to do to get paid.",
      typicalTime: "10 min to a few days",
      typicalReward: "Up to 5,000 pts",
      tile: { bg: "#E3FBEF", fg: "#052E1C", mark: "BL" },
      requiredEnv: ["NEXT_PUBLIC_BITLABS_UID"],
      url: bitlabsUrl,
    },
  ];
}
