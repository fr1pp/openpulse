import { log } from "../lib/logger";

describe("log", () => {
  let writeSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    writeSpy = vi.spyOn(process.stdout, "write").mockImplementation(() => true);
  });

  afterEach(() => {
    writeSpy.mockRestore();
  });

  it('calls process.stdout.write with "hello world\\n" for log("hello", "world")', () => {
    log("hello", "world");
    expect(writeSpy).toHaveBeenCalledWith("hello world\n");
  });

  it('calls process.stdout.write with "\\n" for log()', () => {
    log();
    expect(writeSpy).toHaveBeenCalledWith("\n");
  });

  it('calls process.stdout.write with "42 true\\n" for log(42, true) — converts non-strings', () => {
    log(42, true);
    expect(writeSpy).toHaveBeenCalledWith("42 true\n");
  });

  it('calls process.stdout.write with "single\\n" for log("single")', () => {
    log("single");
    expect(writeSpy).toHaveBeenCalledWith("single\n");
  });
});
