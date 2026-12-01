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
void main();
