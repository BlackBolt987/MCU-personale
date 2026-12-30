function setupReader(section, film) {
  if (film.id === "hulk") return;
  const panel = document.createElement('div');
  panel.className = 'reader';
  section.querySelector('.readinglabel').after(panel);
  panel.innerHTML = `
    <audio preload="none"></audio>
    <div class="voicebar">
      <button class="listen" aria-label="Ascolta" type="button" disabled><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3L21 12L6 21Z"/></svg></button>
      <div class="voicename"><small>LETTURA AUDIO</small><strong>Diego</strong></div>
      <button class="stop" type="button" disabled>Ferma</button>
      <select aria-label="Velocità di lettura" name="rate"><option value=".8">0,8×</option><option value="0.9">0,9×</option><option value="1" selected>1×</option><option value="1.15">1,15×</option><option value="1.3">1,3×</option></select>
    </div>
    <div class="voiceprogress"><span>0:00</span><input type="range" min="0" max="1" step=".1" value="0" aria-label="Posizione nella storia" disabled><span>–:––</span></div>
    <div role="status"></div>`;
  const find = s => panel.querySelector(s);
  const audio = find('audio'), play = find('.listen'), stop = find('.stop');
  const rate = find('select'), seek = find('input'), status = find('[role=status]');
  const [elapsed, total] = panel.querySelectorAll('.voiceprogress span');
  const controller = new AbortController();
  const time = s => Math.floor(s/60)+':'+String(Math.floor(s%60)).padStart(2,'0');
  function progress() {
    const ready = Number.isFinite(audio.duration) && audio.duration > 0;
    seek.disabled = !ready;
    seek.max = ready ? audio.duration : 1;
    seek.value = audio.currentTime;
    seek.style.setProperty('--pos', 100 * seek.value / seek.max + '%');
    elapsed.textContent = time(audio.currentTime);
    total.textContent = ready ? time(audio.duration) : '–:––';
    seek.setAttribute('aria-valuetext',elapsed.textContent+' di '+total.textContent);
    stop.disabled = audio.paused && !audio.currentTime;
  }
  function state() {
    play.setAttribute('aria-label',audio.paused ? (audio.currentTime && !audio.ended ? 'Riprendi':'Ascolta') : 'Pausa');
    play.querySelector('path').setAttribute('d', audio.paused ? 'M6 3L21 12L6 21Z' : 'M5 4H10V20H5Z M14 4H19V20H14Z');
    progress();
  }
  async function source() {
    try {
      const response = await fetch('./audio/diego/versioni.json',{cache:'no-cache',signal:controller.signal});
      if(!response.ok) throw Error();
      const version = (await response.json())[film.id];
      if(!version) {status.textContent='Narrazione in preparazione.';return;}
      audio.src='./audio/diego/'+encodeURIComponent(film.id)+'.mp3?v='+encodeURIComponent(version);
      audio.preload='metadata';
      play.disabled=false;
    } catch { if(!controller.signal.aborted) status.textContent='Lettura non disponibile. Riapri la scheda per riprovare.'; }
  }
  function changeRate() {
    audio.defaultPlaybackRate=audio.playbackRate=Number(rate.value);
    try {localStorage.setItem('mcu-diego-rate',rate.value);} catch {}
  }
  try {
    const saved=localStorage.getItem('mcu-diego-rate');
    if([...rate.options].some(o=>o.value===saved)) rate.value=saved;
  } catch {}
  changeRate();
  rate.onchange=changeRate;
  seek.oninput=()=>{audio.currentTime=Number(seek.value);progress();};
  audio.onloadedmetadata=audio.ontimeupdate=audio.ondurationchange=progress;
  audio.onplay=audio.onpause=state;
  audio.onplaying=()=>{status.textContent='';};
  audio.onended=()=>{state();status.textContent='Lettura terminata.';};
  audio.onerror=()=>{status.textContent='Audio non disponibile. Riprova tra poco.';state();};
  play.onclick=async()=>{
    if(!audio.paused){audio.pause();return;}
    status.textContent='Caricamento…';
    try {if(audio.error)audio.load();await audio.play();}
    catch(e){if(e.name!=='AbortError')status.textContent='Impossibile avviare la lettura. Riprova.';}
  };
  stop.onclick=()=>{audio.pause();audio.currentTime=0;status.textContent='';state();};
  const leave=()=>audio.pause();
  window.addEventListener('pagehide',leave);
  source();
  return ()=>{
    controller.abort();
    window.removeEventListener('pagehide',leave);
    audio.onerror=null;
    audio.pause();
    audio.removeAttribute('src');
    audio.load();
  };
}
