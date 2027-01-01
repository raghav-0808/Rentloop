import React from "react";
import { createRoot } from "react-dom/client";
import App from "./App.jsx";
import { AuthProvider } from "./context/AuthContext.jsx";
import { FavouritesProvider } from "./context/FavouritesContext.jsx";
import { LocationProvider } from "./context/LocationContext.jsx";
import ErrorBoundary from "./components/common/ErrorBoundary.jsx";
import "./styles.css";

createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <AuthProvider>
      <LocationProvider>
        <FavouritesProvider>
          <ErrorBoundary>
            <App />
          </ErrorBoundary>
        </FavouritesProvider>
      </LocationProvider>
    </AuthProvider>
  </React.StrictMode>,
);
