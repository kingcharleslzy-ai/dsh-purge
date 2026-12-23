// Entry point for one verified fallback invocation. Keep the host CLI's
// original argv and profile management, changing only its support directory.
import {pathToFileURL} from "node:url";
import {checkDesktopCli} from "./desktop-pnpm.js";
const [, , cli, support] = process.argv;
checkDesktopCli(cli);
process.argv.splice(1, 3, cli);
const {runDesktopCli} = await import(pathToFileURL(cli));
await runDesktopCli(support);
