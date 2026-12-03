import { Scene } from "PotatoEngine";
import { setupMenuButtons } from "./menu";

/**
 * Attach event listeners to the html elements
 * @param {Scene} scene
 */
export function setupInputControls(scene) {
  setupMenuButtons((songId) => scene.switchScene(songId), scene);
}
