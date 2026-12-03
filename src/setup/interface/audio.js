/**
 * generate a wrapper to help manage audio fading
 *
 * - plays audio at a given volume for a short duration, then
 *   smoothly fades it to a quieter background volume
 *
 *
 * @param {HTMLMediaElement} audio
 * @param {Object} options
 * @param {number} options.initialVolume Initial playback volume (0-1)
 * @param {number} options.backgroundVolume Final quiet volume (0-1)
 * @param {number} options.duration How long to stay loud (ms)
 * @param {number} options.fadeDuration How long the fade takes (ms)
 */
export function createAudioManager(
  audio,
  {
    initialVolume = 0.5,
    backgroundVolume = 0.01,
    duration = 2500,
    fadeDuration = 2000,
  } = {},
) {
  let timeout;
  let animationFrame;

  /**
   * stop the timeout
   */
  function stopTransition() {
    clearTimeout(timeout);
    cancelAnimationFrame(animationFrame);
  }

  /**
   * play the audio and start a fade function
   */
  function play() {
    //console.log("playing", audio, audio.volume);
    stopTransition();
    audio.volume = initialVolume;

    // start playback if not already playing, but these videos should be auto play
    if (audio.paused) {
      audio.play().catch(console.warn);
    }
    timeout = setTimeout(() => {
      const startTime = performance.now();
      function fade(now) {
        //console.log("playing fade", audio, audio.volume);

        const progress = Math.min((now - startTime) / fadeDuration, 1);
        audio.volume = Math.min(1, initialVolume + (backgroundVolume - initialVolume) * progress);
        if (progress < 1) {
          animationFrame = requestAnimationFrame(fade);
        }
      }

      //console.log("playing", audio, audio.volume);

      animationFrame = requestAnimationFrame(fade);
    }, duration);
  }

  /**
   * properish clean up
   */
  function destroy() {
    stopTransition();
  }

  return { play, destroy };
}
