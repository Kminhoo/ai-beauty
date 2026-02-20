import type { MetadataRoute } from "next";
import { absoluteUrl, getBaseUrl } from "@/shared/seo";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", "/services"],
        disallow: ["/login", "/mypage", "/api/"],
      },
    ],
    sitemap: absoluteUrl("/sitemap.xml"),
    host: getBaseUrl(),
  };
}
