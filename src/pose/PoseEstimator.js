import "@tensorflow/tfjs-backend-webgl"
import "@tensorflow/tfjs-backend-webgpu"
//import * as mpPose from "@mediapipe/pose"
//import * as tfjsWasm from "@tensorflow/tfjs-backend-wasm"
import * as tf from "@tensorflow/tfjs-core"
import * as poseDetection from "@tensorflow-models/pose-detection"

import {
    RawImage,
    AutoImageProcessor,
    AutoModelForPoseEstimation
} from "@huggingface/transformers"

export const MP = 0
export const TJS = 1
export const MODELS = {
    BlazePose: MP,
    MoveNet: MP,
    PoseNet: MP,
    ViTPose: TJS
}

const MODEL_CONFIGS = {
    BlazePose: {
        runtime: "tfjs",
        modelType: "full",
        enableTracking: true
    },
    PoseNet: {
        runtime: "tfjs",
        modelType: "thunder",
        enableTracking: true
    },
    MoveNet: {
        runtime: "tfjs",
        modelType: "SinglePose.Thunder",
        enableTracking: true
    },
    ViTPose: {
        source: "onnx-community/vitpose-base-simple"
    }
}

// index mapping (in Left/Right order) ears, shoulders, elbows, wrists, hips, knees, ankles
const MODEL_POINT_MAPPINGS = {
    BlazePose: [7, 8, 11, 12, 13, 14, 15, 16, 23, 24, 25, 26, 27, 28],
    MoveNet: [3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16],
    PoseNet: [3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16],
    ViTPose: [3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16]
}

export class PoseEstimator {
    #loaded
    #loading
    #modelName
    #estimating

    constructor(modelName = "BlazePose") {
        this.#loaded = false
        this.#loading = false
        this.#estimating = false

        this.inputs = []

        this.threshold = 0.6

        // 0, 1    2, 3       4, 5      6, 7      8, 9      10, 11    12, 13
        // ears,   shoulders, elbows,   wrists,   hips,     knees,    ankles
        this.edges = {
            torso: [
                [2, 3],
                [2, 8],
                [3, 9],
                [8, 9]
            ],
            head: [[0, 1]],
            left_arm: [
                [2, 4],
                [4, 6]
            ],
            right_arm: [
                [3, 5],
                [5, 7]
            ],
            left_leg: [
                [8, 10],
                [10, 12]
            ],
            right_leg: [
                [9, 11],
                [11, 13]
            ]
        }

        this.load(modelName)
    }

    addInput(input) {
        if (!this.inputs.includes(input)) {
            this.inputs.push(input)
        }
    }

    async load(modelName) {
        if (this.isLoading()) {
            throw new Error("Currently loading.")
        }
        if (MODELS[modelName] === undefined) {
            throw new Error(`Model name ${modelName} unrecognized.`)
        }
        this.stopEstimating()
        this.#loading = true
        if (this.isLoaded()) {
            if (this.#modelName === modelName) {
                this.#loading = false
                throw new Error(`Model ${modelName} already loaded`)
            } else if (this.estimator) {
                try {
                    await this.estimator.dispose()
                    delete this.estimator
                    delete this.processor
                    this.#loaded = false
                } catch (err) {
                    this.#loading = false
                    throw new Error(
                        "Something went wrong unloading previous model.",
                        err
                    )
                }
            }
        }

        try {
            if (MODELS[modelName] === MP) {
                await this.enableTFbackend()
                this.estimator = await poseDetection.createDetector(
                    poseDetection.SupportedModels[modelName],
                    MODEL_CONFIGS[modelName]
                )
            } else if (MODELS[modelName] === TJS) {
                try {
                    this.estimator =
                        await AutoModelForPoseEstimation.from_pretrained(
                            MODEL_CONFIGS[modelName].source,
                            { device: "webgpu" }
                        )
                    this.processor = await AutoImageProcessor.from_pretrained(
                        MODEL_CONFIGS[modelName].source,
                        { device: "webgpu" }
                    )
                } catch (err) {
                    this.estimator =
                        await AutoModelForPoseEstimation.from_pretrained(
                            MODEL_CONFIGS[modelName].source,
                            { device: "webcpu" }
                        )
                    this.processor = await AutoImageProcessor.from_pretrained(
                        MODEL_CONFIGS[modelName].source,
                        { device: "webcpu" }
                    )
                }

                this.estimator.estimatePoses = async (canvas) => {
                    try {
                        let boxes = [[[0, 0, canvas.width, canvas.height]]]
                        let raw_image = RawImage.fromCanvas(canvas)
                        let processed_image = await this.processor(raw_image, {
                            boxes
                        })
                        let { heatmaps } = await this.estimator(processed_image)
                        let pose = this.processor.post_process_pose_estimation(
                            heatmaps,
                            boxes
                        )[0]
                        return pose
                    } catch (err) {
                        //
                    }
                }
            }
            this.#modelName = modelName
            this.#loading = false
            this.#loaded = true
            this.startEstimating()
        } catch (err) {
            this.#loading = false
            this.#loaded = true
            console.log(err)
            throw new Error(`Trouble loading ${modelName} Model.`, err)
        }
    }

    startEstimating() {
        this._frameID = requestAnimationFrame(this.estimate.bind(this))
        this.#estimating = true
    }

    async estimate() {
        if (this.isLoaded() && !this.isLoading()) {
            for (let { video, onPose } of this.inputs) {
                try {
                    if (this.isEstimating) {
                        let result = await this.estimator.estimatePoses(
                            video,
                            { maxPoses: 1, flipHorizontal: false },
                            video.srcObject ? Date.now() : undefined
                        )
                        let pose = result[0]
                        if (pose !== undefined) {
                            pose.edges = this.edges
                            pose.mapping = MODEL_POINT_MAPPINGS[this.#modelName]
                            pose.modelType = MODELS[this.#modelName]
                            pose.threshold = this.threshold
                            if (!this.isLoading()) {
                                onPose(pose)
                            }
                        }
                    }
                } catch (err) {
                    console.log(err)
                    //throw new Error(err)
                }
            }
            if (this.onAllPoses) this.onAllPoses()
            this._frameID = requestAnimationFrame(this.estimate.bind(this))
        }
    }

    stopEstimating() {
        this.#estimating = false
        cancelAnimationFrame(this._frameID)
    }

    async enableTFbackend() {
        if (!this._BACKEND_ENABLED) {
            try {
                await tf.setBackend("webgpu")
                console.log("WebGPU enabled.")
            } catch (err) {
                console.log("WebGPU not available.")
                await tf.setBackend("webgl") // "cpu" should work too
                console.log("WebCPU (webgl) enabled.")
            }
            this._BACKEND_ENABLED = true
        }
    }

    isLoaded() {
        return this.#loaded
    }

    isLoading() {
        return this.#loading
    }

    isEstimating() {
        return this.#estimating
    }
}
