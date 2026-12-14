import { createRoot } from "react-dom/client";
import { loadSave } from "./storage/saveStore";
import App from "./App";
void loadSave().then((initial) =>
  createRoot(document.getElementById("root")!).render(
    <App initial={initial} />,
  ),
);
