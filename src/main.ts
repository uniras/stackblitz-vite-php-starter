type Counter = { count: number; php: string };

const out = document.querySelector<HTMLSpanElement>('#out')!;

async function load(method: 'GET' | 'POST') {
  const res = await fetch('/api/counter.php', { method });
  const data: Counter = await res.json();
  out.textContent = `${data.count} (PHP ${data.php})`;
}

document.querySelector('#add')!.addEventListener('click', () => load('POST'));
load('GET');
