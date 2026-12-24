import { describe, expect, it } from "vitest";
import changelog from "../../CHANGELOG.md?raw";
import packageJson from "../../package.json?raw";
import cargoLock from "../../src-tauri/Cargo.lock?raw";
import cargoToml from "../../src-tauri/Cargo.toml?raw";
import tauriConfig from "../../src-tauri/tauri.conf.json?raw";

describe("version", () => {
  it("is the same everywhere, so the release files get the right name", () => {
    const { version } = JSON.parse(packageJson);
    expect(JSON.parse(tauriConfig).version).toBe(version);
    expect(cargoToml).toContain(`name = "mdhaus"\nversion = "${version}"`);
    expect(cargoLock).toContain(`name = "mdhaus"\nversion = "${version}"`);
    expect(changelog).toContain(`## ${version}`);
  });
});
