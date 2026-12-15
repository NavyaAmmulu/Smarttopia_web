import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";

import App from "./App";
import { VoiceProvider } from "./context/VoiceContext";
import "./index.css";

ReactDOM.createRoot(document.getElementById("root")).render(
    <React.StrictMode>
        <BrowserRouter>
            <VoiceProvider>
                <App />
            </VoiceProvider>
        </BrowserRouter>
    </React.StrictMode>
);
