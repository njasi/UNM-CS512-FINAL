import { Scene } from "PotatoEngine";
import {
  SCENE_PIRATE,
  SCENE_PIRATE_PREVIEW,
  SCENE_SIMPLE,
  SCENE_SIMPLE_PREVIEW,
  SCENE_STAGE,
  SCENE_STAGE_PREVIEW
} from "../../scenes";
import {
  SCENE_TEAPOT_VOID,
  SCENE_TEAPOT_VOID_PREVIEW,
} from "../../scenes/teapot";
import { createAudioManager } from "./audio";
import { SCENE_MODERN, SCENE_MODERN_PREVIEW } from "../../scenes/modern";
import { SCENE_TV, SCENE_TV_PREVIEW } from "../../scenes/tv";
import { SCENE_COLLIDE, SCENE_COLLIDE_PREVIEW } from "../../scenes/collide";
import { SCENE_BOBCAT, SCENE_BOBCAT_PREVIEW } from "../../scenes/bobcat";

const MENU_ITEMS = [
  {
    title: "Dalila",
    subtitle: "Samba no Pé",
    difficulty: "Easy",
    number: "00",
    id: SCENE_SIMPLE_PREVIEW,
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
    number: "02",
    id: SCENE_MODERN_PREVIEW,
    gameId: SCENE_MODERN,
    selected: false,
  },
  {
    title: "SchnipselTerror",
    subtitle: "Gabber Like a Boss",
    difficulty: "Brutal",
    number: "03",
    id: SCENE_TV_PREVIEW,
    gameId: SCENE_TV,
    selected: false,
  },
  {
    title: "Utah a Little Teapot",
    subtitle: "UT-eapot-AH",
    difficulty: "Easy",
    number: "04",
    id: SCENE_TEAPOT_VOID_PREVIEW,
    gameId: SCENE_TEAPOT_VOID,
  },
  {
    title: "Jellyous",
    subtitle: "for the fans",
    difficulty: "Hard",
    number: "05",
    id: SCENE_STAGE_PREVIEW,
    gameId: SCENE_STAGE,
    selected: false,
  },
  {
    title: "Collide",
    subtitle: "When worlds collide",
    difficulty: "Medium",
    number: "06",
    id: SCENE_COLLIDE_PREVIEW,
    gameId: SCENE_COLLIDE,
    selected: false,
  },
  {
    title: "Bobcat",
    subtitle: "We Don't Give A....",
    difficulty: "Easy",
    number: "07",
    id: SCENE_BOBCAT_PREVIEW,
    gameId: SCENE_BOBCAT,
    selected: false,
  },
];


const audioControl = createAudioManager(document.getElementById("video2"), {
  initialVolume: 1.0,
  backgroundVolume: 0.2,
  duration: 1500,
  fadeDuration: 3000,
});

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
 * @param {Scene} scene
 * @param {Function} switchPreviewCb callback to call to switch between scenes
 */
export function setupMenuButtons(switchPreviewCb, scene, target = document) {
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
      audioControl.play();
    }
  }

  // quick and dirty innerHTML set we should really clean up later
  target.getElementById("scene-list").innerHTML = innerHTML;

  [...document.getElementsByClassName("scene-card")].forEach((e) => {
    e.addEventListener("click", (e) => {
      audioControl.play();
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
    audioControl.destroy();
    document.getElementById("video2").volume = 1;
    switchPreviewCb(selectedSongGameId);
    document.getElementById("demo").classList.add("in-game");
    scene.state = "GAME";
  });

  document
    .getElementById("return-to-menu")
    .addEventListener("click", (event) => {
      audioControl.play();
      switchPreviewCb(selectedSongId);
      document.getElementById("demo").classList.remove("in-game");
      scene.state = "MENU";
    });
}
