import { afterEach, expect, it, vi } from "vitest";
import { platform } from "../src/platform/platform";
import { fresh, loadSave, persist } from "../src/storage/saveStore";
import { themes } from "../src/data/themes";

afterEach(() => vi.restoreAllMocks());
it.each([0, 1, 6, 10, 15, 50, 100, 101, -1, 5.5, "30", null, undefined])(
  "loads hellLayers %j without losing other fields",
  async (hellLayers) => {
    const save = fresh();
    save.stars[0] = 3;
    vi.spyOn(platform, "read").mockResolvedValue(
      JSON.stringify({ ...save, hellLayers, bestHellLayers: undefined }),
    );
    const valid =
      typeof hellLayers === "number" &&
      Number.isInteger(hellLayers) &&
      hellLayers >= 0 &&
      hellLayers <= 100;
    expect(await loadSave()).toEqual({
      ...save,
      hellLayers: valid ? hellLayers : 10,
    });
  },
);

it.each(["goose", "cartoon", "model3d"] as const)(
  "persists %s food",
  async (foodStyle) => {
    const write = vi.spyOn(platform, "write").mockResolvedValue();
    const save = { ...fresh(), foodStyle };
    await persist(save);
    vi.spyOn(platform, "read").mockResolvedValue(write.mock.calls[0][1]);
    expect(await loadSave()).toEqual(save);
  },
);

it.each([undefined, null, false, 42, "3d", "Cartoon", ["cartoon"], {}])(
  "defaults legacy or invalid foodStyle %j to goose and keeps progress",
  async (foodStyle) => {
    const save = fresh();
    expect(save.foodStyle).toBe("goose");
    save.theme = "porcelain";
    save.stars[4] = 3;
    save.hell.groups = 12;
    save.collection = [0, 5, 21];
    vi.spyOn(platform, "read").mockResolvedValue(
      JSON.stringify({ ...save, foodStyle }),
    );
    expect(await loadSave()).toEqual(save);
  },
);

it.each(themes)("round-trips the $id theme", async ({ id }) => {
  const write = vi.spyOn(platform, "write").mockResolvedValue();
  await persist({ ...fresh(), theme: id });
  const [key, value] = write.mock.calls[0];
  const read = vi.spyOn(platform, "read").mockResolvedValue(value);
  expect((await loadSave()).theme).toBe(id);
  expect(read).toHaveBeenCalledWith(key);
});

it.each([undefined, null, 42, "unknown", "toString", ["cyber"]])(
  "repairs missing or invalid theme %j without dropping progress",
  async (theme) => {
    const save = fresh();
    save.stars[3] = 2;
    save.collection = [1, 7, 20];
    save.hell.wins = 1;
    save.sound = false;
    vi.spyOn(platform, "read").mockResolvedValue(
      JSON.stringify({ ...save, theme }),
    );
    expect(await loadSave()).toEqual({ ...save, theme: "cozy" });
  },
);

it("migrates v1 without assigning aggregate wins to an arbitrary layer", async () => {
  const save = fresh();
  save.hell = { wins: 4, fastest: 123400, groups: 88, combo: 13 };
  save.stars[3] = 2;
  save.collection = [2, 18];
  vi.spyOn(platform, "read").mockResolvedValue(
    JSON.stringify({ ...save, version: 1, hellRecords: undefined }),
  );
  expect(await loadSave()).toEqual(save);
});
