import { createRoot } from "react-dom/client";
import App from "./App";
import "./index.css";
import { initializeFirebaseData, startPriceFluctuations } from "./lib/initFirebase";

initializeFirebaseData().then(() => {
  startPriceFluctuations();
});

createRoot(document.getElementById("root")!).render(<App />);
