function setupReader(section, film) {
  const panel = document.createElement('div');
  panel.className = 'reader';
  section.querySelector('.readinglabel').after(panel);
  const synth = window.speechSynthesis;
  if (!synth || !window.SpeechSynthesisUtterance) {
    panel.textContent = 'Lettura vocale non disponibile in questo browser.';
    return;
  }

  panel.innerHTML = `
    <button type="button" class="listen">▶ Ascolta</button>
    <button type="button" class="stop" disabled>Ferma</button>
    <select aria-label="Voce italiana"></select>
    <label>Tono <select name="pitch">
      <option value="0.8">Grave</option>
      <option value="1" selected>Normale</option>
      <option value="1.2">Acuto</option>
    </select></label>
    <label>Velocità <select name="rate">
      <option value="0.8">0,8×</option>
      <option value="0.9">0,9×</option>
      <option value="1" selected>1×</option>
      <option value="1.15">1,15×</option>
      <option value="1.3">1,3×</option>
    </select></label>
    <span role="status"></span>`;
  const listen = panel.querySelector('.listen');
  const stop = panel.querySelector('.stop');
  const voices = panel.querySelector('select');
  const status = panel.querySelector('[role=status]');
  const pitch = panel.querySelector('[name=pitch]');
  const rate = panel.querySelector('[name=rate]');
  for (const control of [pitch, rate]) {
    const key = 'mcu-' + control.name;
    try {
      const saved = localStorage.getItem(key);
      if (Array.from(control.options).some(option => option.value === saved)) {
        control.value = saved;
      }
    } catch {}
    control.onchange = () => {
      try { localStorage.setItem(key, control.value); } catch {}
      if (active) {
        cancel();
        speak();
      }
    };
  }
  function updateVoices() {
    const selected = voices.value || localStorageVoice();
    voices.replaceChildren(new Option('Italiano · voce predefinita', ''));
    for (const voice of synth.getVoices()) {
      if (/^it([-_]|$)/i.test(voice.lang)) voices.add(new Option(voice.name, voice.voiceURI));
    }
    voices.value = selected;
    if (voices.selectedIndex < 0) voices.selectedIndex = 0;
    voices.hidden = voices.length === 1;
  }
  function localStorageVoice() {
    try { return localStorage.getItem('mcu-voice') || ''; } catch { return ''; }
  }
  voices.onchange = () => {
    try { localStorage.setItem('mcu-voice', voices.value); } catch {}
  };
  updateVoices();
  synth.addEventListener('voiceschanged', updateVoices);

  // Short utterances avoid browser timeouts on long stories.
  const chunks = [film.story, film.credits].filter(Boolean).join('\n')
    .replace(/\*\*/g, '').split(/\n+|(?<=[.!?])\s+/)
    .flatMap(line => line.match(/.{1,155}(?:\s+|$)|\S+/g) || [])
    .map(part => part.trim()).filter(Boolean);
  let index = 0;
  let offset = 0;
  let active = null;

  function cancel() {
    if (!active) return;
    active = null;
    synth.cancel();
  }
  function reset(message = '') {
    cancel();
    index = offset = 0;
    listen.textContent = '▶ Ascolta';
    stop.disabled = true;
    voices.disabled = false;
    status.textContent = message;
  }
  function speak() {
    if (index >= chunks.length) return reset('Lettura terminata.');
    const start = offset;
    const utterance = new SpeechSynthesisUtterance(chunks[index].slice(start));
    utterance.lang = 'it-IT';
    utterance.pitch = Number(pitch.value);
    utterance.rate = Number(rate.value);
    const voice = synth.getVoices().find(v => v.voiceURI === voices.value);
    if (voice) utterance.voice = voice;
    active = utterance;
    utterance.onboundary = event => {
      if (active === utterance && event.name === 'word') offset = start + event.charIndex;
    };
    utterance.onend = () => {
      if (active !== utterance) return;
      active = null;
      index++;
      offset = 0;
      speak();
    };
    utterance.onerror = () => {
      if (active === utterance) reset('Lettura non riuscita. Verifica le voci italiane del dispositivo.');
    };
    synth.speak(utterance);
  }
  listen.onclick = () => {
    if (active) {
      cancel();
      listen.textContent = '▶ Riprendi';
      voices.disabled = false;
      return;
    }
    status.textContent = '';
    listen.textContent = 'Ⅱ Pausa';
    stop.disabled = false;
    voices.disabled = true;
    speak();
  };
  stop.onclick = () => reset();
  const leave = () => reset();
  window.addEventListener('pagehide', leave);
  return () => {
    cancel();
    synth.removeEventListener('voiceschanged', updateVoices);
    window.removeEventListener('pagehide', leave);
  };
}
