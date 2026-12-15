import "./lib/migrateBrand";
// src/main.jsx
import { StrictMode } from "react";
import { createRoot }  from "react-dom/client";
import { createBrowserRouter } from "react-router";
import { RouterProvider } from "react-router/dom";
import App             from "./App.jsx";

// Una sola ruta comodín: App decide qué mostrar según src/routes.js.
const router = createBrowserRouter([{ path:"*", element:<App/> }]);

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <RouterProvider router={router}/>
  </StrictMode>
);
