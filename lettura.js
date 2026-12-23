function setupReader(section, film) {
  const panel = document.createElement('div');
  panel.className = 'reader';
  section.querySelector('.readinglabel').after(panel);
  panel.innerHTML = `
    <strong>Ascolta con Diego</strong>
    <label>Velocità <select name="rate">
      <option value="0.8">0,8×</option><option value="0.9">0,9×</option>
      <option value="1" selected>1×</option><option value="1.15">1,15×</option>
      <option value="1.3">1,3×</option>
    </select></label>
    <button type="button" class="stop" disabled>Ferma</button>
    <audio controls preload="none" style="width:100%;min-width:0"></audio>
    <span role="status"></span>`;
  const audio = panel.querySelector('audio');
  const stop = panel.querySelector('.stop');
  const rate = panel.querySelector('select');
  const status = panel.querySelector('[role=status]');
  audio.setAttribute('aria-label', film.title + ' · voce di Diego');
  audio.src = './audio/diego/' + encodeURIComponent(film.id) + '.mp3?v=1';
  function changeRate() {
    audio.defaultPlaybackRate = audio.playbackRate = Number(rate.value);
    try { localStorage.setItem('mcu-diego-rate', rate.value); } catch {}
  }
  try {
    const saved = localStorage.getItem('mcu-diego-rate');
    if ([...rate.options].some(o => o.value === saved)) rate.value = saved;
  } catch {}
  changeRate();
  rate.onchange = changeRate;
  audio.onplay = () => { stop.disabled = false; status.textContent = ''; };
  audio.onended = () => { stop.disabled = true; status.textContent = 'Lettura terminata.'; };
  audio.onerror = () => {
    stop.disabled = true;
    status.textContent = 'Audio non disponibile. Riprova tra poco.';
  };
  stop.onclick = () => {
    audio.pause();
    audio.currentTime = 0;
    stop.disabled = true;
    status.textContent = '';
  };
  const leave = () => audio.pause();
  window.addEventListener('pagehide', leave);
  return () => {
    window.removeEventListener('pagehide', leave);
    audio.onerror = null;
    audio.pause();
    audio.removeAttribute('src');
    audio.load();
  };
}
