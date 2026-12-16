import { setTooltipPosition } from '.';

// Fake an element with a given bounding rectangle
const element = (left, top, width, height) => ({
  getBoundingClientRect: () => ({
    left, top, right: left + width, bottom: top + height,
  }),
});

describe('setTooltipPosition', () => {
  beforeEach(() => {
    window.innerWidth = 1000;
    window.innerHeight = 800;
  });

  it('places the tooltip at the bottom right of the mouse near the top left corner', () => {
    const parent = element(100, 100, 400, 400);
    const tooltip = element(0, 0, 50, 30);
    expect(setTooltipPosition(parent, tooltip, { x: 150, y: 150 }, 3))
      .toEqual({ x: 53, y: 53 });
  });

  it('places the tooltip at the top left of the mouse near the bottom right corner', () => {
    const parent = element(100, 100, 400, 400);
    const tooltip = element(0, 0, 50, 30);
    expect(setTooltipPosition(parent, tooltip, { x: 450, y: 450 }, 3))
      .toEqual({ x: 297, y: 317 });
  });

  it('keeps a tooltip bigger than the room above and left of the mouse inside the window', () => {
    const parent = element(0, 0, 400, 400);
    const tooltip = element(0, 0, 300, 300);
    expect(setTooltipPosition(parent, tooltip, { x: 250, y: 250 }, 3))
      .toEqual({ x: 0, y: 0 });
  });

  it('keeps a tooltip bigger than the room above and left of the mouse inside the parent', () => {
    const parent = element(100, 100, 400, 400);
    const tooltip = element(0, 0, 300, 300);
    expect(setTooltipPosition(parent, tooltip, { x: 350, y: 350 }, 3))
      .toEqual({ x: 0, y: 0 });
  });

  it('keeps a tooltip inside the window when the parent is partially out of it', () => {
    const parent = element(-200, -200, 400, 400);
    const tooltip = element(0, 0, 100, 100);
    expect(setTooltipPosition(parent, tooltip, { x: 50, y: 50 }, 3))
      .toEqual({ x: 200, y: 200 });
  });

  it('keeps the top left corner visible when the tooltip does not fit in the window', () => {
    window.innerWidth = 200;
    window.innerHeight = 100;
    const parent = element(0, 0, 200, 100);
    const tooltip = element(0, 0, 300, 150);
    expect(setTooltipPosition(parent, tooltip, { x: 10, y: 10 }, 3))
      .toEqual({ x: 0, y: 0 });
  });
});
