import { afterEach, expect, it, vi } from "vitest";
import { platform } from "../src/platform/platform";
import { fresh, loadSave, persist } from "../src/storage/saveStore";
import { themes } from "../src/data/themes";

afterEach(() => vi.restoreAllMocks());

it.each(["cartoon", "model3d"] as const)(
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
  "defaults legacy or invalid foodStyle %j to model3d and keeps progress",
  async (foodStyle) => {
    const save = fresh();
    expect(save.foodStyle).toBe("model3d");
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
