/** The one that opens it. Mum says it out loud in the chat. */
const PIN = '4271';
const OPEN_SECONDS = 15 * 60;

const pause = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

/** What opening an app is like, acted out: ask, hear the PIN, type it. */
export function play(demo: HTMLElement) {
  const find = <T extends HTMLElement>(selector: string) => demo.querySelector<T>(selector) as T;
  const log = find('[data-log]');
  const pin = find<HTMLInputElement>('[data-pin]');
  const wrong = find('[data-wrong]');
  const clock = find('[data-clock]');
  const boxes = [...demo.querySelectorAll<HTMLElement>('[data-box]')];
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  // Asking again starts another run, and whatever the last one still had to say is dropped.
  let run = 0;
  let ticking: ReturnType<typeof setInterval> | undefined;

  const line = (name: string) => find(`[data-line="${name}"]`);
  const showLast = () =>
    log.scrollTo({ top: log.scrollHeight, behavior: calm ? 'auto' : 'smooth' });
  const say = (name: string) => {
    line(name).dataset.said = '';
    showLast();
  };
  const unsay = (name: string) => {
    delete line(name).dataset.said;
  };
  const turn = (state: string) => {
    demo.dataset.state = state;
    for (const part of demo.querySelectorAll<HTMLElement>('[data-mood]')) {
      part.classList.toggle('hidden', part.dataset.mood !== state);
    }
  };
  const write = (digits: string) => {
    pin.value = digits;
    boxes.forEach((box, index) => {
      box.textContent = digits[index] ?? '';
      box.toggleAttribute('data-next', index === Math.min(digits.length, boxes.length - 1));
    });
  };

  async function ask() {
    const mine = ++run;
    const steps: [number, () => void][] = [
      [0, () => turn('waiting')],
      [0, () => say('asleep')],
      [500, () => say('request')],
      [700, () => say('reason')],
      [900, () => say('typing')],
      [1900, () => unsay('typing')],
      [0, () => say('first')],
      [1300, () => say('typing')],
      [1700, () => unsay('typing')],
      [0, () => say('second')],
      [1200, () => turn('pin')],
      [0, () => say('pin')],
    ];
    for (const [after, step] of steps) {
      if (after) await pause(after);
      if (mine !== run) return;
      step();
    }
    pin.focus({ preventScroll: true });
  }

  function open() {
    turn('open');
    unsay('pin');
    say('open');
    const closes = Date.now() + OPEN_SECONDS * 1000;
    const tick = () => {
      const left = Math.max(0, Math.round((closes - Date.now()) / 1000));
      if (left === 0) return restart();
      clock.textContent = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`;
    };
    tick();
    ticking = setInterval(tick, 1000);
  }

  function restart() {
    run++;
    clearInterval(ticking);
    for (const said of demo.querySelectorAll<HTMLElement>('[data-line]')) delete said.dataset.said;
    delete wrong.dataset.said;
    write('');
    turn('asleep');
  }

  write('');
  find('[data-ask]').addEventListener('click', ask);
  find('[data-again]').addEventListener('click', () => {
    restart();
    find('[data-ask]').focus({ preventScroll: true });
  });
  pin.addEventListener('input', () => {
    write(pin.value.replace(/\D/g, '').slice(0, PIN.length));
    if (pin.value.length < PIN.length) return;
    if (pin.value === PIN) return open();
    wrong.dataset.said = '';
    showLast();
    write('');
    const row = boxes[0]?.parentElement;
    row?.classList.remove('animate-no');
    // Reading the size is what makes the browser start the shake over.
    void row?.offsetWidth;
    row?.classList.add('animate-no');
  });
}
