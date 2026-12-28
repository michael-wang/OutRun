import { DriveTelemetry } from './drive-telemetry';

export function mountCoastReport() {
  let refreshPhotoFolder = () => {};
  const reportArea = document.createElement('section');
  reportArea.id = 'drive-report';
  reportArea.hidden = true;
  document.getElementById('l2-events')!.after(reportArea);
  const recent = document.createElement('button');
  recent.id = 'drive-recent';
  recent.textContent = 'Last drive report';
  recent.onclick = () => {
    const saved = DriveTelemetry.recent('outrun-trip-drive-reports-v09')[0];
    if (saved) renderDriveReport(saved);
  };
  document.getElementById('l2-export')!.after(recent);
  if (import.meta.env.DEV) {
    const row = document.createElement('p');
    row.id = 'photo-folder';
    row.hidden = true;
    const path = document.createElement('span'),
      open = document.createElement('button');
    open.textContent = 'Open Folder';
    open.hidden = true;
    row.append(path, open);
    document.getElementById('l2-export')!.after(row);
    const refreshFolder = async () => {
      try {
        const response = await fetch('/__outrun_photo_info', { cache: 'no-store' });
        if (!response.ok) return;
        const info = await response.json();
        if (!info.folder) return;
        path.textContent = `Screenshots on PC: ${info.folder} `;
        open.hidden = !info.openAllowed;
        row.hidden = false;
      } catch {
        row.hidden = true;
      }
    };
    open.onclick = async () => {
      open.disabled = true;
      try {
        const response = await fetch('/__outrun_open_photos', { method: 'POST' });
        if (!response.ok) throw Error();
      } catch {
        path.textContent += ' (Could not open folder.)';
      } finally {
        open.disabled = false;
      }
    };
    refreshPhotoFolder = () => {
      void refreshFolder();
    };
    refreshPhotoFolder();
  }
  function renderDriveReport(report: ReturnType<DriveTelemetry['report']>) {
    const m = report.metrics;
    reportArea.hidden = false;
    reportArea.replaceChildren();
    const heading = document.createElement('h3');
    heading.textContent = 'Drive summary · ' + report.stageCode;
    const summary = document.createElement('p');
    const pct = (x: number, total: number) => (total ? ((100 * x) / total).toFixed(1) : '0.0');
    summary.textContent = `${m.time.toFixed(1)} s · peak ${m.peakSpeed.toFixed(0)} km/h · gas ${pct(m.gasSeconds, m.time)}% · braking ${m.brakePresses} / ${m.brakeSeconds.toFixed(1)} s · off road ${m.offroadEpisodes} / ${m.offroadSeconds.toFixed(1)} s · high steer ${pct(m.highSteerSeconds, m.time)}%`;
    const thresholds = document.createElement('p');
    thresholds.textContent =
      m.thresholds
        .map((x) => `≥${x.speed}: ${pct(x.time, m.time)}% time, ${pct(x.distance, m.distance)}% distance`)
        .join(' · ') + ` · fast unbraked bends ${pct(m.fastUnbrakedBend, m.bendDistance)}%`;
    const detail = document.createElement('pre');
    detail.textContent = Object.entries(report.beats)
      .map(
        ([id, b]) =>
          `${id}: avg ${b.averageSpeed.toFixed(0)}, min ${b.minSpeed.toFixed(0)}, max ${b.maxSpeed.toFixed(0)} km/h · curve avg ${b.curveAverageSpeed?.toFixed(0) ?? '—'} · brakes ${b.brakes} · offroad ${b.offroad.toFixed(1)}s`
      )
      .join('\n');
    const button = document.createElement('button');
    button.textContent = 'Export Drive Report JSON';
    button.onclick = () => {
      const url = URL.createObjectURL(new Blob([JSON.stringify(report, null, 2)], { type: 'application/json' })),
        a = document.createElement('a');
      a.href = url;
      a.download = `outrun-drive-${report.runId}.json`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    };
    reportArea.append(heading, summary, thresholds, button, detail);
  }
  return {
    renderDriveReport,
    refreshPhotoFolder,
    hide() {
      reportArea.hidden = true;
    },
  };
}
