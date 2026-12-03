import { PoseLiveCanvas, PoseVideoCanvas } from "./PoseCanvas.js"
import { comparePoses } from "../dancer/pose"

export function setupPoseEstimation(
    userVideoId,
    userCanvasId,
    inputVideoId,
    inputCanvasId,
    webCameraSelectId,
    poseModelSelectId,
    thresholdSelectId,
    thresholdValueId,
    smoothingSelectId,
    smoothingValueId
) {
    return new Promise((resolve, reject) => {
        const camSelect = document.getElementById(webCameraSelectId)
        const modelSelect = document.getElementById(poseModelSelectId)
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

        /*modelSelect.onchange = (event) => {
            userPoseCanvas.poseEstimator.load(event.target.value)
        }*/

        let userPoseCanvas, videoPoseCanvas
        videoPoseCanvas = new PoseVideoCanvas(
            inputCanvasId,
            inputVideoId
            //"src/dancer/savedDances/2026-12-02 13-37-36_4.mp4"
            //"src/dancer/savedDances/2026-12-02 13-37-36_3.mp4"
            //"src/dancer/savedDances/2026-12-02 13-37-36_2.mp4"
            //"src/dancer/savedDances/2026-12-02 13-37-36_1.mp4"
        )
        videoPoseCanvas.onPoseChange = () => {
            if (userPoseCanvas?.dancer && videoPoseCanvas?.dancer) {
                let { scores, total } = comparePoses(
                    userPoseCanvas.dancer,
                    videoPoseCanvas.dancer
                )
                document.getElementById("total").innerHTML = total.toFixed(4)
                for (let label in scores) {
                    document.getElementById(label).innerHTML =
                        scores[label].toFixed(3)
                }
            }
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
        camSelect.onchange = (event) => {
            let deviceId = event?.target?.value
            if (!navigator.mediaDevices?.getUserMedia) {
                console.error(
                    "Unable to access user video camera; getUserMedia() not supported."
                )
            } else {
                navigator.mediaDevices
                    .getUserMedia({
                        video: {
                            deviceId: {
                                exact: deviceId
                            },
                            resizeMode: { exact: "none" },
                            facingMode: "environment"
                        },
                        audio: false
                    })
                    .then((srcObject) => {
                        if (!userPoseCanvas) {
                            userPoseCanvas = new PoseLiveCanvas(
                                userCanvasId,
                                userVideoId,
                                srcObject
                            )
                            resolve({
                                userPoseCanvas,
                                videoPoseCanvas
                            })
                        } else {
                            userPoseCanvas.setSrcObject(srcObject)
                        }
                    })
                    .catch((err) => {
                        console.log(err)
                    })
            }
        }
        camSelect.onchange()
    })
}
