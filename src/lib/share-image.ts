import shareImage from "@/assets/vlnd-link.png.asset.json";
import { PRODUCT_SITE } from "@/lib/product-links";

/** Link preview of pages without a picture of their own: the plain vlnd wordmark. */
export const SHARE_IMAGE_URL = `${PRODUCT_SITE}${shareImage.url}`;

export const SHARE_IMAGE_META: ({ property: string; content: string } | { name: string; content: string })[] = [
  { property: "og:image", content: SHARE_IMAGE_URL },
  { property: "og:image:width", content: "1200" },
  { property: "og:image:height", content: "630" },
  { property: "og:image:alt", content: "vlnd" },
  { name: "twitter:image", content: SHARE_IMAGE_URL },
];
