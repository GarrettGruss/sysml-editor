export const trace: string[] = [];
export const t = (m: string): void => { trace.push(`${Math.round(performance.now())} ${m}`); };
