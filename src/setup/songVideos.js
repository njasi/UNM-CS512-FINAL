import { SCENE_COLLIDE, SCENE_COLLIDE_PREVIEW } from "../scenes/collide"

// dance video for each scene name, played with sound in the right box (video2)
const SONG_VIDEOS = {
    SCENE_SIMPLE_PREVIEW:       "./src/dancer/savedDances/Samba.mp4",
    SCENE_SIMPLE:               "./src/dancer/savedDances/Samba.mp4",
    SCENE_PIRATE_PREVIEW:       "./src/dancer/savedDances/SoulTrain.mp4",
    SCENE_PIRATE:               "./src/dancer/savedDances/SoulTrain.mp4",
    SCENE_TV_PREVIEW:           "./src/dancer/savedDances/Gabber.mp4",
    SCENE_TV:                   "./src/dancer/savedDances/Gabber.mp4",
    SCENE_MODERN_PREVIEW:       "./src/dancer/savedDances/Modern.mp4",
    SCENE_MODERN:               "./src/dancer/savedDances/Modern.mp4",
    SCENE_TEAPOT_VOID:          "./src/dancer/savedDances/teapot.mp4",
    SCENE_TEAPOT_VOID_PREVIEW:  "./src/dancer/savedDances/teapot.mp4",
    SCENE_COLLIDE:              "./src/dancer/savedDances/MC.mp4",
    SCENE_COLLIDE_PREVIEW:      "./src/dancer/savedDances/MC.mp4",
    SCENE_STAGE:                "./src/dancer/savedDances/jellyous.mp4",
    SCENE_STAGE_PREVIEW:        "./src/dancer/savedDances/jellyous.mp4",
    SCENE_BOBCAT_PREVIEW:       "./src/dancer/savedDances/bobcat.mp4",
    SCENE_BOBCAT:               "./src/dancer/savedDances/bobcat.mp4"
}

let currentScene

export function updateSongVideo(scene) {
    let sceneName = scene.currentSceneState
    if (sceneName === currentScene) return
    currentScene = sceneName
    const src = SONG_VIDEOS[sceneName]
    if (!src) return

    if(scene.videoPoseCanvas) scene.videoPoseCanvas.setSrc(src)

    const video = document.getElementById("video2")
    video.srcObject = null
    video.src = src
    video.loop = true
    video.muted = false
    video.play().catch(() => {
        video.muted = true
        video.play()
        document.addEventListener("click", () => { video.muted = false }, { once: true })
    })
}
