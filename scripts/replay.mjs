import { spawn } from "node:child_process";
// Each independent shard runs a different subset of the finite release seeds.
await Promise.all(
  Array.from(
    { length: 8 },
    (_, i) =>
      new Promise((resolve) => {
        const test = spawn(
          process.execPath,
          [
            "node_modules/vitest/vitest.mjs",
            "run",
            "tests/replay.test.ts",
            "--reporter=verbose",
          ],
          {
            stdio: "inherit",
            env: { ...process.env, VITE_REPLAY_SHARD: String(i) },
          },
        );
        test.on("exit", (code) => {
          if (code !== 0) process.exitCode = 1;
          resolve();
        });
      }),
  ),
);
