'use strict';

// Long lists use compact pages so that their controls stay in the same place.
const pageNumbers = Object.create(null);
let playerSection = 0;
function paginate(parent, items, count, key, controlsParent = parent) {
  if (!parent || items.length <= count) return;
  const last = Math.ceil(items.length / count) - 1;
  let page = Math.min(pageNumbers[key] || 0, last);
  const controls = document.createElement('div');
  controls.className = 'page-controls';
  const previous = document.createElement('button');
  const next = document.createElement('button');
  const counter = document.createElement('span');
  previous.textContent = '前へ';
  next.textContent = '次へ';
  controls.append(previous, counter, next);
  controlsParent.append(controls);
  function showPage() {
    items.forEach((item, i) => { item.hidden = Math.floor(i / count) !== page; });
    counter.textContent = (page + 1) + ' / ' + (last + 1);
    previous.disabled = page === 0;
    next.disabled = page === last;
    pageNumbers[key] = page;
  }
  previous.onclick = () => { if (page > 0) { page--; showPage(); } };
  next.onclick = () => { if (page < last) { page++; showPage(); } };
  showPage();
}
function arrangeScreen() {
  const app = document.querySelector('#app');
  app.dataset.view = tab;
  const list = app.querySelector('.list');
  if (tab === '部員' && list) {
    paginate(list, [...list.children], 5, 'roster' + rosterGroup);
    const panel = app.querySelector('.split > section');
    const children = [...panel.children];
    const careerStart = children.findIndex(el => el.matches('h3.section'));
    const practiceStart = rosterGroup ? children.findIndex(el => el.matches('p.muted')) : -1;
    const groups = [[], [], []];
    children.slice(1).forEach((el, i) => {
      const idx = i + 1;
      groups[idx >= careerStart ? 2 : practiceStart >= 0 && idx >= practiceStart ? 1 : 0].push(el);
    });
    const tabs = document.createElement('div');
    tabs.className = 'profile-tabs';
    if (!groups[playerSection].length) playerSection = 0;
    [rosterGroup ? '能力' : '能力・育成', '育成', '成績'].forEach((name, i) => {
      if (!groups[i].length) return;
      const button = document.createElement('button');
      button.textContent = name;
      button.className = i === playerSection ? 'selected' : '';
      button.onclick = () => { playerSection = i; render(); };
      tabs.append(button);
      groups[i].forEach(el => { el.hidden = i !== playerSection; });
    });
    children[0].append(tabs);
  }
  if (tab === '記録' && list) {
    paginate(list, [...list.children], 3, 'records');
    const table = app.querySelector('table');
    paginate(table, [...table.rows].slice(1), 5, 'boxscore' + selectedRecord, table.parentNode);
  }
}
function arrangeDialog(title) {
  const sheet = document.querySelector('#sheet');
  const items = [...sheet.querySelectorAll(':scope > .line, :scope > button.item')];
  paginate(sheet, items, title.includes('スカウト') ? 3 : 5, 'dialog' + title);
}
function fitScreen() {
  const frame = document.querySelector('#viewport');
  const game = document.querySelector('#game');
  const scale = Math.min(1, frame.clientWidth / 760, frame.clientHeight / 380);
  if (!scale) return;
  game.style.width = frame.clientWidth / scale + 'px';
  game.style.height = frame.clientHeight / scale + 'px';
  game.style.transform = 'scale(' + scale + ')';
}
fitScreen();
new ResizeObserver(fitScreen).observe(document.querySelector('#viewport'));
