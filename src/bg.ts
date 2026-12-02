// Living background: drifting smoke lit by a moving red-white "flashlight", film grain, vignette.
// Pointer position is shared with CSS (--lx/--ly) so the SVG tracery layer is revealed by the same light.
const FRAG = `
precision mediump float;
uniform vec2 r; uniform float t; uniform vec2 m; uniform float pulse; uniform float heat; uniform vec3 tint;
float h(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float n(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(h(i),h(i+vec2(1,0)),f.x), mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x), f.y); }
float fbm(vec2 p){ float v=0., a=.5; mat2 R=mat2(.8,.6,-.6,.8); for(int i=0;i<5;i++){ v+=a*n(p); p=R*p*2.03+3.1; a*=.5; } return v; }
void main(){
  vec2 uv=gl_FragCoord.xy/r; vec2 p=(gl_FragCoord.xy-.5*r)/r.y;
  vec2 mp=(m*r-.5*r)/r.y;
  float tt=t*.035;
  vec2 q=vec2(fbm(p*1.6+vec2(0.,tt)), fbm(p*1.6+vec2(5.2,-tt*1.3)));
  float smoke=fbm(p*2.2+q*1.8+vec2(tt*.6,-tt));
  smoke=smoke*smoke*1.6;
  float d=length(p-mp);
  float light=exp(-d*d*5.5)*(1.+pulse*.6);
  float halo=exp(-d*1.9)*.35;
  vec3 ink=vec3(.012,.010,.012);
  vec3 blood=tint*(.75+heat*.5);
  vec3 bone=vec3(.95,.88,.80);
  vec3 col=ink + smoke*(halo*blood*1.4 + light*mix(blood,bone,.35)*.9);
  col+= smoke*.035*tint;                    // ambient ember in the dark
  col+= exp(-d*d*60.)*.05*bone;                          // hot core
  float v=smoothstep(1.25,.25,length(uv-.5)*1.3); col*=v;
  float g=h(gl_FragCoord.xy+fract(t*7.)*100.)-.5; col+=g*.045;
  gl_FragColor=vec4(col,1.);
}`;
const VERT = `attribute vec2 a; void main(){ gl_Position=vec4(a,0.,1.); }`;

export const bg = { pulse: 0, heat: 0, tint: [0.55, 0.03, 0.05], cur: [0.55, 0.03, 0.05] };
/** Accent colour of the light — changes per section */
export function setTint(hex: string) { const n = parseInt(hex.slice(1), 16); bg.tint = [((n >> 16) & 255) / 255 * .62, ((n >> 8) & 255) / 255 * .62, (n & 255) / 255 * .62]; }

