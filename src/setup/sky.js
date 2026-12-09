import SkyShaderProgram from "PotatoEngine/src/shaders/SkyShaderProgram"
import { addSkyRenderPass } from "PotatoEngine/src/renderers/sky"
import AudioAnalyzer from "PotatoEngine/src/audio/AudioAnalyzer"

export let skyProgram
export let a
let sceneRef

function skyForScene(name) {
    switch (name) {
        case "SCENE_SIMPLE":         return 0
        case "SCENE_SIMPLE":         return 0
        case "SCENE_PIRATE_PREVIEW": return 1
        case "SCENE_PIRATE":         return 1
        case "SCENE_TV_PREVIEW":     return 4
        case "SCENE_TV":             return 4
        case "SCENE_MODERN_PREVIEW": return 3
        case "SCENE_MODERN":         return 3
        case "SCENE_TEAPOT_VOID":         return 1
        case "SCENE_TEAPOT_VOID_PREVIEW": return 1
        case "SCENE_COLLIDE":         return 1
        case "SCENE_COLLIDE_PREVIEW": return 1
        case "SCENE_BOBCAT_PREVIEW":      return 2
        case "SCENE_BOBCAT":              return 2
        default:                     return 0
    }
}

/**
 * Sky behind the scene (src/shaders/sky.frag) + audio that drives it.
 * Call after addBasicRenderPass, before scene.load()
 * @param {Scene} scene
 * @param {string} [mediaId] id of a <video> or <audio> whose sound drives the sky.
 *   Leave it out to get a small audio file picker in the bottom left instead.
 */
export function addSky(scene, mediaId) {
    sceneRef = scene

    skyProgram = scene.createProgram(
        "sky",
        "./PotatoEngine/src/shaders/vertex/skyBackground.vert",
        "./PotatoEngine/src/shaders/fragment/skyBackground.frag",
        SkyShaderProgram,
        { includes: { "sky.frag": "./src/shaders/sky.frag" } }
    )
    addSkyRenderPass(scene, "sky")
    scene.setRenderPassEnabled("sky", true)

    const media = mediaId ? document.getElementById(mediaId) : makeAudioPicker()

    // same api as hydra's `a`, tune from the browser console: a.show(), a.setScale(5)
    a = new AudioAnalyzer(media)
    window.a = a
/*
    // number keys 0-9 pick the sky state, for testing
    window.addEventListener("keydown", (e) => {
        if (e.key >= "0" && e.key <= "9") skyProgram.uniforms.u_skyState = Number(e.key)
    })*/
}

// world position of a node in the 3D dancer (translation of its world matrix M),
// or null if the node doesn't exist (yet)
function worldPos(node) {
    const M = node?.M
    return M ? [M[12], M[13], M[14]] : null
}

//beat detectiion:
let beat = 0
let prevSpectrum = null
let fluxAvg = 0
let lastHit = 0
let beatCount = 0

function updateBeat() {
    beat *= 0.85 // fade per frame
    const amp = a.meyda?.get(["amplitudeSpectrum"])?.amplitudeSpectrum
    if (!amp) return
    if (prevSpectrum) {
        let flux = 0
        for (let k = 1; k <= 2; k++) flux += Math.max(0, amp[k] - prevSpectrum[k])   // ~50-250 Hz: kicks
        fluxAvg = fluxAvg * 0.9 + flux * 0.1
        const now = performance.now()
        if (flux > fluxAvg * 1.8 && flux > 3 && now - lastHit > 200) {
            beat = 1
            beatCount++
            lastHit = now
        }
    }
    prevSpectrum = Float32Array.from(amp)
}

/**
 * call every frame
 * @param {Object} [dancer] the 3D dancer from initSceneObjects (dancer in index.js)
 */
export function updateSky(dancer) {
    if (!a) return
    a.tick()
    updateBeat()
    skyProgram.uniforms.u_skyVec2 = [beat, beatCount, 0]    
    skyProgram.uniforms.u_skyFloat0 = a.fft[0] // bass
    skyProgram.uniforms.u_skyFloat1 = a.fft.at(-1) // highs

    // hands: keep the last value while a hand isn't tracked
    const handL = worldPos(dancer?.leftArm?.wrist)
    const handR = worldPos(dancer?.rightArm?.wrist)
    if (handL) skyProgram.uniforms.u_skyVec0 = handL
    if (handR) skyProgram.uniforms.u_skyVec1 = handR

    // empty until a scene has been switched to, so number keys still work before that
    const forced = localStorage.getItem("skyCase")
    if (forced !== null) skyProgram.uniforms.u_skyState = Number(forced)
    else if (sceneRef.currentSceneState) skyProgram.uniforms.u_skyState = skyForScene(sceneRef.currentSceneState)
}

/** file picker + player in the bottom left, plays any audio or video file's sound */
function makeAudioPicker() {
    const box = document.createElement("div")
    Object.assign(box.style, {
        position: "fixed",
        left: "8px",
        bottom: "8px",
        zIndex: 1000,
        padding: "6px",
        borderRadius: "6px",
        background: "rgba(0, 0, 0, 0.6)",
        color: "white",
        display: "flex",
        flexDirection: "column",
        gap: "4px"
    })

    const input = document.createElement("input")
    input.type = "file"
    input.accept = "audio/*,video/*"
    input.id = "skyAudioFile"

    const player = document.createElement("audio")
    player.id = "skyAudio"
    player.controls = true
    player.loop = true

    input.onchange = () => {
        const file = input.files[0]
        if (!file) return
        if (player.src) URL.revokeObjectURL(player.src)
        player.src = URL.createObjectURL(file)
        player.play()
    }

    box.append(input, player)
    document.body.appendChild(box)
    return player
}