import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.dirname(fileURLToPath(import.meta.url));

const nextConfig = {
  reactStrictMode: true,
  output: "standalone", // lets the desktop app bundle and run the built site
  outputFileTracingRoot: root,
};
export default nextConfig;
