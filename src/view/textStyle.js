/**
 * Sets a text's string, size (px) and color only where they changed: each change redraws the text's
 * canvas, which adds up when done every frame on a phone (SA-15).
 * @param {Phaser.GameObjects.Text} text
 * @param {{text?: string, size?: number, color?: string}} style
 */
export function restyle(text, { text: string, size, color }) {
  if (string !== undefined && text.text !== string) text.setText(string);
  if (size !== undefined && parseFloat(String(text.style.fontSize)) !== size) text.setFontSize(size);
  if (color !== undefined && text.style.color !== color) text.setColor(color);
  return text;
}
