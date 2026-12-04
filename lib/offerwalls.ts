import "server-only";
import { createHash } from "node:crypto";

export type OfferCategory = "surveys" | "offers";

export interface OfferwallPlacement {
  id: "cpx" | "bitlabs";
  name: string;
  categories: OfferCategory[];
  blurb: string;
  typicalTime: string;
  typicalReward: string;
  /** Env vars needed to render the wall. */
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
      categories: ["surveys"],
      blurb: "Short opinion surveys matched to your profile. Some end early if you don't fit — that's normal.",
      typicalTime: "3–20 min",
      typicalReward: "25–250 pts",
      requiredEnv: ["NEXT_PUBLIC_CPX_APP_ID", "CPX_SECURE_HASH"],
      url: cpxUrl,
    },
    {
      id: "bitlabs",
      name: "BitLabs",
      categories: ["surveys", "offers"],
      blurb: "Surveys plus app and game offers. Offers pay when you reach the milestone listed on each task.",
      typicalTime: "5 min – a few days",
      typicalReward: "20–5,000 pts",
      requiredEnv: ["NEXT_PUBLIC_BITLABS_UID"],
      url: bitlabsUrl,
    },
  ];
}
