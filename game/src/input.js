// Input: mouse, touch and full keyboard control funnel into the same
// callbacks, so every action works three ways.

import { pixelToTile } from "./config.js";
import { buttonRects, missionNode } from "./render.js";
import { MISSIONS } from "./maps.js";

export function attachInput(canvas, state, actions) {
  function toCanvas(event) {
    const rect = canvas.getBoundingClientRect();
    const src = event.touches ? event.touches[0] : event;
    return {
      px: (src.clientX - rect.left) * (canvas.width / rect.width),
      py: (src.clientY - rect.top) * (canvas.height / rect.height),
    };
  }
  canvas.addEventListener("pointermove", (event) => {
    const { px, py } = toCanvas(event);
    actions.hover(pixelToTile(px, py), px, py);
  });
  canvas.addEventListener("pointerdown", (event) => {
    event.preventDefault();
    canvas.focus();
    const { px, py } = toCanvas(event);
    for (const b of buttonRects(state)) {
      if (px >= b.x && px <= b.x + b.w && py >= b.y && py <= b.y + b.h) {
        actions.button(b.id);
        return;
      }
    }
    if (state.screen === "campaign") {
      MISSIONS.forEach((m, i) => {
        const p = missionNode(i);
        if (Math.hypot(px - p.x, py - p.y) < 58) actions.campaignPick(i);
      });
      return;
    }
    const tile = pixelToTile(px, py);
    if (tile) actions.tile(tile.x, tile.y);
  });

  window.addEventListener("keydown", (event) => {
    const k = event.key;
    const lower = k.toLowerCase();
    if (["arrowup", "arrowdown", "arrowleft", "arrowright", " ", "tab"].includes(lower)) event.preventDefault();
    if (lower === "arrowup" || lower === "w" && state.screen !== "battle") actions.cursor(0, -1);
    else if (lower === "arrowdown" || lower === "s") actions.cursor(0, 1);
    else if (lower === "arrowleft" || lower === "a") actions.cursor(-1, 0);
    else if (lower === "arrowright" || lower === "d") actions.cursor(1, 0);
    else if (k === "Enter" || k === " ") actions.confirm();
    else if (k === "Escape") actions.cancel();
    else if (k === "Tab") actions.nextUnit();
    else if (lower === "e") actions.button("endturn");
    else if (lower === "q") actions.button("ability");
    else if (lower === "w") actions.button("wait");
    else if (lower === "h") actions.toggleHelp();
    else if (lower === "m") actions.toggleMute();
    else if (lower === "r" && state.screen === "battle") actions.button("restart");
    else if (["1", "2", "3"].includes(k) && state.screen === "upgrade") {
      actions.button(["up-hp", "up-atk", "up-move"][Number(k) - 1]);
    }
  });
}
