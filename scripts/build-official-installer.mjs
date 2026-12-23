// Release packaging only. Neither npm install nor the desktop invokes a compiler.
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

if (process.platform !== "win32") throw Error("Build the desktop worker on Windows");
const framework = path.join(process.env.SystemRoot, "Microsoft.NET");
const compiler = path.join(framework, "Framework64/v4.0.30319/csc.exe");
const automation = path.join(framework, "assembly/GAC_MSIL/System.Management.Automation",
  "v4.0_3.0.0.0__31bf3856ad364e35/System.Management.Automation.dll");
const lib = fileURLToPath(new URL("../lib/", import.meta.url));
const worker = path.join(lib, "official-installer.exe");
execFileSync(compiler, [
  "/nologo", "/target:winexe", "/platform:anycpu", "/optimize+", "/warnaserror+",
  "/reference:System.Web.Extensions.dll", "/reference:System.Management.dll", "/reference:" + automation,
  "/out:" + worker, path.join(lib, "windows-asar-handoff.cs"), fileURLToPath(new URL("./official-installer.cs", import.meta.url)),
], { stdio: "inherit" });
const sha256 = createHash("sha256").update(fs.readFileSync(worker)).digest("hex");
fs.writeFileSync(path.join(lib, "official-installer.json"), JSON.stringify({sha256, handoff:1}) + "\n");
