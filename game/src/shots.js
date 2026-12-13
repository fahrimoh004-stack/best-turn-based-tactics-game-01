// Screenshot staging (?shot=cover|preview|campaign|boss): deterministic
// seeded scenes that play by the real rules — real units, real ranges,
// real damage preview — arranged so a still frame reads clearly.

export function stageShot(state, shot, actions) {
  const clearBanner = () => { state.banner = ""; state.bannerUntil = 0; };
  if (shot === "campaign") {
    state.unlocked = 4;
    state.campaignCursor = 3;
    actions.showCampaign();
    return true;
  }
  if (shot === "cover") {
    actions.startMission(2, "crescent-cover"); clearBanner();
    // Advance heroes toward the bridge so both forces share the frame.
    actions.teleport("knight", 4, 4);
    actions.teleport("archer", 3, 3);
    actions.teleport("mage", 3, 5);
    actions.teleport("medic", 2, 4);
    state.round = 3;
    actions.selectKind("knight");
    state.cursor = { x: 5, y: 4 };
    actions.refreshOverlays();
    state.log = ["Bulan holds the bridge approach.", "Sari covers from the pines ♣.", "Choose a blue tile to move."];
    return true;
  }
  if (shot === "preview") {
    actions.startMission(3, "crescent-preview"); clearBanner();
    actions.teleport("archer", 7, 3);
    actions.teleport("knight", 5, 6);
    actions.teleport("mage", 4, 5);
    state.round = 4;
    actions.selectKind("archer");
    actions.markMoved("archer");
    actions.previewKind("hexer");
    state.log = ["Sari lines up a shot from high ground ▲.", "Check hit % and the counter before striking."];
    return true;
  }
  if (shot === "boss") {
    actions.startMission(6, "crescent-boss"); clearBanner();
    actions.teleport("knight", 4, 5);
    actions.teleport("lancer", 7, 5);
    actions.teleport("archer", 3, 6);
    actions.teleport("mage", 8, 6);
    actions.teleport("medic", 5, 7);
    actions.woundKind("warden", 22);
    state.round = 6;
    actions.selectKind("mage");
    state.cursor = { x: 5, y: 3 };
    actions.refreshOverlays();
    state.log = ["The Eclipse Warden is wounded!", "Spread out — its blast hits the nearest hero."];
    return true;
  }
  return false;
}
