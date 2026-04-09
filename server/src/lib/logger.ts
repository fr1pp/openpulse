export function log(...args: unknown[]): void {
  process.stdout.write(`${args.map(String).join(" ")}\n`);
}
