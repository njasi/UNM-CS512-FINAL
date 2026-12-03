import { getNodeInfo, applyPose } from "../dancer/pose.js"
import { drawPosePoints } from "./utils.js"

import { PoseEstimator } from "./PoseEstimator.js"

import { ALL_FORMATS, Input, UrlSource, VideoSampleSink } from "mediabunny"

import localforage from "localforage"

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

            if (this.onPoseChange) this.onPoseChange()
        }
    }
}

export class PoseLiveCanvas extends PoseCanvas {
    constructor(canvasId, videoId, srcObject) {
        super(canvasId, videoId)

        if (!(srcObject instanceof MediaStream)) {
            throw new Error("No MediaStream available.")
        }

        this.video.autoplay = true
        this.video.muted = true

        this.video.onloadeddata = () => {
            this.video.play()
        }

        this.setSrcObject(srcObject)

        this.poseEstimator = new PoseEstimator()
        this.poseEstimator.load().then(() => {
            this.startDrawing()
        })
    }

    setSrcObject(srcObject) {
        this.video.srcObject = srcObject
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

        this._preprocessing = {}

        this.video.loop = true

        this.track = document.createElement("track")
        this.track.kind = "metadata"
        this.track.label = "pose"
        this.track.default = true
        this.track.crossorigin = "anonymous"
        this.track.track.mode = "hidden"
        this.track.track.oncuechange = () => {
            let cue = this.track.track.activeCues[0]
            if (cue?.text) {
                if (this.dancer) {
                    let rots = JSON.parse(cue.text)
                    for (let key1 in rots) {
                        if (rots[key1].rotation) {
                            this.dancer[key1].rotation = [
                                ...rots[key1].rotation
                            ]
                        } else {
                            for (let key2 in rots[key1]) {
                                this.dancer[key1][key2].rotation = [
                                    ...rots[key1][key2].rotation
                                ]
                            }
                        }
                    }
                }
                if (this.onPoseChange) this.onPoseChange()
            }
        }
        this.track.onerror = (err) => {
            console.log(err)
            console.log(err.message)
            console.log(err.error)
        }

        this.setSrc(src)
    }

    setSrc(src) {
        this.video.src = src
        if (this.video.contains(this.track)) this.video.removeChild(this.track)
        if (src) {
            localforage
                .getItem(src)
                .then((vttString) => {
                    if (vttString === null) {
                        this.preprocessVideo(src).then((vttString) => {
                            if (this.video.src === src) {
                                // set track source
                                this.setTrackSrcFromString(vttString)
                            }
                        })
                    } else {
                        // set track src
                        this.setTrackSrcFromString(vttString)
                    }
                })
                .catch((err) => {
                    console.log(err)
                })
        }
    }

    setTrackSrcFromString(vttString) {
        const blob = new Blob([vttString], { type: "text/vtt" })
        let trackURL = URL.createObjectURL(blob)
        this.track.src = trackURL
        this.track.onload = () => {
            URL.revokeObjectURL(trackURL)
            this.video.play()
        }
        this.video.appendChild(this.track)
    }

    async preprocessVideo(url) {
        if (!this._preprocessing[url]) {
            this._preprocessing[url] = true

            if (!this.poseEstimator) {
                this.poseEstimator = new PoseEstimator()
                this.poseEstimator.threshold = 0.8
                await this.poseEstimator.load()
            }

            using input = new Input({
                formats: ALL_FORMATS,
                source: new UrlSource(url)
            })
            const duration = await input.computeDuration()

            const videoTrack = await input.getPrimaryVideoTrack()

            if (!videoTrack) throw new Error("No video track found")

            let width = await videoTrack.getDisplayWidth()
            let height = await videoTrack.getDisplayHeight()
            if (
                this.hiddenCanvas.width !== width ||
                this.hiddenCanvas.height !== height
            ) {
                this.hiddenCanvas.width = width
                this.hiddenCanvas.height = height
                this.canvas.width = width
                this.canvas.height = height
            }

            let dancer = {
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
            let prevDancer

            let startVtt
            let vttString = "WEBVTT\n\n"

            let _time = Date.now()
            const sink = new VideoSampleSink(videoTrack)
            // Iterates and decodes frames sequentially at maximum hardware speed
            for await (const sample of sink.samples()) {
                // sample is a VideoSample wrapping a GPU-backed VideoFrame
                const frame = sample.toVideoFrame()

                if (frame.timestamp > 0) {
                    this.hiddenCtx.drawImage(frame, 0, 0)
                    let pose = await this.poseEstimator.estimate(
                        this.hiddenCanvas,
                        frame.timestamp
                    )
                    if (pose) {
                        // for testing purposes
                        //this.ctx.drawImage(frame, 0, 0)
                        //drawPosePoints(this.ctx, pose)
                        getNodeInfo(pose, this.smooth, {
                            mirror: this.mirror,
                            smoothing: this.smoothing,
                            invertDepth: this.invertDepth
                        })
                        applyPose(dancer, this.smooth, {
                            rotateTorso: this.rotateTorso
                        })
                        if (!prevDancer) {
                            startVtt = this.formatVttTimestamp(frame.timestamp)
                            prevDancer = structuredClone(dancer)
                        } else {
                            if (this.changeOccurred(prevDancer, dancer)) {
                                let endVtt = this.formatVttTimestamp(
                                    frame.timestamp + (frame.duration || 0)
                                )
                                vttString += `${startVtt} --> ${endVtt}\n`
                                vttString += `${JSON.stringify(prevDancer)}\n\n`

                                startVtt = endVtt
                                prevDancer = structuredClone(dancer)
                            }
                        }
                    }
                }

                // CRITICAL: Always close samples/frames immediately to prevent GPU memory exhaustion
                frame.close()
                sample.close()
            }

            // reset smooth
            this.smooth = {}

            console.log(
                `Preprocessing speed: ${(((Date.now() - _time) / 1000 / duration) * 100).toFixed(0)}% of original time`
            )

            // save processed poses to local storage
            localforage.setItem(url, vttString)

            return vttString
        }
    }

    formatVttTimestamp(timestamp) {
        let hours = Math.floor(timestamp / 3_600_000_000)
        let minutes = Math.floor((timestamp / 3_600_000_000 - hours) * 60)
        let seconds = Math.floor(
            ((timestamp / 3_600_000_000 - hours) * 60 - minutes) * 60
        )
        let milliseconds = Math.floor(
            (((timestamp / 3_600_000_000 - hours) * 60 - minutes) * 60 -
                seconds) *
                1000
        )

        return (
            [
                String(hours).padStart(2, "0"),
                String(minutes).padStart(2, "0"),
                String(seconds).padStart(2, "0")
            ].join(":") +
            "." +
            String(milliseconds).padStart(3, "0")
        )
    }

    changeOccurred(dancer1, dancer2) {
        for (let key1 in dancer1) {
            if (dancer1[key1].rotation) {
                for (let i in dancer1[key1].rotation) {
                    if (
                        Math.abs(
                            dancer1[key1].rotation[i] -
                                dancer2[key1].rotation[i]
                        ) > 0.1
                    ) {
                        return true
                    }
                }
            } else {
                for (let key2 in dancer1[key1]) {
                    for (let i in dancer1[key1][key2].rotation) {
                        if (
                            Math.abs(
                                dancer1[key1][key2].rotation[i] -
                                    dancer2[key1][key2].rotation[i]
                            ) > 0.1
                        ) {
                            return true
                        }
                    }
                }
            }
        }
        return false
    }
}
