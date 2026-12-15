import {repairWindowsRuntime} from "./windows-runtime-repair.mjs";

if (process.send) {
  const [resources,home,version] = process.argv.slice(2);
  try {
    const result = await repairWindowsRuntime(resources,home,version,step=>process.send({step}));
    process.send({result});
  } catch (error) {
    process.send({error:error.message});
    process.exitCode=1;
  }
}
