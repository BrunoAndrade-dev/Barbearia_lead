import { CORTES, FOTOS } from './cortes';
import { Passos } from './passos';

const ULTIMO = CORTES.length - 1;
export const TRECHO = 1.1; // alturas de tela por corte
const TOPO = 68; // faixa do topo no celular, igual a --topo no CSS
const FRAG = `precision highp float;varying vec2 v;uniform sampler2D t;uniform float yaw,pitch,blur;
float b(vec2 p,vec2 c,vec2 r){vec2 q=(p-c)/r;return max(0.,1.-dot(q,q));}
float z(vec2 p){float h=.150*sqrt(b(p,vec2(.499,.375),vec2(.185,.285))+.02);h+=.036*b(p,vec2(.499,.435),vec2(.050,.075));h+=.012*b(p,vec2(.499,.515),vec2(.10,.06));
float body=.045*b(p,vec2(.5,.95),vec2(.62,.42));return mix(h-.03,body,smoothstep(.58,.68,p.y));}
vec4 s(vec2 p){float k=mix(1.,.38,smoothstep(.55,.80,p.y));float a=yaw*k,c=cos(a),n=sin(a);vec2 q=p;for(int i=0;i<5;i++){float d=z(q);q=vec2(.499+((p.x-.499)-n*d)/c,p.y-sin(pitch)*d*k);}
if(q.x<0.||q.x>1.||q.y<0.||q.y>1.)return vec4(0.);vec4 o=texture2D(t,q);float l=1.+n*(q.x-.499)*1.3;return vec4(o.rgb*l,o.a);}
void main(){if(blur<.002){gl_FragColor=s(v);return;}vec4 o=vec4(0.);for(int i=0;i<18;i++)o+=s(v+vec2((float(i)/17.-.5)*blur,0.));gl_FragColor=o/18.;}`;

type Elementos = { palco: HTMLElement; bg: HTMLCanvasElement; char: HTMLCanvasElement; fg: HTMLCanvasElement; texto: HTMLElement };
type Fio = { x: number; y: number; z: number; a: number; s: number };

/** Anima a abertura conforme a rolagem da página. */
export class Palco {
  private P = 0; private corte = 0; private barba = 0; private barbaAlvo = 0; private swap = -9999;
  private img: (WebGLTexture | null)[] = []; private set: string[] = []; private bits: Fio[] = [];
  private gl: WebGLRenderingContext | null = null; private u: Record<string, WebGLUniformLocation | null> = {};
  private flat = false; private fim = false; private bgNow = 'inicial'; private last: string | null = null;
  private passos: Passos; private t0 = 0; private raf = 0; private mq = window.matchMedia('(prefers-reduced-motion: reduce)');

  constructor(private el: Elementos, private aoTrocar: (corte: number) => void, aoPronto: () => void) {
    this.passos = new Passos(el.palco, ULTIMO, TRECHO);
    const set = FOTOS.map((f) => `/img/${f}${window.innerWidth < 700 ? '-m' : ''}.webp`);
    this.set = set; this.initGL();
    const load = async (i: number): Promise<void> => {
      if (i >= set.length || this.fim) return;
      const m = new Image();
      if (!await new Promise<boolean>((ok) => { m.onload = () => ok(true); m.onerror = () => ok(false); m.src = set[i]; })) { if (!i) aoPronto(); load(i + 1); return; }
      if (this.gl && !this.flat) {
        try { this.img[i] = this.tex(m); } catch (e) {
          try { this.img[i] = this.tex(await createImageBitmap(await (await fetch(set[i])).blob())); } catch (e2) { this.flat = true; }
        }
      }
      if (!this.gl || this.flat) this.img[i] = null;
      this.last = null; if (!i) requestAnimationFrame(aoPronto); load(i + 1);
    };
    load(0);
    this.bits = Array.from({ length: window.innerWidth < 700 ? 60 : 120 }, () => ({ x: Math.random(), y: Math.random(), z: .3 + Math.random() * .9, a: Math.random() * 6.3, s: Math.random() - .5 }));
    this.t0 = performance.now();
    const loop = (t: number) => { this.raf = requestAnimationFrame(loop); this.draw(t); };
    this.raf = requestAnimationFrame(loop);
  }

  destruir() { this.fim = true; this.passos.destruir(); cancelAnimationFrame(this.raf); }
  ir(corte: number) { this.passos.ir(corte); }
  trocarBarba(i: number) { if (i !== this.barbaAlvo) { this.barbaAlvo = i; this.swap = performance.now(); } }

