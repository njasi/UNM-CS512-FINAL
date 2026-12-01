/**
 * The jointed dancer, built from Potato Engine SceneObjects.
 *
 * Each joint is an invisible, unscaled pivot that carries position + rotation.
 * The visible cube / sphere hangs off the pivot as a child with its own scale,
 * so a body part's size is never inherited by the joints further down the chain.
 */
import {
    generateCube,
    generateSphere
} from "PotatoEngine/src/objects/primitives"
import { rgb } from "PotatoEngine/src/util/color"

const grey = rgb(230, 230, 230)

const shapes = {
    cube: () => generateCube(),
    sphere: () => generateSphere(24, 1)
}

export function buildBasicDancer() {
    let dancer = new Dancer({ label: "basic-" })
    let { torso, head, neck, leftArm, rightArm, leftLeg, rightLeg } = dancer
    torso.addChild(dancer.makePart("cube", { scale: [0.7, 1, 0.35] }))
    torso.addChild(
        dancer.makePart("cube", {
            scale: [0.85, 0.6, 0.4],
            position: [0, 1, 0]
        })
    )
    neck.addChild(dancer.makePart("cube", { scale: [0.25, 0.25, 0.25] }))
    head.addChild(dancer.makePart("sphere", { scale: [0.8, 0.8, 0.8] }))
    for (let arm of [leftArm, rightArm]) {
        arm.shoulder.addChild(
            dancer.makePart("sphere", { scale: [0.4, 0.4, 0.4] })
        )
        arm.bicep.addChild(
            dancer.makePart("cube", { scale: [0.33, 0.6, 0.33] })
        )
        arm.elbow.addChild(
            dancer.makePart("sphere", { scale: [0.4, 0.4, 0.4] })
        )
        arm.forearm.addChild(
            dancer.makePart("cube", { scale: [0.28, 0.7, 0.28] })
        )
        // arm.wrist.addChild(.......) <-- add hands here
    }
    for (let leg of [leftLeg, rightLeg]) {
        leg.hip.addChild(
            dancer.makePart("sphere", { scale: [0.45, 0.45, 0.45] })
        )
        leg.thigh.addChild(dancer.makePart("cube", { scale: [0.4, 0.7, 0.4] }))
        leg.knee.addChild(dancer.makePart("sphere", { scale: [0.4, 0.4, 0.4] }))
        leg.shin.addChild(dancer.makePart("cube", { scale: [0.35, 0.8, 0.35] }))
    }

    return { torso, head, neck, leftArm, rightArm, leftLeg, rightLeg }
}

export class Dancer {
    constructor(options = {}) {
        this.options = options

        this.partCount = 0
        this.buildDancer()
    }

    getLabel() {
        return `${this.options.label !== undefined ? this.options.label : ""}dancer-${this.partCount++}`
    }

    makePart(shape, options) {
        const prim = shapes[shape]()
        prim.generateColors(grey)
        return prim.toSceneObject(this.getLabel(), undefined, options)
    }

    node(parent, position) {
        const pivot = this.makePart("cube", {
            position,
            shouldDraw: false
        })
        parent?.addChild(pivot)
        return pivot
    }

    buildArm(torso, side) {
        // 1 = left, -1 = right
        const shoulder = this.node(torso, [1.05 * side, 1.3, 0])
        const bicep = this.node(shoulder, [0, -0.8, 0])
        const elbow = this.node(bicep, [0, -0.6, 0])
        const forearm = this.node(elbow, [0, -0.8, 0])
        const wrist = this.node(forearm, [0, -0.6, 0])

        // shoulder and elbow are the only rotating pieces
        return { shoulder, bicep, elbow, forearm, wrist }
    }

    buildLeg(torso, side) {
        // 1 = left, -1 = right
        const hip = this.node(torso, [0.45 * side, -0.9, 0])
        const thigh = this.node(hip, [0, -0.85, 0])
        const knee = this.node(thigh, [0, -0.85, 0])
        const shin = this.node(knee, [0, -0.85, 0])

        // hip and knee are the only rotating pieces
        return { hip, thigh, knee, shin }
    }

    buildDancer() {
        this.torso = this.node(null, [0, 0, 0])

        this.leftArm = this.buildArm(this.torso, 1)
        this.rightArm = this.buildArm(this.torso, -1)
        this.leftLeg = this.buildLeg(this.torso, 1)
        this.rightLeg = this.buildLeg(this.torso, -1)

        this.neck = this.node(this.torso, [0, 1.5, 0])
        this.head = this.node(this.neck, [0, 1, 0])
    }
}
