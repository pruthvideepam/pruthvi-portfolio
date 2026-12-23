import './style.css';
import './page.css';
import './visits.js';

const $ = (i) => document.getElementById(i);

// TempNotepad: what happens to a note nobody opens
if ($('day')) {
  const show = () => {
    const d = +$('day').value;
    const [text, see] =
      d < 30
        ? [`Day ${d}. The note is live. Opening it starts the count again.`, 1 - d * 0.012]
        : d < 60
          ? [`Day ${d}. Nobody opened it for 30 days, so the link shows an empty page.`, 0.14]
          : [`Day ${d}. The note has been deleted from the database.`, 0];
    $('state').textContent = text;
    $('words').style.opacity = see;
  };
  $('day').addEventListener('input', show);
  show();
}

// Smart Queue: the real scoring formula from priorityCalculator.ts
if ($('verdict')) {
  const people = [...document.querySelectorAll('.person')];
  const show = () => {
    const s = people.map((p) => {
      const kind = +p.querySelector('select').value,
        wait = +p.querySelector('input').value,
        score = kind * 2 + wait * 0.5;
      p.querySelector('b').textContent = score;
      p.querySelector('.min').textContent = `${wait} ${wait === 1 ? 'minute' : 'minutes'}`;
      return { kind, score };
    });
    const first = s[0].score >= s[1].score ? 0 : 1,
      [w, l] = [s[first], s[1 - first]];
    people.forEach((p, i) => p.classList.toggle('first', i === first));
    $('verdict').textContent =
      s[0].score === s[1].score
        ? 'A tie, so whoever joined first goes first. Here, that is Asha.'
        : `${first ? 'Ravi' : 'Asha'} goes first.${
            w.kind < l.kind && l.kind === 3 ? ' Even though the other person is an emergency.' : ''
          }`;
  };
  people.forEach((p) => p.addEventListener('input', show));
  show();
}

// NIF Inventory: search over made-up items
if ($('find')) {
  const items = [...document.querySelectorAll('.rack li')];
  const show = () => {
    const q = $('find').value.trim().toLowerCase();
    let n = 0;
    for (const li of items) {
      const hit = q && li.textContent.toLowerCase().includes(q);
      n += hit ? 1 : 0;
      li.classList.toggle('hit', !!hit);
      li.classList.toggle('miss', !!q && !hit);
    }
    $('count').textContent = q
      ? n
        ? `${n} found`
        : 'Nothing here by that name.'
      : 'Try “solar” or “shelf B”.';
  };
  $('find').addEventListener('input', show);
  show();
}
