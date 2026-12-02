// Deterministic synthetic listening history in Spotify "extended streaming history" format.
// All names are invented.
function rng(seed: number) {
  return () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const ADJ = ['Velvet', 'Paper', 'Neon', 'Quiet', 'Lunar', 'Copper', 'Static', 'Hollow', 'Golden', 'Electric', 'Midnight', 'Glass', 'Wild', 'Silent', 'Crimson', 'Northern', 'Polar', 'Cosmic', 'Feral', 'Lazy', 'Tidal', 'Amber', 'Faded', 'Plastic'];
const NOUN = ['Harbor', 'Owls', 'Tides', 'Engine', 'Garden', 'Echo', 'Comets', 'Rivers', 'Foxes', 'Atlas', 'Signal', 'Lanterns', 'Ghosts', 'Pilots', 'Season', 'Machines', 'Waves', 'Orchard', 'Satellites', 'Cats', 'Parade', 'Motel'];
const UA = ['Сірий Кіт', 'Ранкова Гавань', 'Тиха Вода', 'Літній Дощ', 'Нічна Зміна', 'Паперові Птахи', 'Сонячний Вітер', 'Дикі Яблука', 'Кава о Третій', 'Скляний Міст'];
const W1 = ['Lights', 'Fever', 'Blue', 'Runaway', 'Gravity', 'Sugar', 'Weekend', 'Northbound', 'Mirror', 'Heartbeat', 'Paradise', 'Static', 'Ocean', 'Fireworks', 'Afterglow', 'Satellite', 'Daydream', 'Highway', 'Lemonade', 'Wolves', 'Polaroid', 'Gold', 'Rain', 'Neon'];
const W2 = ['Again', 'Tonight', 'Forever', 'in June', 'Drive', 'Dance', 'Machine', 'Club', 'Avenue', 'Party', 'Song', 'Kids', 'Motel', 'Lovers', 'Mode', 'Hours', 'Remix', 'Bloom', 'Dreams', 'Glow'];
const UAT = ['Вогні', 'Додому', 'Без тебе', 'Літо', 'Тримай', 'Небо', 'Мандри', 'Зорі', 'Тиша', 'Весна', 'Сни', 'Танцюй'];

export function generateDemo(): any[] {
  const R = rng(20240607);
  const pick = <T,>(a: T[]) => a[Math.floor(R() * a.length)];
  const end = Date.UTC(2026, 10, 28, 22);
  const start = Date.UTC(2022, 0, 3);
  const days = Math.floor((end - start) / 86400000);
  const usedNames = new Set<string>();
  const artists: { name: string; w: number; c: number; wd: number; tracks: { name: string; w: number; dur: number; album: string; uri: string }[] }[] = [];
  let uriN = 1;
  for (let i = 0; i < 64; i++) {
    let name = '';
    do { name = i % 6 === 5 ? pick(UA) : (R() < 0.5 ? 'The ' : '') + pick(ADJ) + ' ' + pick(NOUN); } while (usedNames.has(name));
    usedNames.add(name);
    const nT = 4 + Math.floor(R() * 12);
    const albums = Array.from({ length: 1 + Math.floor(R() * 3) }, () => (i % 6 === 5 ? pick(UAT) : pick(W1) + ' ' + pick(W2)));
    const tracks = [];
    const tn = new Set<string>();
    for (let t = 0; t < nT; t++) {
      let n = '';
      do { n = i % 6 === 5 ? pick(UAT) + (R() < 0.4 ? ' ' + pick(UAT).toLowerCase() : '') : pick(W1) + (R() < 0.7 ? ' ' + pick(W2) : ''); } while (tn.has(n));
      tn.add(n);
      tracks.push({ name: n, w: 1 / Math.pow(t + 1, 0.9) * (0.5 + R()), dur: 140000 + Math.floor(R() * 140000), album: albums[Math.floor(R() * albums.length)], uri: 'demo' + (uriN++).toString(36).padStart(10, '0') });
    }
    artists.push({ name, w: 1 / Math.pow(i + 1, 0.75) * (0.4 + R()), c: R() * days, wd: 150 + R() * 900, tracks });
  }
  const shows = [
    { name: 'Наука на каві', eps: Array.from({ length: 90 }, (_, k) => `Випуск ${k + 1}: ${pick(UAT)} і ${pick(UAT).toLowerCase()}`) },
    { name: 'Late Night Talks', eps: Array.from({ length: 60 }, (_, k) => `#${k + 1} ${pick(W1)} ${pick(W2)}`) },
  ];
  const pfs = ['Android OS 13 API 33 (samsung, SM-S911B)', 'Android OS 13 API 33 (samsung, SM-S911B)', 'Android OS 13 API 33 (samsung, SM-S911B)', 'Windows 10 (10.0.19045; x64)', 'web_player windows 10;chrome 120.0', 'OS X 14.1.0 [arm 2]', 'Partner amazon_salmon Amazon;Echo_Dot;'];
  const out: any[] = [];
  const hourW = [3, 2, 1.2, .6, .3, .3, .8, 3, 6, 5, 4, 4, 5, 6, 6, 6, 7, 8, 7, 7, 8, 9, 7, 5];
  const hourSum = hourW.reduce((a, b) => a + b, 0);
  const pickHour = () => { let x = R() * hourSum; for (let h = 0; h < 24; h++) { x -= hourW[h]; if (x <= 0) return h; } return 20; };
  let obsessTrack: any = null, obsessLeft = 0;
  for (let d = 0; d < days; d++) {
    const dayTs = start + d * 86400000;
    const dow = new Date(dayTs).getUTCDay();
    const month = new Date(dayTs).getUTCMonth();
    if (R() < 0.06) continue;
    const growth = 0.7 + (d / days) * 0.7;
    const season = month === 11 || month === 0 ? 1.25 : month >= 5 && month <= 7 ? 0.85 : 1;
    let budget = (35 + R() * 140) * growth * season * (dow === 0 || dow === 6 ? 1.3 : 1) * 60000;
    if (R() < 0.03) budget *= 3.5;
    const country = (d > 400 && d < 414) || (d > 1100 && d < 1108) ? 'UA' : d > 800 && d < 805 ? 'DE' : 'PL';
    const weights = artists.map((a, i) => (i < 14 || d > a.c - a.wd * 0.8) ? a.w * Math.exp(-Math.pow((d - a.c) / a.wd, 2)) + a.w * 0.08 : 0);
    const wsum = weights.reduce((a, b) => a + b, 0);
    if (!obsessLeft && R() < 0.012) { const a = artists[Math.floor(R() * 12)]; obsessTrack = { a, t: a.tracks[0] }; obsessLeft = 1 + Math.floor(R() * 4); }
    while (budget > 0) {
      const h = pickHour();
      let t = dayTs + h * 3600000 + Math.floor(R() * 3600000) - 3600000; // UTC ~ local-1
      const sessionLen = 4 + Math.floor(R() * 25);
      const pf = pick(pfs);
      const shuffle = R() < 0.45;
      if (R() < 0.08) {
        const sh = shows[R() < 0.7 ? 0 : 1];
        const ms = 600000 + Math.floor(R() * 3000000);
        t += ms;
        out.push({ ts: new Date(t).toISOString().replace(/\.\d+Z$/, 'Z'), platform: pf, ms_played: ms, conn_country: country, master_metadata_track_name: null, master_metadata_album_artist_name: null, master_metadata_album_album_name: null, spotify_track_uri: null, episode_name: pick(sh.eps), episode_show_name: sh.name, spotify_episode_uri: 'spotify:episode:x', reason_start: 'clickrow', reason_end: R() < 0.6 ? 'endplay' : 'trackdone', shuffle: false, skipped: false, offline: false, offline_timestamp: null, incognito_mode: false });
        budget -= ms; continue;
      }
      for (let s = 0; s < sessionLen && budget > 0; s++) {
        let a, tr;
        if (obsessLeft && R() < 0.35) { a = obsessTrack.a; tr = obsessTrack.t; }
        else {
          let x = R() * wsum, ai = 0; for (; ai < artists.length - 1; ai++) { x -= weights[ai]; if (x <= 0) break; }
          a = artists[ai];
          const tsum = a.tracks.reduce((p, q) => p + q.w, 0); let y = R() * tsum; tr = a.tracks[a.tracks.length - 1];
          for (const q of a.tracks) { y -= q.w; if (y <= 0) { tr = q; break; } }
        }
        const skipP = shuffle ? 0.28 : 0.14;
        const skipped = R() < skipP;
        const ms = skipped ? 1500 + Math.floor(R() * 45000) : R() < 0.08 ? Math.floor(tr.dur * (0.3 + R() * 0.6)) : tr.dur;
        t += ms + Math.floor(R() * 3000);
        out.push({ ts: new Date(t).toISOString().replace(/\.\d+Z$/, 'Z'), platform: pf, ms_played: ms, conn_country: country, master_metadata_track_name: tr.name, master_metadata_album_artist_name: a.name, master_metadata_album_album_name: tr.album, spotify_track_uri: 'spotify:track:' + tr.uri, episode_name: null, episode_show_name: null, spotify_episode_uri: null, reason_start: s === 0 ? pick(['clickrow', 'playbtn', 'appload']) : 'trackdone', reason_end: skipped ? 'fwdbtn' : ms < tr.dur ? pick(['endplay', 'logout']) : 'trackdone', shuffle, skipped, offline: R() < 0.04, offline_timestamp: null, incognito_mode: R() < 0.01 });
        budget -= ms;
      }
    }
    if (obsessLeft && R() < 0.5) obsessLeft--;
  }
  return out;
}
