// Passed to Playwright as an init script. Delay only the road initialization,
// preserving the transfer list for both Worker.postMessage signatures.
export function holdRoadWorker() {
  const NativeWorker = window.Worker;
  window.Worker = class extends NativeWorker {
    postMessage(message: {type?: string}, options?: Transferable[] | StructuredSerializeOptions) {
      const send = () => super.postMessage(message, Array.isArray(options) ? {transfer: options} : options);
      if (message?.type === 'init') Object.assign(window, {__releaseRoad: send});
      else send();
    }
  };
}
