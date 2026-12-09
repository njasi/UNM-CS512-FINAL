import { PoseLiveCanvas, PoseVideoCanvas } from "./PoseCanvas.js"
import { ScoreKeeper } from "./ScoreKeeper.js"

export function setupPoseEstimation(
    userVideoId,
    userCanvasId,
    inputVideoId,
    inputCanvasId,
    webCameraSelectId,
    thresholdSelectId,
    thresholdValueId,
    smoothingSelectId,
    smoothingValueId
) {
    return new Promise((resolve, reject) => {
        const camSelect = document.getElementById(webCameraSelectId)
        const thresholdSlider = document.getElementById(thresholdSelectId)
        const thresholdValue = document.getElementById(thresholdValueId)
        const smoothingSlider = document.getElementById(smoothingSelectId)
        const smoothingValue = document.getElementById(smoothingValueId)

        if (!navigator.mediaDevices?.enumerateDevices) {
            console.error(
                "Unable to access user video camera; getUserMedia() not supported."
            )
        } else {
            navigator.mediaDevices.enumerateDevices().then((devices) => {
                let options = {}
                devices.forEach((device) => {
                    if (device.kind === "videoinput") {
                        let label = device.label.split(" (")[0]
                        if (options[label]) {
                            options[label].push(device)
                        } else {
                            options[label] = [device]
                        }
                    }
                })
                for (let label in options) {
                    for (let i = 0; i < options[label].length; i++) {
                        let option = document.createElement("option")
                        option.value = options[label][i].deviceId
                        option.innerHTML =
                            options[label].length > 1 ? `${label} ${i}` : label
                        camSelect.appendChild(option)
                    }
                }
            })
        }

        let scoreKeeper = new ScoreKeeper()
        let userPoseCanvas = new PoseLiveCanvas(userCanvasId, userVideoId)
        let videoPoseCanvas = new PoseVideoCanvas(inputCanvasId, inputVideoId)

        videoPoseCanvas.onPoseChange = () => {
            if (!userPoseCanvas.video.srcObject?.active) {
                return;
            }
            scoreKeeper.computeScore(
                userPoseCanvas?.dancer,
                videoPoseCanvas?.dancer
            )
        }
        thresholdSlider.onchange = (event) => {
            let val = Number(event.target.value)
            thresholdValue.innerHTML = val
            if (userPoseCanvas) userPoseCanvas.poseEstimator.threshold = val
            //if (videoPoseCanvas) videoPoseCanvas.poseEstimator.threshold = val
        }
        smoothingSlider.onchange = (event) => {
            let val = Number(event.target.value)
            smoothingValue.innerHTML = val
            if (userPoseCanvas) userPoseCanvas.smoothing = val
            //if (videoPoseCanvas) videoPoseCanvas.smoothing = val
        }
        camSelect.onchange = async (event) => {
            const deviceId = event?.target?.value

            try {
                const stream = await navigator.mediaDevices.getUserMedia({
                    video: deviceId
                        ? { deviceId: { exact: deviceId } }
                        : true,
                    audio: false
                })

                userPoseCanvas.setSrcObject(stream)
            } catch (err) {
                console.warn("Webcam unavailable:", err)
            }
        }
        camSelect.onchange()

        resolve({
            scoreKeeper,
            userPoseCanvas,
            videoPoseCanvas
        })
    })
}