export function startBackground(canvas: HTMLCanvasElement) {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const gl = canvas.getContext('webgl', { antialias: false, alpha: false, powerPreference: 'low-power' }) as WebGLRenderingContext | null;
  const root = document.documentElement;
  let tx = 0.62, ty = 0.68, mx = tx, my = ty, lastMove = -1e9;
  const coarse = matchMedia('(pointer: coarse)').matches;
  addEventListener('pointermove', (e) => { tx = e.clientX / innerWidth; ty = 1 - e.clientY / innerHeight; lastMove = performance.now(); }, { passive: true });
  addEventListener('pointerdown', (e) => { tx = e.clientX / innerWidth; ty = 1 - e.clientY / innerHeight; lastMove = performance.now(); bg.pulse = 1; }, { passive: true });
  if (!gl) { canvas.style.background = 'radial-gradient(circle at 60% 30%, #2a0508, #050405 60%)'; return; }
  const sh = (type: number, src: string) => { const s = gl.createShader(type)!; gl.shaderSource(s, src); gl.compileShader(s); return s; };
  const pr = gl.createProgram()!; gl.attachShader(pr, sh(gl.VERTEX_SHADER, VERT)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FRAG)); gl.linkProgram(pr);
  if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) { canvas.style.background = '#050405'; return; }
  gl.useProgram(pr);
  const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const a = gl.getAttribLocation(pr, 'a'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
  const U = (n: string) => gl.getUniformLocation(pr, n);
  const uR = U('r'), uT = U('t'), uM = U('m'), uP = U('pulse'), uH = U('heat'), uC = U('tint');
  const scale = 0.5; // render at half resolution — it's smoke, nobody can tell
  const resize = () => { canvas.width = Math.max(2, Math.round(innerWidth * scale)); canvas.height = Math.max(2, Math.round(innerHeight * scale)); gl.viewport(0, 0, canvas.width, canvas.height); };
  resize(); addEventListener('resize', resize);
  const t0 = performance.now();
  let raf = 0;
  const frame = (now: number) => {
    const t = (now - t0) / 1000;
    if (now - lastMove > 2500 || coarse && now - lastMove > 1200) {
      // idle: the light wanders by itself like someone searching with a flashlight
      tx = 0.5 + 0.32 * Math.sin(t * 0.21) + 0.08 * Math.sin(t * 0.83);
      ty = 0.55 + 0.22 * Math.sin(t * 0.17 + 1.3) + 0.06 * Math.cos(t * 0.61);
    }
    mx += (tx - mx) * 0.06; my += (ty - my) * 0.06;
    bg.pulse *= 0.93;
    gl.uniform2f(uR, canvas.width, canvas.height); gl.uniform1f(uT, reduce ? 12 : t); gl.uniform2f(uM, mx, my);
    gl.uniform1f(uP, bg.pulse); gl.uniform1f(uH, bg.heat);
    for (let k = 0; k < 3; k++) bg.cur[k] += (bg.tint[k] - bg.cur[k]) * 0.04;
    gl.uniform3f(uC, bg.cur[0], bg.cur[1], bg.cur[2]);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    root.style.setProperty('--lx', (mx * 100).toFixed(2) + '%'); root.style.setProperty('--ly', ((1 - my) * 100).toFixed(2) + '%');
    if (!reduce) raf = requestAnimationFrame(frame);
  };
  raf = requestAnimationFrame(frame);
  document.addEventListener('visibilitychange', () => { if (document.hidden) cancelAnimationFrame(raf); else if (!reduce) raf = requestAnimationFrame(frame); });
}

/** Gothic tracery (rose window + lancet arches) drawn as hairlines; revealed only where the light falls. */
export function traceryLayer(): string {
  const rose: string[] = [];
  const cx = 600, cy = 360;
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2, x = cx + Math.cos(a) * 150, y = cy + Math.sin(a) * 150;
    rose.push(`<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="62"/>`);
    rose.push(`<line x1="${cx}" y1="${cy}" x2="${(cx + Math.cos(a) * 212).toFixed(1)}" y2="${(cy + Math.sin(a) * 212).toFixed(1)}"/>`);
  }
  const arches: string[] = [];
  for (let k = 0; k < 7; k++) {
    const x0 = -60 + k * 220, w = 180, top = 520 + (k % 2) * 40;
    arches.push(`<path d="M${x0} 1400 V${top} Q${x0} ${top - 150} ${x0 + w / 2} ${top - 230} Q${x0 + w} ${top - 150} ${x0 + w} ${top} V1400"/>`);
    arches.push(`<path d="M${x0 + 30} 1400 V${top + 30} Q${x0 + 30} ${top - 90} ${x0 + w / 2} ${top - 160} Q${x0 + w - 30} ${top - 90} ${x0 + w - 30} ${top + 30} V1400"/>`);
    arches.push(`<circle cx="${x0 + w / 2}" cy="${top - 60}" r="26"/>`);
  }
  return `<svg class="tracery" viewBox="0 0 1200 1400" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="1">
    <circle cx="${cx}" cy="${cy}" r="230"/><circle cx="${cx}" cy="${cy}" r="212"/><circle cx="${cx}" cy="${cy}" r="88"/><circle cx="${cx}" cy="${cy}" r="30"/>${rose.join('')}${arches.join('')}
    <path d="M0 980 H1200 M0 1000 H1200" stroke-dasharray="2 6"/></g></svg>`;
}
