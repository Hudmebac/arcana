// Copies the web game files into desktop/app so electron-builder can pack them.
import { cpSync, mkdirSync, rmSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, "..");
const out = path.join(here, "app");

rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });

for (const item of ["index.html", "styles.css", "src", "vendor"]) {
  cpSync(path.join(root, item), path.join(out, item), { recursive: true });
}

console.log("Copied game files to", out);

// electron-builder signs the app files, the uninstaller and Setup.exe on its
// own when a certificate is in the environment. The build still works without
// one: the installer is then unsigned. Set REQUIRE_SIGNING=1 to make a missing
// certificate stop the build instead.
const certLink = process.env.WIN_CSC_LINK || process.env.CSC_LINK;
const certPassword = process.env.WIN_CSC_KEY_PASSWORD || process.env.CSC_KEY_PASSWORD;

if (certLink) {
  const source = /^[a-z]+:\/\//i.test(certLink) || certLink.length > 260 ? "base64 or URL" : certLink;
  console.log("Code signing: on (" + source + ")" + (certPassword ? "" : ", no password set"));
  if (/\.pfx$|\.p12$/i.test(certLink) && !/^[a-z]+:\/\//i.test(certLink)) {
    console.log("Certificate file:", path.resolve(certLink));
  }
} else if (process.env.REQUIRE_SIGNING === "1") {
  console.error("REQUIRE_SIGNING=1 is set, but WIN_CSC_LINK / CSC_LINK is not set.");
  console.error("Set the certificate variables, or unset REQUIRE_SIGNING to build an unsigned installer.");
  process.exit(1);
} else {
  console.log("Code signing: off. Set WIN_CSC_LINK and WIN_CSC_KEY_PASSWORD to sign the installer.");
}
