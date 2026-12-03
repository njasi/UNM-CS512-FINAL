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
        this.total = 0
        this.samples = 0
        this.totalScore = 0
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
            let { scores, total } = comparePoses(userDancer, videoDancer)
            this.total += total
            this.totalScore = this.totalScore
                ? (this.totalScore * this.samples + total) / (this.samples + 1)
                : total
            this.samples++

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
