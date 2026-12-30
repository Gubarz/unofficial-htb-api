// Inline SVG icons follow the current foreground color in both themes.
const paths = {
  back: "M20 12H4m7-7-7 7 7 7",
  system: "M4 4h16q2 0 2 2v9q0 2-2 2H4q-2 0-2-2V6q0-2 2-2ZM12 17v4M8 21h8",
  light:
    "M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5 19 19M19 5l-1.5 1.5M6.5 17.5 5 19M17 12a5 5 0 1 1-10 0 5 5 0 0 1 10 0Z",
  dark: "M20.8 13.1A9 9 0 0 1 10.9 3.2a9 9 0 1 0 9.9 9.9Z",
  search: "M20.5 20.5 16 16 M18 10.75a7.25 7.25 0 1 1-14.5 0 7.25 7.25 0 0 1 14.5 0Z",
  copy: "M9 8h10a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2V10a2 2 0 0 1 2-2Z M16 5V4a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v10a2 2 0 0 0 1 2",
  check: "m4 13 5 5L20 6",
  chevron: "m6 9 6 6 6-6",
  external: "M6 18 18 6M7 6h11v11",
  code: "m7 7-5 5 5 5m10-10 5 5-5 5M14 4l-4 16",
  list: "M9 6h12M9 12h12M9 18h12M3 6h1M3 12h1M3 18h1",
  download: "M12 3v12m-5-5 5 5 5-5M4 15v4a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-4",
  key: "M14 15a6 6 0 1 0-5-5L3 16v5h5v-3h3v-2l1-1zM16 8h.01",
  Machines: "M4 4h16a1 1 0 0 1 1 1v11H3V5a1 1 0 0 1 1-1ZM12 16v4M8 20h8",
  Challenges: "M5 21V4m0 1q4-3 8-1t7 0v10q-3 2-7 0t-8 1",
  Sherlocks: "M16 16l5 5M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 0 1 15 0ZM7 11a4 4 0 0 1 4-4",
  Connection: "M9 6h6M12 6v6M6 15v-3h12v3M9 3h6v6H9zM3 15h6v6H3zM15 15h6v6h-6z",
  User: "M16 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0ZM5 21v-2a5 5 0 0 1 5-5h4a5 5 0 0 1 5 5v2",
  VM: "M3 3h18v7H3zM3 14h18v7H3zM6 6.5h1m-1 11h1",
  Season: "M4 5h16v15H4zM4 10h16M8 3v4m8-4v4",
  Badges: "M17 9a5 5 0 1 1-10 0 5 5 0 0 1 10 0ZM8 13l-1 8 5-3 5 3-1-8",
  Containers: "m12 2 9 5v10l-9 5-9-5V7zm0 20V12l9-5m-18 0 9 5",
  Fortresses: "M4 21V5h3v4h3V5h4v4h3V5h3v16h-6v-5h-4v5z",
  Home: "M3 11l9-8 9 8m-16-1v11h5v-6h4v6h5V10",
  Platform: "M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z",
  Prolabs: "M9 3h6M10 3v7L4 20h16l-6-10V3M8 14h8",
  PwnBox: "M3 5h18v14H3zM7 9l3 3-3 3m6 0h4",
  Ranking: "M4 20V10h5v10m0-16h6v16m0-7h5v7M3 20h18",
  Review: "M3 4h18v13H9l-6 4zM8 9h8m-8 4h4",
  Tags: "M3 3h9l9 9-9 9-9-9zM8 8h.1",
  Team: "M14 8a3.5 3.5 0 1 1-7 0 3.5 3.5 0 1 1 7 0ZM3 20v-1a5 5 0 0 1 5-5h5a5 5 0 0 1 5 5v1m3 0a7 7 0 0 0-3-6m-1-9a3.5 3.5 0 0 1 0 6",
  Tracks: "M5 17 17 5M9 17a4 4 0 1 1-8 0 4 4 0 1 1 8 0Zm14-12a4 4 0 1 1-8 0 4 4 0 1 1 8 0Z",
  Universities: "m2 9 10-5 10 5-10 5zM6 12v5q6 5 12 0v-5M22 9v7",
  other: "M3 7l9-4 9 4-9 4zM3 12l9 4 9-4M3 17l9 4 9-4",
};

export function icon(name) {
  if (name === "github")
    return '<svg class="ico" aria-hidden="true" viewBox="0 0 24 24" fill="currentColor"><path d="M12 .7a11.6 11.6 0 0 0-3.67 22.6c.58.1.79-.25.79-.56v-2.17c-3.23.7-3.91-1.37-3.91-1.37-.53-1.35-1.29-1.71-1.29-1.71-1.05-.72.08-.71.08-.71 1.16.08 1.77 1.2 1.77 1.2 1.04 1.76 2.71 1.25 3.38.95.11-.75.41-1.26.74-1.55-2.57-.29-5.28-1.29-5.28-5.73 0-1.26.45-2.3 1.2-3.11-.12-.29-.52-1.47.11-3.07 0 0 .98-.31 3.2 1.19a11.1 11.1 0 0 1 5.79 0c2.22-1.5 3.19-1.19 3.19-1.19.64 1.6.24 2.78.12 3.07a4.49 4.49 0 0 1 1.19 3.11c0 4.45-2.71 5.43-5.3 5.72.42.36.79 1.06.79 2.15v3.22c0 .31.21.67.8.56A11.6 11.6 0 0 0 12 .7Z"/></svg>';
  const path = Object.hasOwn(paths, name) ? paths[name] : (paths[name.replace(/s$/, "")] ?? paths.other);
  return `<svg class="ico" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${path}"/></svg>`;
}
