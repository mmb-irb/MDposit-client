// Set the most suitable position for a tooltip
// Use the parent element to set the limits where this tooltip may be
// Use the tooltip element to get the size of the tooltip
// Use the reference position (e.g. mouse position) to place the tooltip
// The offset is the pixels of separation between the reference and the tooltip
// The idea is that the tooltip may be over/under and left/right of the reference position
// It depends on how close to each limit is the reference position
// The tooltip is then kept inside the parent and inside the window
// If it does not fit then its top left corner is kept visible,
// since this is where the text starts
// Returned coordinates are relative to the parent
export const setTooltipPosition = (parent, tooltip, reference, offset = 0) => {
  const limits = parent.getBoundingClientRect();
  const size = tooltip.getBoundingClientRect();
  const width = size.right - size.left;
  const height = size.bottom - size.top;
  let x = reference.x;
  // If it is more at the right side
  if (Math.abs(limits.left - x) > Math.abs(x - limits.right)) x -= offset + width;
  // If it is more at the left side
  else x += offset;
  let y = reference.y;
  // If it is more at the bottom side
  if (Math.abs(limits.top - y) > Math.abs(y - limits.bottom)) y -= offset + height;
  // If it is more at the top side
  else y += offset;
  // Keep the tooltip inside the visible part of the parent
  // Fix the right/bottom side first so the left/top side wins when it does not fit
  const right = Math.min(limits.right, window.innerWidth);
  const bottom = Math.min(limits.bottom, window.innerHeight);
  x = Math.max(Math.min(x, right - width), limits.left, 0);
  y = Math.max(Math.min(y, bottom - height), limits.top, 0);
  // After this, apply the parent offset
  return { x: x - limits.left, y: y - limits.top };
};
