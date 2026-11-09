import { Provider } from "react-redux";
import { store } from "./store/store";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import "bootstrap/dist/css/bootstrap.min.css";
import "./styles/cepheids.css";
import { CepheidsApp } from "./CepheidsApp";
createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <Provider store={store}><BrowserRouter>
      <CepheidsApp />
    </BrowserRouter></Provider>
  </StrictMode>,
);
