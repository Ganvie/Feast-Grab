import { useState, useEffect, useLayoutEffect, useRef } from "react";
import { platform } from "./platform/platform";
import { sound } from "./engine/SoundManager";
import { type Level, levels, makeHellLevel } from "./data/levels";
import { persist, record, type Save } from "./storage/saveStore";
import { HomeScreen } from "./components/HomeScreen";
import { ThemeModal } from "./components/ThemePicker";
import { HellPicker } from "./components/HellPicker";
import "./components/themes.css";
import { CollectionModal, SettingsModal } from "./components/CollectionModal";
import { LevelSelect } from "./components/LevelSelect";
import { GameScreen, type Navigation } from "./components/GameScreen";
import s from "./components/ui.module.css";
export default function App({ initial }: { initial: Save }) {
  const [save, setSave] = useState(initial);
  const foodPicker = {
    foodStyle: save.foodStyle,
    selectFood: (foodStyle: Save["foodStyle"]) =>
      setSave((old) => ({ ...old, foodStyle })),
  };
  const [preview, setPreview] = useState(false);
  const [modal, setModal] = useState<
    "collection" | "settings" | "theme" | "hell"
  >();
  const [screen, setScreen] = useState<"home" | "map" | Level>("home");
  const [round, setRound] = useState(0);
  const nav = useRef<Navigation>({ back: () => {}, hide: () => {} });
  const inHell = typeof screen !== "string" && screen.hell;
  useLayoutEffect(() => {
    const root = document.documentElement;
    // The inferno keeps its own palette, including the safe area and dialogs.
    root.dataset.theme = inHell ? "cozy" : save.theme;
    root.toggleAttribute("data-hell", inHell);
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute(
        "content",
        getComputedStyle(root).getPropertyValue("--paper").trim(),
      );
    platform.statusBar(inHell || save.theme === "cyber");
  }, [save.theme, inHell]);
  const close = () => setModal(undefined),
    home = () => setScreen("home"),
    map = () => setScreen("map");
  if (typeof screen === "string")
    nav.current = {
      back: modal ? close : screen === "map" ? home : platform.exit,
      hide: () => {},
    };
  useEffect(
    () =>
      platform.connect(
        () => nav.current.back(),
        () => {
          nav.current.hide();
          sound.stop();
        },
      ),
    [],
  );
  useEffect(() => {
    sound.enabled = save.sound;
    if (!save.sound) sound.stop();
    void persist(save);
  }, [save]);
  return (
    <main className={s.app} onPointerDownCapture={() => sound.unlock()}>
      {screen === "home" ? (
        <HomeScreen
          save={save}
          map={map}
          hell={() => setModal("hell")}
          open={setModal}
        />
      ) : screen === "map" ? (
        <LevelSelect
          save={save}
          preview={preview}
          setPreview={setPreview}
          play={setScreen}
          home={home}
        />
      ) : (
        <GameScreen
          {...foodPicker}
          key={screen.id + "-" + round}
          level={screen}
          preview={!screen.hell && preview}
          haptic={save.haptic}
          shake={save.shake}
          retry={() => setRound((r) => r + 1)}
          leave={screen.hell ? home : map}
          next={() => setScreen(levels[screen.id])}
          navigation={nav}
          save={(g) =>
            setSave((old) => record(old, g, !screen.hell && preview))
          }
        />
      )}
      {modal === "collection" && <CollectionModal close={close} save={save} />}
      {modal === "hell" && (
        <HellPicker
          value={save.hellLayers}
          records={save.hellRecords}
          change={(hellLayers) => setSave((old) => ({ ...old, hellLayers }))}
          close={close}
          play={() => {
            close();
            setScreen(makeHellLevel(save.hellLayers));
          }}
        />
      )}
      {modal === "theme" && (
        <ThemeModal
          {...foodPicker}
          value={save.theme}
          close={close}
          select={(theme) => {
            setSave((old) => ({ ...old, theme }));
            close();
          }}
        />
      )}
      {modal === "settings" && (
        <SettingsModal close={close} save={save} change={setSave} />
      )}
    </main>
  );
}
