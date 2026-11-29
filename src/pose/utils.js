// 0, 1    2, 3       4, 5      6, 7      8, 9      10, 11    12, 13
// ears,   shoulders, elbows,   wrists,   hips,     knees,    ankles
const colors = {
    0: "orange",
    1: "orange",
    2: "red",
    3: "red",
    4: "yellow",
    5: "green",
    6: "yellow",
    7: "green",
    8: "red",
    9: "red",
    10: "blue",
    11: "purple",
    12: "blue",
    13: "purple",
    torso: "red",
    head: "orange",
    left_arm: "yellow",
    right_arm: "green",
    left_leg: "blue",
    right_leg: "purple"
}

export function drawPosePoints(ctx, pose) {
    let threshold = pose.threshold
    let points = pose.keypoints || {}
    let edges = pose.edges || {}
    let map = pose.mappings
    // Draw edges between keypoints
    ctx.lineWidth = 4
    for (let limb in edges) {
        ctx.strokeStyle = colors[limb]
        for (let edge of edges[limb]) {
            let i = map[edge[0]]
            let j = map[edge[1]]
            if (points[i].score >= threshold && points[j].score >= threshold) {
                ctx.beginPath()
                ctx.moveTo(points[i].x, points[i].y)
                ctx.lineTo(points[j].x, points[j].y)
                ctx.stroke()
            }
        }
    }

    // Draw circle at each keypoint
    for (let i in map) {
        let { x, y, score } = points[map[i]]
        if (score >= threshold) {
            ctx.fillStyle = colors[i]
            ctx.beginPath()
            ctx.arc(x, y, 8, 0, 2 * Math.PI)
            ctx.fill()
        }
    }
}
