/** The one place that writes to the console: stdout under Bun, Workers Logs on Cloudflare. */
export function log(message: string): void {
  console.log(message);
}
