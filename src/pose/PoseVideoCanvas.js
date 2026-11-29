import { MP, TJS } from "./PoseEstimator.js"

export class PoseVideoCanvas {
    constructor(canvasId, { src, srcObject }, getPose = async () => {}) {
        this.hiddenCanvas = new OffscreenCanvas(224, 224) // downres canvas passed to pose estimation model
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
        if (src) {
            this.video.src = src
        } else if (srcObject) {
            this.video.srcObject = srcObject
            this.video.autoplay = true
            this.video.muted = true
            this.video.play().then(() => {
                this.start()
            })
        }

        this.points = {}
        this.getPose = getPose
    }

    resizeCanvas(width, height) {
        this.width = width
        this.height = height
        this.canvas.width = this.width
        this.canvas.height = this.height
        this._dX = this.width / this.hiddenCanvas.width
        this._dY = this.height / this.hiddenCanvas.height
        this.ctx.translate(this.width, 0)
        this.ctx.scale(-1, 1)
    }

    async draw() {
        this.hiddenCtx.drawImage(
            this.video,
            0,
            0,
            this.hiddenCanvas.width,
            this.hiddenCanvas.height
        )
        this.getPose(this.hiddenCanvas).then((pose) => {
            if (pose !== undefined) {
                this.pose = pose
            }
        })
        if (this.pose?.keypoints || this.pose?.[0]?.keypoints) {
            this.ctx.drawImage(this.hiddenCanvas, 0, 0, this.width, this.height)
            let points = this.pose.keypoints
                ? this.pose.keypoints
                : this.pose[0]?.keypoints
            if (this.pose.modelType === MP) {
                // Draw edges between keypoints
                this.ctx.lineWidth = 4
                this.ctx.strokeStyle = "blue"
                for (let [i, j] of this.pose.edges) {
                    if (
                        points[i].score >= this.pose.threshold &&
                        points[j].score >= this.pose.threshold
                    ) {
                        this.ctx.beginPath()
                        this.ctx.moveTo(
                            points[i].x * this._dX,
                            points[i].y * this._dY
                        )
                        this.ctx.lineTo(
                            points[j].x * this._dX,
                            points[j].y * this._dY
                        )
                        this.ctx.stroke()
                    }
                }

                // Draw circle at each keypoint
                this.ctx.fillStyle = "red"
                for (let { x, y, score } of points) {
                    if (score >= this.pose.threshold) {
                        this.ctx.beginPath()
                        this.ctx.arc(
                            x * this._dX,
                            y * this._dY,
                            8,
                            0,
                            2 * Math.PI
                        )
                        this.ctx.fill()
                    }
                }
            } else if (this.pose.modelType === TJS) {
                // Draw edges between keypoints
                this.ctx.lineWidth = 4
                this.ctx.strokeStyle = "blue"
                for (let idx in this.pose.edges) {
                    let [i, j] = this.pose.edges[idx]
                    if (
                        this.pose.scores[i] >= this.pose.threshold &&
                        this.pose.scores[j] >= this.pose.threshold
                    ) {
                        this.ctx.beginPath()
                        this.ctx.moveTo(
                            points[i][0] * this._dX,
                            points[i][1] * this._dY
                        )
                        this.ctx.lineTo(
                            points[j][0] * this._dX,
                            points[j][1] * this._dY
                        )
                        this.ctx.stroke()
                    }
                }

                // Draw circle at each keypoint
                this.ctx.fillStyle = "red"
                for (let idx in points) {
                    let score = this.pose.scores[idx]
                    if (score >= this.pose.threshold) {
                        let [x, y] = points[idx]
                        this.ctx.beginPath()
                        this.ctx.arc(
                            x * this._dX,
                            y * this._dY,
                            8,
                            0,
                            2 * Math.PI
                        )
                        this.ctx.fill()
                    }
                }
            }
        }
    }

    start() {
        this.animate()
    }

    async animate() {
        this._frameTime = Date.now()
        this.draw().then(() => {})
        this._frameID = requestAnimationFrame(this.animate.bind(this))
    }

    stop() {
        this.video.cancelVideoFrameCallback(this._frameID)
    }
}
