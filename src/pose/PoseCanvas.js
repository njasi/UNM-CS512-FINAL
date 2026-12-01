import { getNodeInfo, applyPose } from "../dancer/pose.js"
import { drawPosePoints } from "./utils.js"

import { PoseEstimator } from "./PoseEstimator.js"

//import { ALL_FORMATS, Input, UrlSource, VideoSampleSink } from 'mediabunny';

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

        this.poseEstimator = new PoseEstimator()
        this.poseEstimator.load().then(() => {
            this.startDrawing()
        })

        this.smooth = {}
        this.mirror = true
        this.smoothing = 0.5
        this.invertDepth = false
        this.rotateTorso = true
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

    startDrawing() {
        this._drawing = true
        this._frameID = requestAnimationFrame(this.getPose.bind(this))
    }

    async getPose() {
        if (this._drawing) {
            if (this.video.readyState > 2) {
                let pose = await this.poseEstimator.estimate(
                    this.video,
                    Date.now()
                )
                this.draw(pose)
            }
            this._frameID = requestAnimationFrame(this.getPose.bind(this))
        }
    }

    stopDrawing() {
        this._drawing = false
        cancelAnimationFrame(this._frameID)
    }

    draw(pose) {
        if (pose !== undefined) {
            this.pose = pose

            if (this.pose?.keypoints) {
                this.ctx.clearRect(0, 0, this.width, this.height)
                drawPosePoints(this.ctx, this.pose)
            }

            if (this.dancer) {
                getNodeInfo(this.pose, this.smooth, {
                    mirror: this.mirror,
                    smoothing: this.smoothing,
                    invertDepth: this.invertDepth
                })
                applyPose(this.dancer, this.smooth, {
                    rotateTorso: this.rotateTorso
                })
            }

            this.onPoseChange()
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
        this.preprocessVideo(src)
        ////////////////////////////////
        //this.video.autoplay = true
        //this.video.muted = true
        //this.video.srcObject = src
        ////////////////////////////////
    }

    async preprocessVideo(url) {
        /*using input = new Input({
            formats: ALL_FORMATS,
            source: new UrlSource(url),
        });

        const videoTrack = await input.getPrimaryVideoTrack();
        if (!videoTrack) throw new Error('No video track found');

        const sink = new VideoSampleSink(videoTrack);

        // Iterates and decodes frames sequentially at maximum hardware speed
        for await (const sample of sink.samples()) {
            // sample is a VideoSample wrapping a GPU-backed VideoFrame
            // Draw to WebGL/WebGPU, pass to ML model, or copy pixels:
            // const frame = sample.toVideoFrame();
            
            // CRITICAL: Always close samples/frames immediately to prevent GPU memory exhaustion
            sample.close();
        }*/
    }
}
