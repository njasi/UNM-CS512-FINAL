import { comparePoses } from "../dancer/pose"

export class ScoreKeeper {
    constructor() {
        this.reset()
        this.alpha = 0.5
    }

    reset() {
        if (!this.scores) {
            this.scores = {}
        } else {
            for (let label in this.scores) {
                this.scores[label] = undefined
            }
        }
        this.totalScore = undefined
        this.displayScores()
    }

    start() {
        this.reset()
        this.isScoring = true
    }

    stop() {
        this.isScoring = false
        this.reset()
    }

    computeScore(userDancer, videoDancer) {
        if (this.isScoring && userDancer && videoDancer) {
            this.scores = comparePoses(userDancer, videoDancer).scores

            let lowest = Math.min(...Object.values(this.scores))
            this.totalScore = this.totalScore ? this.totalScore + (lowest - this.totalScore) * this.alpha : lowest

            this.displayScores()
        }
    }

    displayScores() {
        document.getElementById("total").innerHTML = this.totalScore
            ? this.totalScore.toFixed(4)
            : "--"
        for (let label in this.scores) {
            document.getElementById(label).innerHTML = this.scores[label]
                ? this.scores[label].toFixed(3)
                : "--"
        }
    }
}
