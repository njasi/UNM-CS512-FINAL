import { SCENE_PIRATE, SCENE_PIRATE_PREVIEW, SCENE_SIMPLE } from "../../scenes";
import { SCENE_TV, SCENE_TV_PREVIEW } from "../../scenes/tv";
import { SCENE_MODERN, SCENE_MODERN_PREVIEW } from "../../scenes/modern";

const MENU_ITEMS = [
  {
    title: "Dalila",
    subtitle: "Samba no Pé",
    difficulty: "Easy",
    number: "00",
    id: SCENE_SIMPLE,
    gameId: SCENE_SIMPLE,
    selected: false,
  },
  {
    title: "Pirate Party",
    subtitle: "Rosie Perez, Soul Train Legend",
    difficulty: "Easy",
    number: "01",
    id: SCENE_PIRATE_PREVIEW,
    gameId: SCENE_PIRATE,
    selected: true,
  },
  {
    title: "Madrone",
    subtitle: "Beautiful Modern Flow",
    difficulty: "Very Hard",
    number: "03",
    id: SCENE_MODERN_PREVIEW,
    gameId: SCENE_MODERN,
    selected: false,
  },
  {
    title: "SchnipselTerror",
    subtitle: "Gabber Like a Boss",
    difficulty: "Brutal",
    number: "04",
    id: SCENE_TV_PREVIEW,
    gameId: SCENE_TV,
    selected: false,
  },
];

/**
 * Create a single button for the song selector
 * @param {string} title
 * @param {string} subtitle
 * @param {string} difficulty
 * @param {string} number
 * @param {string} id
 * @param {bool} selected
 * @returns
 */
function createSongButton(
  title,
  subtitle,
  difficulty,
  number,
  id,
  gameId,
  selected = false,
) {
  return `<button id="${id}" class="scene-card${selected ? " selected" : ""}" type="button" data-title="${title}" data-game-id="${gameId}">
        <span class="scene-number">${number}</span>
        <span class="scene-copy">
            <span class="scene-name">${title}</span>
            <span class="scene-subtitle">${subtitle}</span>
        </span>
        <span class="scene-difficulty">${difficulty}</span>
    </button>`;
}

/**
 * Create and add song selection buttons to the menu
 * @param {HTMLElement} target parent element of the buttons (docujent will work)
 * @param {Function} switchPreviewCb callback to call to switch between scenes
 */
export function setupMenuButtons(switchPreviewCb, target = document) {
  const selectedDanceName = document.getElementById("selected-scene-name");
  const playingTrack = document.getElementById("playing-track");
  let innerHTML = "";
  let selectedSongId;
  let selectedSongGameId;

  for (let i = 0; i < MENU_ITEMS.length; i++) {
    const songConfig = MENU_ITEMS[i];
    innerHTML += createSongButton(
      songConfig.title,
      songConfig.subtitle,
      songConfig.difficulty,
      songConfig.number,
      songConfig.id,
      songConfig.gameId,
      songConfig.selected,
    );
    if (songConfig.selected) {
      selectedSongId = songConfig.id;
      selectedSongGameId = songConfig.gameId;
      selectedDanceName.innerHTML = songConfig.title;
      playingTrack.innerHTML = songConfig.title;
    }
  }

  // quick and dirty innerHTML set we should really clean up later
  target.getElementById("scene-list").innerHTML = innerHTML;

  [...document.getElementsByClassName("scene-card")].forEach((e) => {
    e.addEventListener("click", (e) => {
      document.getElementById(selectedSongId).classList.remove("selected");
      e.currentTarget.classList.add("selected");

      const title = e.currentTarget.getAttribute("data-title");
      selectedDanceName.innerHTML = title;
      playingTrack.innerHTML = title;

      if (selectedSongId !== e.currentTarget.id) {
        selectedSongId = e.currentTarget.id;
        selectedSongGameId = e.currentTarget.getAttribute("data-game-id");

        switchPreviewCb(selectedSongId);
      }
    });
  });

  document.getElementById("start-dance").addEventListener("click", (event) => {
    switchPreviewCb(selectedSongGameId);
    document.getElementById("demo").classList.add("in-game");
  });

  document
    .getElementById("return-to-menu")
    .addEventListener("click", (event) => {
      switchPreviewCb(selectedSongId);
      document.getElementById("demo").classList.remove("in-game");
    });
}
