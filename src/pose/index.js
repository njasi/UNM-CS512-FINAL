import { PoseEstimator } from "./PoseEstimator.js"
import { PoseVideoCanvas } from "./PoseVideoCanvas.js"

export function setupPoseEstimation(
    userCameraId,
    inputVideoId,
    poseModelSelectId
) {
    const modelSelect = document.getElementById(poseModelSelectId)

    let poseEstimator = new PoseEstimator()
    modelSelect.onchange = (event) => {
        poseEstimator.load(event.target.value)
    }

    let userPoseCanvas
    if (!navigator.mediaDevices?.getUserMedia) {
        console.error(
            "Unable to access user video camera; getUserMedia() not supported."
        )
    } else {
        navigator.mediaDevices
            .getUserMedia({ video: true })
            .then((srcObject) => {
                userPoseCanvas = new PoseVideoCanvas(
                    userCameraId,
                    { srcObject },
                    async (canvas) => {
                        return await poseEstimator.estimate(canvas)
                    }
                )
            })
            .catch((err) => {
                console.log(err)
            })
    }

    return { poseEstimator, userPoseCanvas }
}
