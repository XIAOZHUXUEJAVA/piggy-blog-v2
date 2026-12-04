const stepDuration = 85;
const startDelay = 1600;
const restDelay = 1800;
const initialLength = 3;
const maxLength = 6;

type Cell = { column: number; row: number; element: HTMLElement };
type Board = Array<Array<Cell | undefined>>;

// The nearest-contribution behavior and timing follow Karhdo's GitHub activity card.
// https://github.com/Karhdo/karhdo.dev/blob/57016e82969c956599b6f75eb1eb91e819725d71/src/lib/snake.ts
function planSnake(board: Board, start: Cell) {
  const food = new Set(board.flat().filter((cell): cell is Cell => (
    cell !== undefined && cell.element.dataset.level !== '0'
  )));
  if (!food.size) return [];

  const path = [start];
  let head = start;
  food.delete(head);

  while (food.size) {
    let target = head;
    let distance = Infinity;
    for (const cell of food) {
      const steps = Math.abs(cell.column - head.column) + Math.abs(cell.row - head.row);
      if (steps >= distance) continue;
      target = cell;
      distance = steps;
    }

    while (head !== target) {
      const columns = target.column - head.column;
      const rows = target.row - head.row;
      const horizontal = columns ? board[head.column + Math.sign(columns)]?.[head.row] : undefined;
      const vertical = rows ? board[head.column]?.[head.row + Math.sign(rows)] : undefined;
      const next = Math.abs(columns) >= Math.abs(rows) ? horizontal ?? vertical : vertical ?? horizontal;
      if (!next) break;
      path.push(next);
      food.delete(next);
      head = next;
    }
    food.delete(target);
  }

  return path;
}

export function animateGitHubActivitySnake(scroll: HTMLElement, heatmap: HTMLElement, layer: HTMLElement) {
  const board: Board = Array.from(heatmap.querySelectorAll<HTMLElement>('[data-snake-week]'), (week, column) => {
    const cells: Board[number] = [];
    for (const element of week.querySelectorAll<HTMLElement>('[data-snake-row]')) {
      const row = Number(element.dataset.snakeRow);
      cells[row] = { column, row, element };
    }
    return cells;
  });
  const start = (scroll.scrollLeft > 0 ? board.at(-1) : board[0])?.find(Boolean);
  if (!start) return;
  const path = planSnake(board, start);
  if (!path.length) return;

  const segments = Array.from({ length: maxLength }, (_, distance) => {
    const segment = document.createElement('span');
    segment.dataset.snake = distance === 0 ? 'head' : 'body';
    segment.style.setProperty('--snake-distance', String(distance));
    return segment;
  });
  layer.replaceChildren(...segments);

  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const eaten = new Set<HTMLElement>();
  let phase: 'waiting' | 'moving' | 'resting' = 'waiting';
  let step = 0;
  let length = initialLength;
  let elapsed = 0;
  let lastFrame: number | undefined;
  let frame: number | undefined;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let visible = !('IntersectionObserver' in window);
  let paused = false;
  let hovered = heatmap.matches(':hover');

  function measurePath(anchor: Cell) {
    const origin = heatmap.getBoundingClientRect();
    const cell = anchor.element.getBoundingClientRect();
    const pitch = cell.width + parseFloat(getComputedStyle(heatmap).columnGap);
    return path.map(({ column, row }) => ({
      x: cell.left - origin.left + (column - anchor.column) * pitch,
      y: cell.top - origin.top + (row - anchor.row) * pitch,
    }));
  }

  let positions = measurePath(start);

  function draw() {
    const fraction = elapsed / stepDuration;
    segments.forEach((segment, distance) => {
      const index = step - distance;
      segment.hidden = index < 0 || distance >= length;
      if (segment.hidden) return;

      const from = positions[index];
      const to = positions[index + 1];
      const x = to ? from.x + (to.x - from.x) * fraction : from.x;
      const y = to ? from.y + (to.y - from.y) * fraction : from.y;
      segment.style.transform = `translate3d(${x}px, ${y}px, 0)`;
    });
  }

  const resizeObserver = new ResizeObserver(() => {
    positions = measurePath(start);
    if (phase === 'moving') draw();
  });
  resizeObserver.observe(heatmap);

  function reset() {
    layer.hidden = true;
    for (const cell of eaten) delete cell.dataset.snakeEaten;
    eaten.clear();
    phase = 'waiting';
    step = 0;
    length = initialLength;
    elapsed = 0;
    lastFrame = undefined;
  }

  function eat(cell: HTMLElement) {
    if (cell.dataset.level === '0' || eaten.has(cell)) return;
    cell.dataset.snakeEaten = '';
    eaten.add(cell);
    length = Math.min(maxLength, length + 1);
  }

  function move(now: number) {
    frame = undefined;
    elapsed += Math.min(now - (lastFrame ?? now), stepDuration);
    lastFrame = now;

    if (elapsed >= stepDuration) {
      if (step === path.length - 1) {
        phase = 'resting';
        layer.hidden = true;
        schedule();
        return;
      }
      step += 1;
      elapsed -= stepDuration;
      eat(path[step].element);
    }

    draw();
    schedule();
  }

  function nextRoundPhase() {
    timer = undefined;
    if (phase === 'waiting') {
      phase = 'moving';
      layer.hidden = false;
      eat(path[0].element);
      draw();
    } else {
      reset();
    }
    schedule();
  }

  function cancelScheduledWork() {
    if (frame !== undefined) cancelAnimationFrame(frame);
    clearTimeout(timer);
    frame = undefined;
    timer = undefined;
    lastFrame = undefined;
  }

  function schedule() {
    if (paused || !visible || hovered || document.hidden || reducedMotion.matches) {
      cancelScheduledWork();
    } else if (phase === 'moving') {
      frame ??= requestAnimationFrame(move);
    } else if (timer === undefined) {
      timer = setTimeout(nextRoundPhase, phase === 'waiting' ? startDelay : restDelay);
    }
  }

  const observer = 'IntersectionObserver' in window ? new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    schedule();
  }) : undefined;
  observer?.observe(scroll);

  const onEnter = (event: PointerEvent) => {
    if (event.pointerType !== 'mouse') return;
    hovered = true;
    schedule();
  };
  const onLeave = () => {
    hovered = false;
    schedule();
  };
  const onMotionChange = () => {
    if (reducedMotion.matches) reset();
    schedule();
  };
  heatmap.addEventListener('pointerenter', onEnter);
  heatmap.addEventListener('pointerleave', onLeave);
  document.addEventListener('visibilitychange', schedule);
  reducedMotion.addEventListener('change', onMotionChange);
  schedule();

  return {
    setPaused(value: boolean) {
      paused = value;
      if (paused) reset();
      schedule();
    },
    stop() {
      cancelScheduledWork();
      observer?.disconnect();
      resizeObserver.disconnect();
      heatmap.removeEventListener('pointerenter', onEnter);
      heatmap.removeEventListener('pointerleave', onLeave);
      document.removeEventListener('visibilitychange', schedule);
      reducedMotion.removeEventListener('change', onMotionChange);
      reset();
      layer.replaceChildren();
    },
  };
}
