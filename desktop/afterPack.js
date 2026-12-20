const fs = require("node:fs");
const path = require("node:path");

// electron-builder drops every node_modules folder from extraResources, so copy the server in ourselves.
exports.default = async function afterPack(context) {
  const { appOutDir, electronPlatformName, packager } = context;
  const resources =
    electronPlatformName === "darwin"
      ? path.join(appOutDir, `${packager.appInfo.productFilename}.app`, "Contents", "Resources")
      : path.join(appOutDir, "resources");
  fs.cpSync(path.join(__dirname, "server"), path.join(resources, "server"), { recursive: true });
};
