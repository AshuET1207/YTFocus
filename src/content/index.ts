import { initGate, isGated } from "./gate";
import { initHide } from "./hide";
import { initNav, shutdownNav } from "./nav";
import { initStudyButton } from "./studyButton";
import { initNotesPanel } from "./notesPanel";
import { initTimeTracker } from "./timeTracker";
import { watchContext } from "./lifecycle";

initGate();
initHide();
initStudyButton();
initNotesPanel();
initTimeTracker(isGated);
initNav();

watchContext(() => {
  shutdownNav(); // runs each module's cleanup and stops re-injection
  document.getElementById("ys-study-button")?.remove();
  document.getElementById("ys-notes-panel")?.remove();
});