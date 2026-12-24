// Picture icons cut from one generated sheet (scripts/cut-icons.py), plus two plain control marks.
const mark = (body) => `<svg viewBox="0 0 48 48" fill="currentColor" aria-hidden="true">${body}</svg>`;
export const icon = (name) => (name === 'stop' ? mark('<rect x="14" y="14" width="20" height="20" rx="5"/>') : name === 'dots' ? mark('<circle cx="12" cy="24" r="4.500"/><circle cx="24" cy="24" r="4.500"/><circle cx="36" cy="24" r="4.500"/>') : `<img src="icons/${name}.webp" alt="" draggable="false">`);
