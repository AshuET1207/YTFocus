import { defineManifest } from "@crxjs/vite-plugin";
import pkg from "./package.json";

export default defineManifest({
  manifest_version: 3,
  name: "Study Mode for YouTube",
  version: pkg.version,
  description: "Keep YouTube a place to study.",
  permissions: ["storage"],
  host_permissions: ["https://www.youtube.com/*"],
  action: {
    default_popup: "src/popup/index.html",
    default_title: "Study Mode",
    default_icon: {
      16: "public/icons/icon-16.png",
      32: "public/icons/icon-32.png",
    },
  },
  background: { service_worker: "src/background/index.ts", type: "module" },
  content_scripts: [
    {
      matches: ["https://www.youtube.com/*"],
      js: ["src/content/index.ts"],
      css: ["src/content/hide.css"],
      run_at: "document_start",
    },
  ],
  options_ui: { page: "src/library/index.html", open_in_tab: true },
  minimum_chrome_version: "105", // hide.css relies on :has()
  icons: {
    16: "public/icons/icon-16.png",
    32: "public/icons/icon-32.png",
    48: "public/icons/icon-48.png",
    128: "public/icons/icon-128.png",
  },
});
