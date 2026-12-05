"use client";

import { useEffect } from "react";
import { SYMBOL_ASSET_VERSION, activeBrandShortName } from "@/lib/site/brand";

export default function ManifestInjector() {
  useEffect(() => {
    const existingLink = document.querySelector('link[rel="manifest"]');
    if (!existingLink) {
      const link = document.createElement("link");
      link.rel = "manifest";
      // Rota dinâmica em app/manifest.ts; estáticos em public/ são fallback.
      link.href = "/manifest.webmanifest";
      document.head.appendChild(link);
    }

    const appleTouch = document.querySelector('link[rel="apple-touch-icon"]');
    if (!appleTouch) {
      const link = document.createElement("link");
      link.rel = "apple-touch-icon";
      link.href = `/icons/ri-apple-touch.png?v=${SYMBOL_ASSET_VERSION}`;
      link.setAttribute("sizes", "180x180");
      document.head.appendChild(link);
    } else {
      (appleTouch as HTMLLinkElement).href = `/icons/ri-apple-touch.png?v=${SYMBOL_ASSET_VERSION}`;
    }

    const metaTags = [
      { name: "theme-color", content: "#3A3A3A" },
      { name: "mobile-web-app-capable", content: "yes" },
      { name: "apple-mobile-web-app-capable", content: "yes" },
      { name: "apple-mobile-web-app-status-bar-style", content: "black-translucent" },
      { name: "apple-mobile-web-app-title", content: activeBrandShortName() },
    ];

    metaTags.forEach((tag) => {
      const existing = document.querySelector(`meta[name="${tag.name}"]`);
      if (!existing) {
        const meta = document.createElement("meta");
        meta.name = tag.name;
        meta.content = tag.content;
        document.head.appendChild(meta);
      }
    });
  }, []);

  return null;
}
