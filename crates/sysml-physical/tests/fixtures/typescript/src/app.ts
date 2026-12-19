import { helper } from "./util";

export const run = (n: number): number => helper(n) * 2;

export class Service {
  handle(v: number): number {
    return run(v);
  }
}
