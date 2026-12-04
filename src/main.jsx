import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import LaserSite from "./laser/LaserSite.jsx";

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <LaserSite />
  </StrictMode>
);
