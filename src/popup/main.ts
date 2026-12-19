import { get, update, subscribe } from "../shared/storage";
import type { Settings } from "../shared/types";
import { dayKey, formatDuration } from "../shared/time";
import type { DayUsage } from "../shared/types";
import { formatCountdown } from "../shared/time";

const boxes = document.querySelectorAll<HTMLInputElement>("input[data-key]");
const todayEl = document.getElementById("today")!;
const renderToday = (u: DayUsage) => {
  todayEl.textContent = formatDuration(u[dayKey()] ?? 0);
};

const gateStatus = document.getElementById("gate-status")!;
const lockNow = document.getElementById("lock-now") as HTMLButtonElement;
let unlockUntil = 0;

function render(s: Settings) {
  boxes.forEach((box) => {
    box.checked = s[box.dataset.key as keyof Settings];
  });
}

get("settings").then(render);
subscribe("settings", render);

boxes.forEach((box) => {
  box.addEventListener("change", () => {
    const key = box.dataset.key as keyof Settings;
    update("settings", (s) => ({ ...s, [key]: box.checked }));
  });
});

get("usage").then(renderToday);
subscribe("usage", renderToday);

document.getElementById("open-library")!.addEventListener("click", () => {
  chrome.runtime.openOptionsPage();
  window.close();
});

function paintGate() {
  const left = unlockUntil - Date.now();
  gateStatus.textContent =
    left > 0 ? `Unlocked · ${formatCountdown(left)} left` : "Locked";
  lockNow.hidden = left <= 0;
}
get("gate").then((g) => {
  unlockUntil = g.unlockUntil;
  paintGate();
});
subscribe("gate", (g) => {
  unlockUntil = g.unlockUntil;
  paintGate();
});
setInterval(paintGate, 1000);
lockNow.addEventListener("click", () =>
  update("gate", (g) => ({ ...g, unlockUntil: 0 })),
);
