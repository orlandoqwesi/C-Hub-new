/**
 * Capacitor-only entry point.
 * Uses createRoot (client-side rendering) instead of TanStack Start's
 * hydrateRoot (SSR hydration) so the app works inside Capacitor's WebView
 * which serves static files without a server.
 */
import { StrictMode } from "react";
import ReactDOM from "react-dom/client";
import { RouterProvider } from "@tanstack/react-router";
import { getRouter } from "./router";
import "./styles.css";

const router = getRouter();

ReactDOM.createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <RouterProvider router={router} />
  </StrictMode>,
);
