export const preset = {
  "id": "p49",
  "kind": "pixel",
  "baseScale": 100,
  "name": "Widmo błyskawicy",
  "order": 8,
  "art": true,
  "live": 8,
  "dark": "#13194a",
  "alt": "#303fcc",
  "metal": "#4a76ff",
  "c": "#50e4ff",
  "light": "#e4ffff"
};
export const scenery = {"ground": "authored", "motif": "bolt", "motion": "strike", "tint": "#13194a", "accent": "#4a76ff"};
export function draw(z, pass, kit) { return kit.direct(z, pass); }
