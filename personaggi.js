(() => {
  const section = document.querySelector('#personaggi');
  const dialog = section.querySelector('dialog');
  const search = section.querySelector('input');
  const [phase, movie] = section.querySelectorAll('select');
  const grid = section.querySelector('.portraits');
  const nav = section.querySelector('.peopleNav');
  const [prev,next] = nav.querySelectorAll('button');
  const normalize = s => s.normalize('NFD').toLowerCase().replace(/[^a-z0-9]/g,'');
  const entries = new Map();
  const published = allFilms.filter(f => !f.comingSoon && f.story && mainCast[f.id]);
  const phaseOf = f => phaseTwo.includes(f) ? 2 : 1;
  for (const f of published) {
    for (const [actor,role,suggested] of mainCast[f.id]) {
      if (!profili[role]) continue;
      if (!entries.has(role)) entries.set(role,{role,...profili[role],films:[],actors:new Map()});
      const p = entries.get(role);
      p.films.push(f);
      p.actors.set(actor,suggested);
    }
  }
  const people = [...entries.values()].sort((a,b)=>a.role.split(' / ').at(-1).localeCompare(b.role.split(' / ').at(-1),'it'));
  const actorImage = actor => 'cast/'+actor.toLowerCase().replace(/[.’]/g,'').replaceAll(' ','-')+'.jpg';
  const picture = p => p.art || actorImage(p.actors.keys().next().value);
  let page = 0;
  const size = 12;
  function refreshMovies() {
    movie.length = 1;
    for (const f of published) if (!phase.value || phaseOf(f) === +phase.value) movie.add(new Option(f.title,f.id));
  }
  function renderPage() {
    const q = normalize(search.value);
    const matches = people.filter(p => [p.role,...p.actors.keys()].some(s=>normalize(s).includes(q))
      && p.films.some(f=>(!phase.value || phaseOf(f)===+phase.value) && (!movie.value || movie.value===f.id)));
    const pages = Math.ceil(matches.length/size);
    nav.querySelector('span').textContent = matches.length === 1 ? '1 personaggio' : matches.length+' personaggi';
    nav.querySelector('b').textContent = pages ? (page+1)+' / '+pages : '–';
    prev.disabled = page===0;
    next.disabled = page+1>=pages;
    grid.innerHTML = matches.slice(page*size,(page+1)*size).map(p=>{
      const [name,alias] = p.role.split(' / ');
      return `<button data-role="${esc(p.role)}" aria-haspopup="dialog">
        <img src="${picture(p)}" alt=""><span><strong>${esc(alias||name)}</strong>
        <small>${esc(alias ? name : p.actors.keys().next().value)}</small>
        <em>${p.films.length} film</em></span></button>`;
    }).join('') || '<p>Nessun risultato. Prova un altro nome o modifica i filtri.</p>';
  }
  function show(p) {
    dialog.innerHTML = `<form method="dialog"><button aria-label="Chiudi profilo" autofocus>×</button></form>
      <div class="identity"><div><img class="comic" src="${picture(p)}" alt="${esc(p.role)}">
      ${p.art ? `<a href="${esc(p.source)}" target="_blank" rel="noopener">Fumetti ↗</a>` : ''}</div>
      <div><div class="eyebrow">Profilo</div><h3 id="roleTitle">${esc(p.role)}</h3>
      ${[...p.actors].map(([actor,suggested])=>`<div class="performer">${p.art ? `<img src="${actorImage(actor)}" alt="">`:''}${esc(actor)}${suggested?' · Proposta':''}</div>`).join('')}</div></div>
      <div class="bio"><h4>Caratteristiche</h4><p>${esc(p.skills)}</p>
      <h4>Carattere</h4><p>${esc(p.personality)}</p><h4>Percorso</h4><p>${esc(p.arc)}</p>
      <h4>Film · ${p.films.length}</h4>
      ${p.films.map(f=>`<button data-film="${f.id}"><small>Fase ${phaseOf(f)} · ${esc(f.year)}</small>${esc(f.title)}<span>↗</span></button>`).join('')}</div>`;
    dialog.showModal();
    dialog.scrollTop = 0;
  }
  dialog.onclick = e => {
    const id = e.target.closest('[data-film]')?.dataset.film;
    if (!id) return;
    dialog.close();
    if (current !== id) openDetail(id);
    else detail.scrollIntoView();
    detail.querySelector('.close').focus({preventScroll:true});
  };
  grid.onclick = e => {
    const button = e.target.closest('[data-role]');
    if (button) show(entries.get(button.dataset.role));
  };
  function reset() { page=0; renderPage(); }
  search.oninput = movie.onchange = reset;
  phase.onchange = () => {refreshMovies(); reset();};
  prev.onclick = () => {page--; renderPage();};
  next.onclick = () => {page++; renderPage();};
  refreshMovies();
  reset();
})();