  private initGL() {
    const g = this.el.char.getContext('webgl', { premultipliedAlpha: true, alpha: true });
    if (!g) return;
    const sh = (k: number, src: string) => { const x = g.createShader(k)!; g.shaderSource(x, src); g.compileShader(x); return x; }, p = g.createProgram();
    g.attachShader(p, sh(g.VERTEX_SHADER, 'attribute vec2 p;varying vec2 v;void main(){v=vec2(p.x,1.-p.y);gl_Position=vec4(p*2.-1.,0.,1.);}'));
    g.attachShader(p, sh(g.FRAGMENT_SHADER, FRAG)); g.linkProgram(p);
    if (!g.getProgramParameter(p, g.LINK_STATUS)) { console.error(g.getProgramInfoLog(p)); return; }
    g.useProgram(p); g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ARRAY_BUFFER, new Float32Array([0, 0, 2, 0, 0, 2]), g.STATIC_DRAW);
    const l = g.getAttribLocation(p, 'p'); g.enableVertexAttribArray(l); g.vertexAttribPointer(l, 2, g.FLOAT, false, 0, 0);
    this.gl = g; ['yaw', 'pitch', 'blur'].forEach((n) => { this.u[n] = g.getUniformLocation(p, n); });
  }
  private tex(m: TexImageSource) {
    const g = this.gl!, x = g.createTexture(); g.bindTexture(g.TEXTURE_2D, x); g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, m);
    ([[g.TEXTURE_MIN_FILTER, g.LINEAR], [g.TEXTURE_MAG_FILTER, g.LINEAR], [g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE], [g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE]] as const).forEach(([k, val]) => g.texParameteri(g.TEXTURE_2D, k, val));
    return x;
  }
  private fit(c: HTMLCanvasElement): [number, number, number] {
    const r = Math.min(window.devicePixelRatio || 1, 1.5), w = Math.round(c.clientWidth * r), h = Math.round(c.clientHeight * r);
    if (c.width !== w || c.height !== h) { c.width = w; c.height = h; this.last = null; }
    return [w, h, r];
  }
  private draw(t: number) {
    const { palco: stage, bg, char: cc, fg, texto } = this.el, rolagem = window.scrollY;
    const vh = stage.clientHeight, goal = Math.min(ULTIMO, Math.max(0, rolagem / (vh * TRECHO))), still = this.mq.matches;
    if (rolagem > vh * (ULTIMO * TRECHO + 1.4)) return;
    const v = still ? 0 : goal - this.P;
    const gap = Math.max(0, t - this.t0) / 16.7, dt = Math.min(3, gap); this.t0 = t;
    this.P = still || Math.abs(v) < .0005 ? goal : this.P + v * (1 - Math.pow(.87, Math.min(60, gap)));
    if (this.barba !== this.barbaAlvo && (still || t - this.swap > 240)) this.barba = this.barbaAlvo;
    const key = this.P + '|' + this.barba + '|' + this.img.length + '|' + stage.clientWidth;
    if (still && key === this.last) return;
    const p = this.P + .5, i = Math.min(ULTIMO, Math.floor(p)), f = p - i;
    const edge = i === 0 && f < .5 ? 1 : i === ULTIMO && f > .5 ? 1 : Math.min(f, 1 - f);
    const roll = Math.pow(Math.max(0, 1 - edge / .2), 1.4);
    const wind = Math.max(roll, still || i !== ULTIMO ? 0 : Math.max(0, 1 - Math.abs(t - this.swap - 240) / 320) * .8);
    if (i !== this.corte) { this.corte = i; this.aoTrocar(i); }
    const near = f < .5 ? Math.max(0, i - 1) : Math.min(ULTIMO, i + 1), mixk = Math.max(0, .5 - Math.min(f, 1 - f) / .4);
    const lerp = (a: number[], b: number[]) => a.map((q, n) => Math.round(q + (b[n] - q) * mixk));
    const col = lerp(CORTES[i].rgb, CORTES[near].rgb), rgb = lerp(CORTES[i].d, CORTES[near].d).join(',');
    document.documentElement.style.setProperty('--c', 'rgb(' + col.join(',') + ')');
    texto.style.opacity = String(1 - roll);
    // palavra gigante
    stage.querySelectorAll<HTMLElement>('[data-word]').forEach((el, n) => {
      const d = n - this.P, a = Math.abs(d), k = Math.max(0, a - .28) / .42;
      if (a > .75) { el.style.opacity = '0'; return; }
      el.style.opacity = String(Math.max(0, 1 - k * .7));
      el.style.transform = 'translateX(' + (d * 10 + Math.sign(d) * 125 * Math.pow(k, 1.5)) + 'vw) skewX(' + (-Math.sign(d) * Math.min(k, 1) * 14) + 'deg)';
    });
    // fundo
    const [w, h, r] = this.fit(bg), b = bg.getContext('2d')!;
    b.fillStyle = '#fff'; b.fillRect(0, 0, w, h);
    const tall = w < h, baixo = !tall && vh < 560 ? 56 * r : 0, R = tall ? w * .47 : Math.min(w * .36, (h - baixo) * .47);
    const cy = tall ? Math.max(h * .36, TOPO * r + R * 1.06) : baixo ? baixo + R * 1.06 : h * .47, tt = still ? 0 : t;
    b.beginPath();
    for (let n = 0; n < 90; n++) {
      const a = n / 90 * Math.PI * 2, m = R * (1 + .06 * Math.sin(a * 3 + this.P * 2.6 + tt / 2600) + .05 * Math.sin(a * 2 - this.P * 3.4 + tt / 3400));
      b.lineTo(w / 2 + Math.cos(a) * m * (1 + wind * .8), cy + Math.sin(a) * m * (1 - wind * .3));
    }
    b.closePath(); b.fillStyle = 'rgb(' + col.join(',') + ')'; b.fill();
    // personagem
    const pic = i === ULTIMO ? ULTIMO + this.barba : i;
    const im = this.img[pic], gl = this.gl;
    if (im && gl && !this.flat) {
      if (this.bgNow) { this.bgNow = ''; cc.style.background = 'none'; }
      const [cw, ch] = this.fit(cc), turn = (i % 2 ? .5 - f : f - .5) * 2, sway = still ? 0 : Math.sin(t / 1700) * .035;
      gl.viewport(0, 0, cw, ch); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.bindTexture(gl.TEXTURE_2D, im);
      gl.uniform1f(this.u.yaw, turn * .40 + sway); gl.uniform1f(this.u.pitch, still ? 0 : Math.sin(t / 2300) * .03 - wind * .10);
      gl.uniform1f(this.u.blur, still ? 0 : wind * .24);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    } else {
      const fundo = 'url("' + this.set[pic] + '") center / 100% 100% no-repeat';
      if (this.bgNow !== fundo) { this.bgNow = fundo; cc.style.background = fundo; if (gl) { gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); } }
    }
    // fios de cabelo e ventania
    this.fit(fg); const q = fg.getContext('2d')!; q.clearRect(0, 0, w, h); q.lineCap = 'round';
    const push = still ? 0 : wind * .05 + Math.min(.05, Math.abs(v) * .05);
    this.bits.forEach((o, n) => {
      if (!still) { o.x -= (o.z * .0004 + push * o.z) * dt * (n % 9 ? 1 : 1.5); o.y += (.0007 * o.z + Math.sin(t / 1400 + n) * .0003) * dt; o.a += o.s * .02 * dt; }
      if (o.x < -.3) { o.x += 1.5; o.y = Math.random(); } if (o.y > 1.05) o.y = -.05;
      const x = o.x * w, y = o.y * h, len = (5 + 8 * o.z) * r;
      if (wind > .04 && !still) {
        const L = len + wind * w * .30 * o.z, s = q.createLinearGradient(x, y, x + L, y);
        s.addColorStop(0, 'rgba(' + rgb + ',0)'); s.addColorStop(.3, 'rgba(' + rgb + ',' + (n % 4 ? .75 : .42) * o.z * (.3 + wind * .7) + ')'); s.addColorStop(1, 'rgba(' + rgb + ',0)');
        q.strokeStyle = s; q.lineCap = 'butt'; q.lineWidth = (1.5 + wind * (n % 4 === 0 ? 46 : 9) * o.z) * r;
        q.beginPath(); q.moveTo(x, y); q.quadraticCurveTo(x + L / 2, y - 14 * r * o.z, x + L, y); q.stroke();
      } else {
        q.strokeStyle = 'rgba(' + rgb + ',' + .75 * o.z + ')'; q.lineCap = 'round'; q.lineWidth = 1.7 * o.z * r;
        const dx = Math.cos(o.a) * len, dy = Math.sin(o.a) * len;
        q.beginPath(); q.moveTo(x - dx / 2, y - dy / 2); q.quadraticCurveTo(x + dy * .4, y - dx * .4, x + dx / 2, y + dy / 2); q.stroke();
      }
    });
    this.last = key;
  }
}
