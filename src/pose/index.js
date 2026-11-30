import { PoseEstimator } from "./PoseEstimator.js"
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

        let poseEstimator = new PoseEstimator()
        /*modelSelect.onchange = (event) => {
            poseEstimator.load(event.target.value)
        }*/
        thresholdSlider.onchange = (event) => {
            let val = Number(event.target.value)
            thresholdValue.innerHTML = val
            poseEstimator.threshold = val
        }

        let userPoseCanvas, videoPoseCanvas
        smoothingSlider.onchange = (event) => {
            let val = Number(event.target.value)
            smoothingValue.innerHTML = val
            if (userPoseCanvas) userPoseCanvas.smoothing = val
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
                            videoPoseCanvas = new PoseVideoCanvas(
                                inputCanvasId,
                                inputVideoId,
                                srcObject
                            )
                            poseEstimator.addInput(videoPoseCanvas)
                            userPoseCanvas = new PoseLiveCanvas(
                                userCanvasId,
                                userVideoId,
                                srcObject
                            )
                            poseEstimator.addInput(userPoseCanvas)
                            poseEstimator.onAllPoses = () => {
                                if (
                                    userPoseCanvas?.dancer &&
                                    videoPoseCanvas?.dancer
                                ) {
                                    let { scores, total } = comparePoses(
                                        userPoseCanvas.dancer,
                                        videoPoseCanvas.dancer
                                    )
                                    document.getElementById("total").innerHTML =
                                        total.toFixed(4)
                                    for (let label in scores) {
                                        document.getElementById(
                                            label
                                        ).innerHTML = scores[label].toFixed(3)
                                    }
                                }
                            }
                            resolve({
                                poseEstimator,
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
