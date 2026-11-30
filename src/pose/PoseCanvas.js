import { getNodeInfo, applyPose } from "../dancer/pose.js"

import { drawPosePoints } from "./utils.js"

class PoseCanvas {
    constructor(canvasId, videoId) {
        this.hiddenCanvas = new OffscreenCanvas(100, 100)
        this.hiddenCtx = this.hiddenCanvas.getContext("2d", {
            willReadFrequently: true
        })
        this.canvas =
            document.getElementById(canvasId) ||
            document.createElement("canvas")
        if (!(this.canvas instanceof HTMLCanvasElement)) {
            throw new Error("Element cannot be found in document.")
        }
        this.ctx = this.canvas.getContext("2d")

        this.video = document.getElementById(videoId)
        this.video.onloadedmetadata = () => {
            this.resizeCanvas(this.video.videoWidth, this.video.videoHeight)
        }
        this.video.onloadeddata = () => {
            this.video.play()
        }

        this.smooth = {}
        this.mirror = true
        this.smoothing = 0.5
        this.invertDepth = false
        this.rotateTorso = true

        this.onPose = this.draw.bind(this)
    }

    resizeCanvas(width, height) {
        this.width = width
        this.height = height
        this.video.width = this.width
        this.video.height = this.height
        this.canvas.width = this.width
        this.canvas.height = this.height
        this.hiddenCanvas.width = this.width
        this.hiddenCanvas.height = this.height
        this.ctx.translate(this.width, 0)
        this.ctx.scale(-1, 1)
    }

    draw(pose) {
        if (pose !== undefined) {
            this.pose = pose
        }
        if (this.pose?.keypoints) {
            this.ctx.clearRect(0, 0, this.width, this.height)
            drawPosePoints(this.ctx, this.pose)
        }
        if (this.pose && this.dancer) {
            getNodeInfo(this.pose, this.smooth, {
                mirror: this.mirror,
                smoothing: this.smoothing,
                invertDepth: this.invertDepth
            })
            applyPose(this.dancer, this.smooth, this.pose.mapping, {
                rotateTorso: this.rotateTorso
            })
        }
    }
}

export class PoseLiveCanvas extends PoseCanvas {
    constructor(canvasId, videoId, srcObject) {
        super(canvasId, videoId)

        this.video.autoplay = true
        this.video.muted = true

        if (!(srcObject instanceof MediaStream)) {
            throw new Error("No MediaStream available.")
        }
        this.setSrcObject(srcObject)
    }

    setSrcObject(srcObject) {
        this.video.srcObject = srcObject
    }
}

export class PoseVideoCanvas extends PoseCanvas {
    constructor(canvasId, videoId, src) {
        super(canvasId, videoId)

        this.dancer = {
            torso: { rotation: [0, 0, 0] },
            neck: { rotation: [0, 0, 0] },
            leftArm: {
                shoulder: { rotation: [0, 0, 0] },
                elbow: { rotation: [0, 0, 0] }
            },
            rightArm: {
                shoulder: { rotation: [0, 0, 0] },
                elbow: { rotation: [0, 0, 0] }
            },
            leftLeg: {
                hip: { rotation: [0, 0, 0] },
                knee: { rotation: [0, 0, 0] }
            },
            rightLeg: {
                hip: { rotation: [0, 0, 0] },
                knee: { rotation: [0, 0, 0] }
            }
        }

        //this.video.src = src
        //this.preprocessVideo()
        ////////////////////////////////
        this.video.autoplay = true
        this.video.muted = true
        this.video.srcObject = src
        ////////////////////////////////
    }

    preprocessVideo() {
        console.log("preprocess video")
    }
}
