type Counter = { count: number; php: string };

const out = document.querySelector<HTMLSpanElement>('#out')!;

document.querySelector('#add')!.addEventListener('click', async () => {
  const res = await fetch('/api/counter.php', { method: 'POST' });
  const data: Counter = await res.json();
  out.textContent = `${data.count} (PHP ${data.php})`;
});
