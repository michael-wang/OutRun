const steeringChevrons = `
  <path class="inner" d="M8 10h3l5 6-5 6H8l5-6z"/>
  <path class="middle" d="M23 6h5l8 10-8 10h-5l8-10z"/>
  <path class="outer" d="M42 1h7l12 15-12 15h-7l12-15z"/>`;
export const pedalIcon = `<svg class="pedal-symbol" viewBox="0 0 40 32" aria-hidden="true" focusable="false">
  <path d="M3 18 18 3h4l15 15H26l-6-6-6 6z"/>
  <path class="pedal-tail" d="M10 28 20 18l10 10h-8l-2-2-2 2z"/>
</svg>`;
export const steeringFace = `<svg class="steer-directions" viewBox="-66 0 132 32" aria-hidden="true" focusable="false">
   <g class="steer-left" transform="scale(-1 1)">${steeringChevrons}</g>
   <path class="steer-neutral" d="m0 12 2.5 4L0 20l-2.5-4z"/>
   <g class="steer-right">${steeringChevrons}</g>
  </svg>`;
