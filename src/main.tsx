import { createRoot } from "react-dom/client";

import App from "./app/App.tsx";
import "./styles/index.css";

import { initWixAutoHeight } from "./wixAutoHeight.js";

/*
  Apply the embedded-page layout
  before React renders the page.
*/

if (window.parent !== window) {
  document.documentElement.classList.add(
    "wix-auto-height"
  );
}

createRoot(
  document.getElementById("root")!
).render(
  <App />
);

/*
  Initialize communication with
  the Wix custom element.
*/

initWixAutoHeight();