import { comparePoses } from "../dancer/pose"

export class ScoreKeeper {
    constructor() {
        this.reset()
        this.alpha = 0.5
    }

    reset() {
        this.scores = {}
        this.total = undefined
        this.displayScores()
    }

    start() {
        this.isScoring = true
    }

    stop() {
        this.isScoring = false
    }

    computeScore(userDancer, videoDancer) {
        if (this.isScoring && userDancer && videoDancer) {
            let { scores, total } = comparePoses(userDancer, videoDancer)
            this.total = this.total
                ? this.total + (total - this.total) * this.alpha
                : total
            for (let label in scores) {
                this.scores[label] = this.scores[label]
                    ? this.scores[label] +
                      (scores[label] - this.scores[label]) * this.alpha
                    : scores[label]
            }

            this.displayScores()
        }
    }

    displayScores() {
        document.getElementById("total").innerHTML = this.total
            ? this.total.toFixed(4)
            : "--"
        for (let label in this.scores) {
            document.getElementById(label).innerHTML = this.scores[label]
                ? this.scores[label].toFixed(3)
                : "--"
        }
    }
}
