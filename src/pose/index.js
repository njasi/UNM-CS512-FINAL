import { PoseEstimator } from "./PoseEstimator.js"
import { PoseLiveCanvas, PoseVideoCanvas } from "./PoseCanvas.js"

export function setupPoseEstimation(
    userCameraId,
    inputVideoId,
    webCameraSelectId,
    poseModelSelectId,
    thresholdSelectId,
    thresholdValueId
) {
    const camSelect = document.getElementById(webCameraSelectId)
    const modelSelect = document.getElementById(poseModelSelectId)
    const thresholdSlider = document.getElementById(thresholdSelectId)
    const thresholdValue = document.getElementById(thresholdValueId)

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
    modelSelect.onchange = (event) => {
        poseEstimator.load(event.target.value)
    }
    thresholdSlider.onchange = (event) => {
        let val = Number(event.target.value)
        thresholdValue.innerHTML = val
        poseEstimator.threshold = val
    }

    let userPoseCanvas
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
                            userCameraId,
                            srcObject,
                            async (canvas) => {
                                return await poseEstimator.estimate(canvas)
                            }
                        )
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

    return { poseEstimator, userPoseCanvas }
}
