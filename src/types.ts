export interface TrackInfo { n: string; a: number; al: number; uri: string }
export interface AlbumInfo { n: string; a: number }
export interface EpisodeInfo { n: string; s: number }

/** Columnar, transferable dataset. One row = one stream, sorted by start time. */
export interface Dataset {
  n: number;
  ts: Float64Array;   // start time, ms epoch (UTC)
  ms: Uint32Array;    // ms played
  tr: Int32Array;     // track idx or -1
  ar: Int32Array;     // artist idx or -1
  al: Int32Array;     // album idx or -1
  ep: Int32Array;     // episode idx or -1
  sh: Int32Array;     // show idx or -1
  kind: Uint8Array;   // 0 music, 1 podcast, 2 audiobook
  pf: Uint16Array;    // platform group idx
  cc: Uint16Array;    // country idx
  rs: Uint8Array;     // reason_start idx
  re: Uint8Array;     // reason_end idx
  fl: Uint8Array;     // bit0 skipped, bit1 shuffle, bit2 offline, bit3 incognito
  // local-time derived
  hour: Uint8Array;
  dow: Uint8Array;    // 0 = Monday
  day: Int32Array;    // local day number (days since 1970-01-01 in local calendar)
  mon: Int32Array;    // year*12 + month(0..11)
  tracks: TrackInfo[];
  artists: string[];
  albums: AlbumInfo[];
  shows: string[];
  episodes: EpisodeInfo[];
  platforms: string[];
  countries: string[];
  reasons: string[];
  extended: boolean;
  source: string;
  files: number;
}

export const F_SKIP = 1, F_SHUFFLE = 2, F_OFFLINE = 4, F_INCOGNITO = 8;

export type WorkerIn =
  | { type: 'parse'; files: { name: string; buf: ArrayBuffer }[] }
  | { type: 'demo' };
export type WorkerOut =
  | { type: 'progress'; pct: number; msg: string }
  | { type: 'done'; data: Dataset }
  | { type: 'error'; msg: string };
