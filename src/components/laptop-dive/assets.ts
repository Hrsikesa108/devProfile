// The brief requires these exact remote URLs: do not download, re-host or crop them.
const CF = "https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/";

const hx = (file: string, width = 2048) =>
  `https://images.higgs.ai/?default=1&output=webp&url=${encodeURIComponent(CF + file)}&w=${width}&q=85`;

/** Hero photo, 3:2. */
export const PLATE = hx("hf_20261111_001031_a09dc558-2c69-4e05-83a4-5f01ebdd1363.png");
/** Laptop square to camera with a black display, 3:2. Matches the clip's last frame. */
export const CASE_PLATE = hx("hf_20261111_001031_4a7c3fd9-2168-4219-9736-096a17bbb0e2.png");
/** Transparent cutout of the man, pixel-aligned with PLATE. */
export const CUTOUT = hx("hf_20261111_001143_ec356b1a-50a2-4b50-82fc-e346c914a406.png");
/** Transparent lanyard with an empty ID sleeve. */
export const LANYARD = hx("hf_20261111_001143_65c037e6-0768-4b12-9f17-17be132ce16b.png", 1200);
/** Camera move from PLATE to CASE_PLATE, 1280x720, 5.04 s, one keyframe. */
export const DIVE_CLIP = `${CF}hf_20261111_001144_2b054228-95af-41d5-922d-b02979fe485b.mp4`;
