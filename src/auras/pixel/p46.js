export const preset = {
  "id": "p46",
  "kind": "pixel",
  "baseScale": 100,
  "name": "Pięści Tytana",
  "order": 5,
  "art": true,
  "live": 5,
  "dark": "#351f2a",
  "alt": "#6e3d25",
  "metal": "#e87817",
  "c": "#ffc446",
  "light": "#fff4ad"
};
export const scenery = {"ground": "authored", "motif": "cog", "motion": "orbit", "tint": "#351f2a", "accent": "#e87817"};
export function draw(z, pass, kit) { return kit.direct(z, pass); }
