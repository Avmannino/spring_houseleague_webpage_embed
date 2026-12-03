import { createRoot } from "react-dom/client";

import App from "./app/App.tsx";
import "./styles/index.css";

import { initWixAutoHeight } from "./wixAutoHeight.js";

createRoot(document.getElementById("root")!).render(
  <App />
);

initWixAutoHeight();