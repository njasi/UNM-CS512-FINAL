import { drawPosePoints } from "./utils.js"

class PoseCanvas {
    constructor(canvasId, getPose = async () => {}) {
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

        this.video = document.createElement("video")
        this.video.onloadedmetadata = () => {
            this.resizeCanvas(this.video.videoWidth, this.video.videoHeight)
        }
        this.video.autoplay = true
        this.video.muted = true

        this.pose = {}
        this.getPose = getPose
    }

    resizeCanvas(width, height) {
        this.width = width
        this.height = height
        this.canvas.width = this.width
        this.canvas.height = this.height
        this.hiddenCanvas.width = this.width
        this.hiddenCanvas.height = this.height
        this.ctx.translate(this.width, 0)
        this.ctx.scale(-1, 1)
    }

    async draw() {
        this._frameTime = Date.now()
        this.hiddenCtx.drawImage(this.video, 0, 0)
        this.getPose(this.hiddenCanvas).then((pose) => {
            if (pose !== undefined) {
                this.pose = pose
            }
        })
        if (this.pose?.keypoints || this.pose?.[0]?.keypoints) {
            this.ctx.drawImage(this.hiddenCanvas, 0, 0)
            drawPosePoints(this.ctx, this.pose)
        }
        this._frameID = requestAnimationFrame(this.draw.bind(this))
    }

    start() {
        this.video.play().then(() => {
            this.draw()
        })
    }

    stop() {
        cancelAnimationFrame(this._frameID)
        //this.video.stop()
    }
}

export class PoseLiveCanvas extends PoseCanvas {
    constructor(canvasId, srcObject, getPose = async () => {}) {
        super(canvasId, getPose)

        if (!(srcObject instanceof MediaStream)) {
            throw new Error("No MediaStream available.")
        }
        this.setSrcObject(srcObject)
        this.start()
    }

    setSrcObject(srcObject) {
        this.video.srcObject = srcObject
    }
}

export class PoseVideoCanvas extends PoseCanvas {
    constructor(canvasId, src, getPose = async () => {}) {
        super(canvasId, getPose)

        this.video.src = src
        this.start()
    }

    preprocessVideo() {
        console.log("preprocess video")
    }
}
