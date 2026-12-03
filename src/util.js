/**
 * Set an interpolated inset shadow on an element
 *
 * @param {HTMLElement} element
 * @param {number} value 0-1
 * @param {number[]} colorA RGB color
 * @param {number[]} colorB RGB color
 * @param {Object} [options={}]
 * @param {number} [options.x=0]
 * @param {number} [options.y=0]
 * @param {number} [options.blur=12]
 * @param {number} [options.spread=2]
 */
export function setInterpolatedInnerShadow(
  element,
  value,
  colorA,
  colorB,
  { x = 0, y = 0, blur = 12, spread = 2 } = {},
) {
  const t = Math.max(0, Math.min(1, value));

  const color = colorA.map((channel, i) =>
    Math.round(channel + (colorB[i] - channel) * t),
  );

  element.style.setProperty(
    "--score-shadow",
    `inset ${x}px ${y}px ${blur}px ${spread}px rgb(${color.join(", ")})`,
  );
}

export function hideShadow(element) {
  element.style.setProperty("--score-shadow", undefined)
}

/**
 *
 * @param {VideoHTMLELEMENT} video
 * @returns
 */
export function updateWebcamAspect(video) {
  const wrapper = video.closest(".streamer-wrapper");

  if (!wrapper || !video.videoWidth || !video.videoHeight) {
    return;
  }

  const aspect = video.videoWidth / video.videoHeight;

  wrapper.style.setProperty("--camera-aspect", aspect.toFixed(5));
}
