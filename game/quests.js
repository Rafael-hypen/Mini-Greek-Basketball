const collectionKey = activeAccount?'mgb.collection.'+activeAccount:'mini-krisi.collection.v1';
function readCollection(fallback) {
  try {
    const saved = JSON.parse(localStorage.getItem(collectionKey));
    if (saved && Number.isSafeInteger(saved.wins) && saved.wins >= 0 &&
        Array.isArray(saved.owned) && Array.isArray(saved.opened)) return saved;
  } catch {}
  return fallback;
}
let collection = readCollection(starterCollection());
function changeCollection(update,operation) {
  if(activeAccount)return accountChange(operation);
  function commit() {
    collection = readCollection(collection);
    const reward = update(collection);
    let warning = '';
    try { localStorage.setItem(collectionKey, JSON.stringify(collection)); }
    catch { warning = ' Η πρόοδος κρατιέται μόνο όσο είναι ανοιχτό το παιχνίδι.'; }
    if (reward?.length) {
      $('reward').textContent = 'Νέες κάρτες · ' + reward.map(i => roster[i].slice(0,2).join(' ')).join(', ');
    }
    if (warning) $('reward').textContent += warning;
    renderCollection();
  }
  if (navigator.locks) return navigator.locks.request(collectionKey, commit);
  commit();
}
function renderCollection() {
  renderShop();
  $('coins').textContent = availableCoins(collection) + ' νομίσματα · +10 ανά νίκη';
  const milestones=packGoals(collection);
  const next = milestones.find(m => collection.wins < m.wins);
  $('owned').textContent = collection.owned.length + ' / ' + roster.length;
  $('quest-progress').textContent = next ? collection.wins + ' / ' + next.wins + ' νίκες για το επόμενο φακελάκι' : collection.wins + ' νίκες · Ολοκλήρωσες την αποστολή!';
  $('meter').max = next?.wins || milestones[milestones.length-1].wins;
  $('meter').value = Math.min(collection.wins, $('meter').max);
  $('packs').replaceChildren();
  for (const m of milestones) {
    const opened = collection.opened.includes(m.wins);
    const b = document.createElement('button');
    b.disabled = opened || collection.wins < m.wins || playing;
    b.textContent = m.wins + ' νίκες · ' + (opened ? 'Ανοίχτηκε ✓' : (collection.wins >= m.wins ? 'Άνοιξε · ' : '') + m.cards + ' κάρτες');
    b.onclick = () => changeCollection(state => openPack(state, m),{op:"pack",wins:m.wins});
    $('packs').append(b);
  }
  [...$('cards').children].forEach((el,i) => {
    const locked = !collection.owned.includes(i);
    el.style.order = locked ? 1 : 0;
    el.disabled = locked || playing || $('play').disabled;
    el.classList.toggle('locked', locked);
    el.querySelector('small').textContent = (locked ? '🔒 ' : '') + '#' + roster[i][2] + ' · ' + roster[i][0];
  });
}
window.addEventListener('storage', e => {
  if (e.key === collectionKey) {collection = readCollection(collection);renderCollection();}
});
