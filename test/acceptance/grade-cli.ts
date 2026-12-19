/** Usage: npx tsx test/acceptance/grade-cli.ts <workspace> [docFolder]; set SYSML_LIBRARY to the standard library folder. Prints JSON, then a Markdown table. */
import { formatGrade, gradeWorkspace } from "./grade.js";

const [workspace, docFolder] = process.argv.slice(2);
if (!workspace) {
  console.error("usage: grade-cli.ts <workspace> [docFolder]");
  process.exit(2);
}
async function main() {
  const g = await gradeWorkspace(workspace!, docFolder);
  console.log(JSON.stringify(g, null, 2));
  console.log("\n" + formatGrade(g));
}
// The model server the grade uses is an unref'd child process, so keep the event loop alive until the grade is printed:
// otherwise Node exits with code 0 and prints nothing while it waits for the server's answer.
const alive = setInterval(() => {}, 1 << 30);
main().then(
  () => clearInterval(alive),
  (e: unknown) => {
    console.error(e instanceof Error ? e.stack ?? e.message : String(e));
    process.exit(1);
  },
);
