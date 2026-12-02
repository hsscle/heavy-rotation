// Spotify iFrame API wrapper: one embedded controller, plays a track and jumps towards the chorus.
let api: any = null; let ctrl: any = null; let host: HTMLElement | null = null; let pending: string | null = null;
let loading: Promise<any> | null = null; let jumped = ''; let current = '';
function loadApi() {
  if (api) return Promise.resolve(api);
  if (loading) return loading;
  loading = new Promise((res) => {
    (window as any).onSpotifyIframeApiReady = (A: any) => { api = A; res(A); };
    const s = document.createElement('script'); s.src = 'https://open.spotify.com/embed/iframe-api/v1'; s.async = true; s.onerror = () => res(null); document.head.appendChild(s);
    setTimeout(() => res(null), 8000);
  });
  return loading;
}
export const player = {
  muted: false,
  attach(el: HTMLElement) { host = el; ctrl = null; el.innerHTML = '<div id="spf"></div>'; },
  async play(uri: string) {
    if (!uri || uri.startsWith('demo') || !host) return;
    const full = 'spotify:track:' + uri; current = full; jumped = '';
    if (this.muted) { pending = full; return; }
    const A = await loadApi(); if (!A || !host) { host?.classList.add('noapi'); return; }
    if (!ctrl) {
      const target = host.querySelector('#spf') as HTMLElement; if (!target) return;
      A.createController(target, { uri: full, width: '100%', height: 80 }, (c: any) => {
        ctrl = c;
        c.addListener('ready', () => { if (!this.muted) c.play(); });
        c.addListener('playback_update', (e: any) => {
          const { duration, position, isPaused } = e.data || {};
          // full track (logged in) → skip ~a third in, where the hook/chorus usually is; 30s previews start as they are
          if (!isPaused && duration > 70000 && position < 15000 && jumped !== current) { jumped = current; c.seek(Math.round(duration * 0.32 / 1000)); }
        });
      });
      host.classList.add('on');
    } else { ctrl.loadUri(full); setTimeout(() => ctrl?.play(), 250); }
  },
  toggleMute() { this.muted = !this.muted; if (this.muted) ctrl?.pause?.(); else if (ctrl) ctrl.resume?.() ?? ctrl.play(); else if (pending) this.play(pending.replace('spotify:track:', '')); },
  stop() { try { ctrl?.pause?.(); ctrl?.destroy?.(); } catch { /* */ } ctrl = null; host = null; },
};
