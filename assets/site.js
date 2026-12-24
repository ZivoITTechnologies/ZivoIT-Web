/* ZIVO IT website — interactions. No third-party scripts; safe under a strict CSP (script-src 'self'). */
(function () {
  'use strict';
  var NAVY = '#063169', BLUE = '#03539A', SKY = '#04BECC';
  var mq = window.matchMedia('(prefers-reduced-motion: reduce)');

  /* Photoreal Earth (WebGL2): NASA Blue Marble day map, ocean glint, live cloud layer and a thin atmosphere.
     Draws only the sphere; flags and arcs stay on the 2D canvas above it. */
  class RealEarth {
    constructor(canvas, urls, onReady) {
      this.cv = canvas; this.ready = false; this.n = 0;
      const gl = this.gl = canvas.getContext('webgl2', { premultipliedAlpha: true, alpha: true, antialias: false });
      if (!gl) return;
      const vs = '#version 300 es\nin vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
      const fs = `#version 300 es
precision highp float;
uniform sampler2D uE,uW,uC,uT,uN;uniform vec2 uRes;uniform vec3 uCir;uniform float uRot,uTilt,uCl;out vec4 o;
const float PI=3.14159265,TAU=6.2831853;
void main(){
  vec2 f=vec2(gl_FragCoord.x,uRes.y-gl_FragCoord.y);vec2 q=(f-uCir.xy)/uCir.z;q.y=-q.y;
  float r=length(q),px=1.25/uCir.z;vec3 atm=vec3(.38,.62,1.);
  vec3 L=normalize(vec3(-.42,.48,.77));
  float side=clamp(dot(normalize(q+1e-5),normalize(L.xy))*.5+.5,0.,1.);
  float halo=r>1.?exp(-(r-1.)*30.)*(.32+.38*side)*(1.-smoothstep(1.,1.14,r)):.6;
  vec4 H=vec4(atm*halo,halo);
  if(r>1.+px){o=H;return;}
  float z=sqrt(max(0.,1.-r*r));vec3 n=vec3(q,z);
  float ct=cos(uTilt),st=sin(uTilt),yw=q.y*ct+z*st,zw=-q.y*st+z*ct;
  float lat=asin(clamp(yw,-1.,1.)),lon=atan(q.x,zw);
  float v=.5-lat/PI,u1=lon/TAU+.5,u2=fract(lon/TAU+1.);
  vec2 dx1=dFdx(vec2(u1,v)),dy1=dFdy(vec2(u1,v)),dx2=dFdx(vec2(u2,v)),dy2=dFdy(vec2(u2,v));
  vec2 dx=vec2(abs(dx1.x)<abs(dx2.x)?dx1.x:dx2.x,dx1.y),dy=vec2(abs(dy1.x)<abs(dy2.x)?dy1.x:dy2.x,dy1.y);
  vec2 uv=vec2(u1-uRot/TAU,v);
  vec3 day=textureGrad(uE,uv,dx,dy).rgb;day=pow(day,vec3(.9))*1.04;
  float w=textureGrad(uW,uv,dx,dy).r;
  /* terrain relief from the elevation map */
  vec2 e=vec2(1./2048.,1./1024.)*1.5;
  float hE=textureGrad(uT,uv+vec2(e.x,0.),dx,dy).r,hW=textureGrad(uT,uv-vec2(e.x,0.),dx,dy).r;
  float hN=textureGrad(uT,uv-vec2(0.,e.y),dx,dy).r,hS=textureGrad(uT,uv+vec2(0.,e.y),dx,dy).r;
  vec3 up=vec3(0.,ct,st),ea=normalize(cross(up,n)+1e-5),no=cross(n,ea);
  vec3 nb=normalize(n-(1.-w)*4.*((hE-hW)*ea+(hN-hS)*no));
  float nd=dot(n,L),ndb=dot(nb,L);
  float lit=.02+.98*smoothstep(-.16,.6,mix(nd,ndb,.85));
  /* clouds, with soft shadows on the surface below */
  float cl=textureGrad(uC,uv+vec2(uCl,0.),dx,dy).r;cl=smoothstep(.12,.95,cl)*.82*(1.-smoothstep(.9,.985,abs(yw)));
  float cs=textureGrad(uC,uv+vec2(uCl+.004,-.003),dx,dy).r;cs=smoothstep(.15,.95,cs)*(1.-smoothstep(.9,.985,abs(yw)));
  vec3 col=day*lit*(1.-.32*cs*(1.-cl));
  /* ocean: deeper tone and a small, sharp sun glint */
  col=mix(col,col*vec3(.82,.92,1.05),w*.6);
  vec3 h=normalize(L+vec3(0.,0.,1.));float hd=max(dot(n,h),0.);
  float sp=pow(hd,180.)*.55+pow(hd,28.)*.045;
  col+=vec3(1.,.95,.86)*sp*w*(1.-cl)*smoothstep(0.,.3,nd);
  /* city lights on the night side */
  vec3 ni=textureGrad(uN,uv,dx,dy).rgb;
  col+=pow(ni,vec3(1.6))*vec3(1.,.8,.52)*1.5*(1.-smoothstep(-.28,.12,nd))*(1.-cl*.85)*(1.-w);
  col=mix(col,vec3(.97,.98,1.)*(.04+.98*smoothstep(-.15,.5,nd)),cl);
  /* atmosphere: scattering towards the rim, stronger on the sunlit side */
  float fr=pow(1.-z,2.6);col=mix(col,atm*(.18+.9*lit),fr*(.35+.4*smoothstep(-.2,.6,nd)));
  col=col*(1.+col*.06)/(1.+col*.2);col=pow(col,vec3(.96));
  float a=1.-smoothstep(1.-px,1.+px,r);
  o=vec4(col,1.)*a+H*(1.-a);
}`;
      const sh = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(x)); return x; };
      try {
        const pr = this.pr = gl.createProgram();
        gl.attachShader(pr, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(pr);
        if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(pr));
      } catch (e) { this.gl = null; return; }
      const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
      const loc = gl.getAttribLocation(this.pr, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
      this.u = {}; ['uE', 'uW', 'uC', 'uT', 'uN', 'uRes', 'uCir', 'uRot', 'uTilt', 'uCl'].forEach((k) => { this.u[k] = gl.getUniformLocation(this.pr, k); });
      const big = gl.getParameter(gl.MAX_TEXTURE_SIZE) >= 4096 && Math.min(screen.width, screen.height) > 700;
      this.tex = [big ? urls.earth : (urls.earthSmall || urls.earth), urls.water, urls.clouds, urls.topo, urls.night].map((src, i) => this.load(src, i, onReady));
    }
    load(src, unit, onReady) {
      const gl = this.gl, t = gl.createTexture(), img = new Image();
      gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(unit === 1 ? [255, 255, 255, 255] : [0, 0, 0, 0]));
      img.decoding = 'async';
      img.onload = () => {
        gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t);
        gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
        gl.generateMipmap(gl.TEXTURE_2D);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        const an = gl.getExtension('EXT_texture_filter_anisotropic');
        if (an) gl.texParameterf(gl.TEXTURE_2D, an.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(8, gl.getParameter(an.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));
        if (unit === 0) { this.ready = true; if (onReady) onReady(); }
      };
      img.src = src;
      return t;
    }
    draw(W, H, cx, cy, R, rot, tilt, t) {
      const gl = this.gl; if (!gl || !this.ready) return false;
      if (this.cv.width !== W || this.cv.height !== H) { this.cv.width = W; this.cv.height = H; }
      gl.viewport(0, 0, W, H); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
      gl.useProgram(this.pr);
      this.tex.forEach((x, i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, x); });
      gl.uniform1i(this.u.uE, 0); gl.uniform1i(this.u.uW, 1); gl.uniform1i(this.u.uC, 2); gl.uniform1i(this.u.uT, 3); gl.uniform1i(this.u.uN, 4);
      gl.uniform2f(this.u.uRes, W, H); gl.uniform3f(this.u.uCir, cx, cy, R);
      gl.uniform1f(this.u.uRot, rot); gl.uniform1f(this.u.uTilt, tilt); gl.uniform1f(this.u.uCl, -t * 0.0025);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      return true;
    }
  }

  class Globe {
    constructor() {
      this.props = { navy: NAVY, blue: BLUE, sky: SKY };
      this.state = { focus: 'IN' };
      this.C = [
      { id: 'IN', name: 'India · HQ', lat: 17.4, lon: 78.5, s: 46 },
      { id: 'US', name: 'United States', lat: 39, lon: -98, s: 50 },
      { id: 'CA', name: 'Canada', lat: 57, lon: -106, s: 46 },
      { id: 'GB', name: 'United Kingdom', lat: 54, lon: -2, s: 70 },
      { id: 'DE', name: 'Germany', lat: 51, lon: 10, s: 34 },
      { id: 'CH', name: 'Switzerland', lat: 46.8, lon: 8.2, s: 140 },
      { id: 'SA', name: 'Saudi Arabia', lat: 24, lon: 45, s: 32 },
      { id: 'QA', name: 'Qatar', lat: 25.3, lon: 51.2, s: 84 },
      { id: 'AE', name: 'UAE', lat: 24, lon: 54, s: 54 },
      { id: 'SG', name: 'Singapore', lat: 1.35, lon: 103.8, s: 44 },
      { id: 'AU', name: 'Australia', lat: -25, lon: 134, s: 44 },
      { id: 'JP', name: 'Japan', lat: 36, lon: 138, s: 50 }
    ];
      this.tex = null; this.luts = {};
      this.gam = new Float32Array(256).map(function (_, i) { return 255 * Math.pow(i / 255, 0.72); });
    }


  earth(key, N, tilt, rot) {
    const T = this.tex;
    if (!T || N < 8) return null;
    let L = this.luts[key];
    if (!L || L.N !== N || L.tilt !== tilt) {
      const ct = Math.cos(tilt), st = Math.sin(tilt), n = N * N;
      const v = new Int32Array(n).fill(-1), u0 = new Float32Array(n), sh = new Float32Array(n);
      const ln = Math.hypot(-0.45, 0.5, 0.74);
      for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
        const x = (i + 0.5) / N * 2 - 1, y = 1 - (j + 0.5) / N * 2, rr = x * x + y * y;
        if (rr > 1) continue;
        const z = Math.sqrt(1 - rr), yw = y * ct + z * st, zw = -y * st + z * ct;
        const lat = Math.asin(Math.max(-1, Math.min(1, yw))), lon = Math.atan2(x, zw), k = j * N + i;
        v[k] = Math.min(T.h - 1, Math.floor((0.5 - lat / Math.PI) * T.h)) * T.w;
        u0[k] = (lon / (2 * Math.PI) + 0.5) * T.w;
        const d = Math.max(0, (-0.45 * x + 0.5 * y + 0.74 * z) / ln);
        sh[k] = (0.92 + 0.5 * d) * (0.82 + 0.18 * z);
      }
      const cv = document.createElement('canvas'); cv.width = N; cv.height = N;
      const cx = cv.getContext('2d');
      L = this.luts[key] = { N, tilt, v, u0, sh, cv, cx, img: cx.createImageData(N, N) };
    }
    const off = -rot / (2 * Math.PI) * T.w, d = L.img.data, td = T.d, W = T.w;
    for (let k = 0, n = N * N; k < n; k++) {
      const row = L.v[k], p = k * 4;
      if (row < 0) { d[p + 3] = 0; continue; }
      let uu = Math.floor(L.u0[k] + off) % W; if (uu < 0) uu += W;
      const q = (row + uu) * 4, s = L.sh[k];
      d[p] = this.gam[td[q]] * s; d[p + 1] = this.gam[td[q + 1]] * s; d[p + 2] = this.gam[td[q + 2]] * s + 6; d[p + 3] = 255;
    }
    L.cx.putImageData(L.img, 0, 0);
    return L.cv;
  }

  vec(lat, lon, rot, ct, st) {
    const D = Math.PI / 180, cl = Math.cos(lat * D), a = lon * D + rot;
    const x = cl * Math.sin(a), y = Math.sin(lat * D), z = cl * Math.cos(a);
    return [x, y * ct - z * st, y * st + z * ct];
  }

  drawGlobe(cv, rot, tilt, t, labels, scale) {
    const c = cv.getContext('2d'), W = cv.width, H = cv.height;
    if (!W) return;
    const navy = this.props.navy ?? '#063169', blue = this.props.blue ?? '#03539A', sky = this.props.sky ?? '#04BECC';
    c.clearRect(0, 0, W, H);
    const small = (cv.clientWidth || W) < 600, cx = W / 2, cy = H / 2 + H * 0.03, R = Math.min(W * (small ? 0.42 : 0.365) * scale, W * (small ? 0.47 : 0.45)), u = W / 700;
    const glowR = Math.max(0, Math.min(R * 1.28, W / 2 - H * 0.03 - 2));
    const ct = Math.cos(tilt), st = Math.sin(tilt);
    let g;
    if (!(labels && this.gl3 && this.gl3.draw(W, H, cx, cy, R, rot, tilt, t))) {
    g = c.createRadialGradient(cx, cy, R * 0.95, cx, cy, glowR);
    g.addColorStop(0, 'rgba(4,190,204,.32)'); g.addColorStop(0.5, 'rgba(4,190,204,.10)'); g.addColorStop(1, 'rgba(4,190,204,0)');
    c.fillStyle = g; c.beginPath(); c.arc(cx, cy, glowR, 0, 7); c.fill();
    const ec = this.earth(labels ? 'c' : 'h', Math.min(460, Math.round(2 * R)), tilt, rot);
    if (ec) {
      c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high';
      c.drawImage(ec, cx - R, cy - R, 2 * R, 2 * R);
    } else {
      g = c.createRadialGradient(cx - R * 0.35, cy - R * 0.4, R * 0.05, cx, cy, R);
      g.addColorStop(0, blue); g.addColorStop(1, navy);
      c.fillStyle = g; c.beginPath(); c.arc(cx, cy, R, 0, 7); c.fill();
    }
    g = c.createRadialGradient(cx, cy, R * 0.94, cx, cy, R * 1.07);
    g.addColorStop(0, 'rgba(140,210,255,0)'); g.addColorStop(0.45, 'rgba(140,210,255,.55)'); g.addColorStop(1, 'rgba(140,210,255,0)');
    c.fillStyle = g; c.beginPath(); c.arc(cx, cy, R * 1.07, 0, 7); c.fill();
    g = c.createRadialGradient(cx - R * 0.45, cy - R * 0.5, 0, cx - R * 0.45, cy - R * 0.5, R * 0.9);
    g.addColorStop(0, 'rgba(255,255,255,.16)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = g; c.beginPath(); c.arc(cx, cy, R, 0, 7); c.fill();
    }
    const hub = this.C[0], ha = this.raw(hub.lat, hub.lon);
    this.C.forEach((k, i) => {
      if (i === 0) return;
      const b = this.raw(k.lat, k.lon), om = Math.acos(Math.max(-1, Math.min(1, ha[0] * b[0] + ha[1] * b[1] + ha[2] * b[2])));
      const P = (f) => {
        const s1 = Math.sin((1 - f) * om) / Math.sin(om), s2 = Math.sin(f * om) / Math.sin(om), lift = 1 + 0.13 * om * Math.sin(Math.PI * f);
        const x = (s1 * ha[0] + s2 * b[0]) * lift, y = (s1 * ha[1] + s2 * b[1]) * lift, z = (s1 * ha[2] + s2 * b[2]) * lift;
        const cr = Math.cos(rot), sr = Math.sin(rot), X = x * cr + z * sr, Z = -x * sr + z * cr;
        return [X, y * ct - Z * st, y * st + Z * ct];
      };
      c.strokeStyle = sky + '99'; c.lineWidth = 1.3 * u; c.beginPath(); let on = false;
      for (let q = 0; q <= 40; q++) {
        const p = P(q / 40), vis = p[2] > 0 || p[0] * p[0] + p[1] * p[1] > 1;
        if (vis) { const X = cx + p[0] * R, Y = cy - p[1] * R; on ? c.lineTo(X, Y) : c.moveTo(X, Y); on = true; } else on = false;
      }
      c.stroke();
      const p = P((t * 0.22 + i * 0.13) % 1);
      if (p[2] > 0 || p[0] * p[0] + p[1] * p[1] > 1) { c.fillStyle = '#fff'; c.beginPath(); c.arc(cx + p[0] * R, cy - p[1] * R, 2.6 * u, 0, 7); c.fill(); }
    });
    const list = this.C.map((k, i) => ({ k, i, v: this.vec(k.lat, k.lon, rot, ct, st) })).filter((o) => o.v[2] > 0.08).sort((a, b) => (a.k.id === this.state.focus) - (b.k.id === this.state.focus) || a.v[2] - b.v[2]);
    for (const o of list) {
      const k = o.k, px = cx + o.v[0] * R, py = cy - o.v[1] * R, foc = labels && this.state.focus === k.id;
      const kk = (0.6 + 0.4 * o.v[2]) * (foc ? 1.35 : 1);
      const fw = 34 * u * kk, fh = fw * 0.64, L = k.s * u * kk * (W / 700 > 0 ? 1 : 1);
      const ph = (t * 0.8 + o.i * 0.27) % 1;
      c.strokeStyle = sky; c.globalAlpha = 1 - ph; c.lineWidth = 1.5 * u; c.beginPath(); c.arc(px, py, (3 + ph * 14) * u, 0, 7); c.stroke(); c.globalAlpha = 1;
      if (foc) {
        const pr = (t * 0.9) % 1;
        c.fillStyle = 'rgba(4,190,204,.28)'; c.beginPath(); c.arc(px, py, 13 * u, 0, 7); c.fill();
        c.strokeStyle = sky; c.lineWidth = 2.4 * u; c.globalAlpha = 1 - pr; c.beginPath(); c.arc(px, py, (12 + pr * 34) * u, 0, 7); c.stroke();
        c.globalAlpha = 0.9; c.strokeStyle = '#fff'; c.lineWidth = 2 * u; c.beginPath(); c.arc(px, py, 9 * u, 0, 7); c.stroke(); c.globalAlpha = 1;
      }
      c.fillStyle = '#fff'; c.beginPath(); c.arc(px, py, 3 * u, 0, 7); c.fill();
      c.strokeStyle = blue; c.lineWidth = 1.6 * u; c.beginPath(); c.moveTo(px, py); c.lineTo(px, py - L - fh); c.stroke();
      const fx = px, fy = py - L - fh;
      c.save(); c.beginPath(); c.rect(fx, fy, fw, fh); c.clip(); this.flag(c, k.id, fx, fy, fw, fh); c.restore();
      c.strokeStyle = 'rgba(6,49,105,.6)'; c.lineWidth = 0.8 * u; c.strokeRect(fx, fy, fw, fh);
      if (labels) {
        c.font = '600 ' + Math.round(12 * u * (foc ? 1.2 : 1)) + 'px Inter, sans-serif';
        const tw = c.measureText(k.name).width, flip = fx + fw + 10 * u + tw > W - 2 * u, tx = flip ? fx - 6 * u - tw : fx + fw + 6 * u;
        if (foc) { const bx = tx - 4 * u; c.fillStyle = 'rgba(255,255,255,.95)'; c.beginPath(); c.roundRect ? c.roundRect(bx, fy - 2 * u, tw + 10 * u, fh + 4 * u, 6 * u) : c.rect(bx, fy - 2 * u, tw + 10 * u, fh + 4 * u); c.fill(); }
        c.lineJoin = 'round'; c.lineWidth = 4 * u; c.strokeStyle = '#fff'; c.strokeText(k.name, tx, fy + fh * 0.72);
        c.fillStyle = navy; c.fillText(k.name, tx, fy + fh * 0.72);
      }
    }
  }

  raw(lat, lon) {
    const D = Math.PI / 180, cl = Math.cos(lat * D);
    return [cl * Math.sin(lon * D), Math.sin(lat * D), cl * Math.cos(lon * D)];
  }

  flag(c, id, x, y, w, h) {
    const R = (col, a, b, cw, ch) => { c.fillStyle = col; c.fillRect(x + a, y + b, cw, ch); };
    const O = (col, a, b, r) => { c.fillStyle = col; c.beginPath(); c.arc(x + a, y + b, r, 0, 7); c.fill(); };
    const L = (x1, y1, x2, y2) => { c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke(); };
    const uk = (X, Y, Wd, Hd) => {
      c.fillStyle = '#012169'; c.fillRect(X, Y, Wd, Hd);
      c.strokeStyle = '#fff'; c.lineWidth = Hd * 0.2; L(X, Y, X + Wd, Y + Hd); L(X + Wd, Y, X, Y + Hd);
      c.strokeStyle = '#c8102e'; c.lineWidth = Hd * 0.07; L(X, Y, X + Wd, Y + Hd); L(X + Wd, Y, X, Y + Hd);
      c.fillStyle = '#fff'; c.fillRect(X + Wd / 2 - Hd * 0.17, Y, Hd * 0.34, Hd); c.fillRect(X, Y + Hd * 0.33, Wd, Hd * 0.34);
      c.fillStyle = '#c8102e'; c.fillRect(X + Wd / 2 - Hd * 0.1, Y, Hd * 0.2, Hd); c.fillRect(X, Y + Hd * 0.4, Wd, Hd * 0.2);
    };
    if (id === 'US') {
      for (let i = 0; i < 13; i++) R(i % 2 ? '#fff' : '#b22234', 0, i * h / 13, w, h / 13 + 0.6);
      R('#3c3b6e', 0, 0, w * 0.42, h * 7 / 13);
      for (let r = 0; r < 4; r++) for (let q = 0; q < 5; q++) O('#fff', w * 0.42 * (q + 0.5) / 5, h * 7 / 13 * (r + 0.5) / 4, w / 70);
    } else if (id === 'GB') uk(x, y, w, h);
    else if (id === 'AU') {
      R('#012169', 0, 0, w, h); uk(x, y, w / 2, h / 2);
      O('#fff', w * 0.25, h * 0.75, h * 0.09); [[.75, .2], [.62, .48], [.75, .85], [.88, .42]].forEach((p) => O('#fff', w * p[0], h * p[1], h * 0.05));
    } else if (id === 'DE') { R('#000', 0, 0, w, h / 3 + 0.5); R('#dd0000', 0, h / 3, w, h / 3 + 0.5); R('#ffce00', 0, 2 * h / 3, w, h / 3); }
    else if (id === 'IN') {
      R('#ff9933', 0, 0, w, h / 3 + 0.5); R('#fff', 0, h / 3, w, h / 3 + 0.5); R('#138808', 0, 2 * h / 3, w, h / 3);
      c.strokeStyle = '#000080'; c.lineWidth = h * 0.03; c.beginPath(); c.arc(x + w / 2, y + h / 2, h * 0.12, 0, 7); c.stroke();
    } else if (id === 'JP') { R('#fff', 0, 0, w, h); O('#bc002d', w / 2, h / 2, h * 0.3); }
    else if (id === 'CH') { R('#da291c', 0, 0, w, h); R('#fff', w / 2 - h * 0.1, h * 0.2, h * 0.2, h * 0.6); R('#fff', w / 2 - h * 0.3, h * 0.4, h * 0.6, h * 0.2); }
    else if (id === 'CA') {
      R('#d80621', 0, 0, w, h); R('#fff', w / 4, 0, w / 2, h);
      c.fillStyle = '#d80621'; c.beginPath();
      for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? h * 0.13 : h * 0.3; c.lineTo(x + w / 2 + r * Math.cos(a), y + h * 0.52 + r * Math.sin(a)); }
      c.fill(); R('#d80621', w / 2 - h * 0.02, h * 0.6, h * 0.04, h * 0.25);
    } else if (id === 'AE') { R('#00732f', 0, 0, w, h / 3 + 0.5); R('#fff', 0, h / 3, w, h / 3 + 0.5); R('#000', 0, 2 * h / 3, w, h / 3); R('#ff0000', 0, 0, w * 0.26, h); }
    else if (id === 'SA') { R('#006c35', 0, 0, w, h); R('#fff', w * 0.25, h * 0.68, w * 0.5, h * 0.05); for (let i = 0; i < 5; i++) R('#fff', w * (0.24 + i * 0.11), h * 0.32, w * 0.07, h * 0.12); }
    else if (id === 'QA') {
      R('#fff', 0, 0, w, h); c.fillStyle = '#8a1538'; c.beginPath(); c.moveTo(x + w, y); c.lineTo(x + w, y + h);
      for (let k = 0; k <= 18; k++) c.lineTo(x + w * (k % 2 ? 0.42 : 0.3), y + h - k * h / 18);
      c.closePath(); c.fill();
    } else if (id === 'SG') {
      R('#ef3340', 0, 0, w, h / 2); R('#fff', 0, h / 2, w, h / 2);
      O('#fff', w * 0.2, h * 0.25, h * 0.16); O('#ef3340', w * 0.25, h * 0.25, h * 0.15);
      for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + i * 2 * Math.PI / 5; O('#fff', w * 0.33 + h * 0.08 * Math.cos(a), h * 0.25 + h * 0.08 * Math.sin(a), h * 0.025); }
    }
  }
  }

  var G = new Globe();

  /* ---------- 3D dashboard: lift cards on scroll ---------- */
  var dash = document.querySelector('.dashw');
  function onScroll() {
    var sy = window.scrollY || 0;
    if (dash) dash.style.setProperty('--lift', String(Math.min(1, sy / 500)));
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* ---------- Mobile menu ---------- */
  var mbtn = document.querySelector('.mbtn'), mnav = document.getElementById('mnav');
  if (mbtn && mnav) {
    mbtn.setAttribute('aria-controls', 'mnav');
    mbtn.setAttribute('aria-expanded', 'false');
    mbtn.addEventListener('click', function () {
      var open = mnav.hasAttribute('hidden');
      if (open) mnav.removeAttribute('hidden'); else mnav.setAttribute('hidden', '');
      mbtn.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
    mnav.addEventListener('click', function (e) {
      if (e.target.closest('a')) { mnav.setAttribute('hidden', ''); mbtn.setAttribute('aria-expanded', 'false'); }
    });
  }

  /* ---------- Global clients: globe + country buttons ---------- */
  var D = Math.PI / 180;
  var globe = document.querySelector('#clients canvas[role="img"]');
  var chips = Array.prototype.slice.call(document.querySelectorAll('#clients button.chip'));
  var clientRot = -60 * D, target = null, until = 0, zoom = 1.04, tiltRaw = 0.3, tiltTarget = 0.3, t0 = performance.now(), last = t0, raf = 0, visible = true;

  function setChip(id) {
    chips.forEach(function (b, j) {
      var on = G.C[j] && G.C[j].id === id;
      b.style.background = on ? BLUE : '#fff';
      b.style.color = on ? '#fff' : NAVY;
      b.style.borderColor = on ? BLUE : 'rgba(6,49,105,.16)';
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
  }
  chips.forEach(function (b, i) {
    var k = G.C[i]; if (!k) return;
    var fc = b.querySelector('canvas');
    if (fc) G.flag(fc.getContext('2d'), k.id, 0, 0, 56, 38);
    var pick = function () {
      target = -k.lon * D; tiltTarget = Math.max(-0.6, Math.min(0.95, k.lat * D * 0.85)); until = performance.now() + (matchMedia('(hover: none)').matches ? 4000 : 7000);
      if (G.state.focus === k.id) return;
      G.state.focus = k.id; setChip(k.id);
      if (mq.matches) frame(performance.now());
    };
    b.addEventListener('click', pick);
    b.addEventListener('mouseenter', pick);
    b.addEventListener('focus', pick);
  });
  /* Leaving the country buttons releases the globe at once (no 7s hold) */
  if (chips.length) {
    var grid = chips[0].parentNode;
    var release = function () { until = 0; if (mq.matches) frame(performance.now()); };
    grid.addEventListener('pointerleave', function (e) { if (e.pointerType === 'mouse') release(); });
    grid.addEventListener('focusout', function (e) { if (!grid.contains(e.relatedTarget)) release(); });
    /* Phones and tablets have no cursor: a tap anywhere outside the country buttons zooms back out at once */
    document.addEventListener('pointerdown', function (e) { if (until && !grid.contains(e.target)) release(); }, { passive: true });
  }
  setChip('IN');

  function size() {
    if (!globe) return;
    var dpr = Math.min(2, window.devicePixelRatio || 1), r = globe.getBoundingClientRect();
    if (r.width > 0) { globe.width = Math.round(r.width * dpr); globe.height = Math.round(r.width * dpr); }
  }
  function frame(now) {
    var moving = !mq.matches;
    var dt = Math.min(0.05, (now - last) / 1000); last = now;
    var t = moving ? (now - t0) / 1000 : 0;
    if (target !== null && (now < until || !moving)) {
      var d = target - clientRot; d = Math.atan2(Math.sin(d), Math.cos(d));
      clientRot += moving ? d * 0.06 : d;
    } else if (moving) clientRot += dt * 0.16;
    var act = target !== null && (now < until || !moving), zt = act ? 1.18 : 1.04, tt = act ? tiltTarget : 0.3;
    var ek = act ? 0.07 : 0.22;
    zoom += moving ? (zt - zoom) * ek : zt - zoom;
    tiltRaw += moving ? (tt - tiltRaw) * ek : tt - tiltRaw;
    if (globe) G.drawGlobe(globe, clientRot, Math.round(tiltRaw * 40) / 40, t, true, zoom);
  }
  function loop(now) { frame(now); raf = (visible && !mq.matches) ? requestAnimationFrame(loop) : 0; }
  function start() { cancelAnimationFrame(raf); raf = 0; if (mq.matches || !visible) { frame(performance.now()); return; } raf = requestAnimationFrame(loop); }
  var glUrls = { earth: 'assets/earth-4k.jpg', earthSmall: 'assets/earth-2k.jpg', water: 'assets/earth-water.png', clouds: 'assets/clouds-2k.jpg', topo: 'assets/earth-topo.jpg', night: 'assets/earth-night.jpg' };
  function initGL() {
    if (G.gl3 !== undefined || !globe) return;
    var glc = document.createElement('canvas');
    glc.setAttribute('aria-hidden', 'true');
    glc.style.cssText = 'position:absolute;left:0;top:0;width:100%;aspect-ratio:1/1;display:block;pointer-events:none';
    globe.parentNode.insertBefore(glc, globe);
    globe.style.position = 'relative';
    G.gl3 = new RealEarth(glc, glUrls, function () { frame(performance.now()); });
    if (!G.gl3.gl) { G.gl3 = null; glc.remove(); img.src = 'assets/earth.jpg'; }
  }
  if (globe) {
    var img = new Image();
    img.decoding = 'async';
    img.onload = function () {
      var oc = document.createElement('canvas'); oc.width = img.naturalWidth; oc.height = img.naturalHeight;
      var ox = oc.getContext('2d'); ox.drawImage(img, 0, 0);
      G.tex = { w: oc.width, h: oc.height, d: ox.getImageData(0, 0, oc.width, oc.height).data };
      G.luts = {}; frame(performance.now());
    };
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (es) {
        visible = es[0].isIntersecting;
        if (visible) initGL();   /* lazy-load the Earth imagery */
        start();
      }, { rootMargin: '200px' }).observe(globe);
    } else { initGL(); }
    size(); start();
    window.addEventListener('resize', function () { size(); frame(performance.now()); });
    mq.addEventListener && mq.addEventListener('change', start);
  }

  /* ---------- Testimonials carousel ---------- */
  var tcar = document.querySelector('.tcar');
  if (tcar) {
    var cards = Array.prototype.slice.call(tcar.children);
    var dots = Array.prototype.slice.call(document.querySelectorAll('#testimonials button[aria-label^="Show testimonial"]'));
    var prev = document.querySelector('#testimonials button[aria-label="Previous testimonial"]');
    var next = document.querySelector('#testimonials button[aria-label="Next testimonial"]');
    var ti = 0, N = cards.length, timer = 0;
    var layout = function () {
      cards.forEach(function (el, i) {
        var d = ((i - ti) % N + N) % N, pos = d === 0 ? 0 : d === 1 ? 1 : d === N - 1 ? -1 : 2, back = pos === 2;
        el.style.transform = back ? 'translateX(-50%) translateZ(-420px) scale(.8)' : 'translateX(calc(-50% + ' + (pos * 62) + '%)) translateZ(' + (pos ? -220 : 0) + 'px) rotateY(' + (pos * -28) + 'deg)';
        el.style.opacity = back ? 0 : pos ? 0.5 : 1;
        el.style.zIndex = back ? 0 : pos ? 1 : 3;
        el.setAttribute('aria-hidden', d === 0 ? 'false' : 'true');
      });
      dots.forEach(function (b, i) {
        b.style.width = i === ti ? '34px' : '10px';
        b.style.background = i === ti ? BLUE : 'rgba(6,49,105,.2)';
        b.setAttribute('aria-current', i === ti ? 'true' : 'false');
      });
    };
    var go = function (i) { ti = (i + N) % N; layout(); };
    var auto = function () { clearInterval(timer); if (!mq.matches) timer = setInterval(function () { go(ti + 1); }, 6000); };
    dots.forEach(function (b, i) { b.addEventListener('click', function () { go(i); auto(); }); });
    prev && prev.addEventListener('click', function () { go(ti - 1); auto(); });
    next && next.addEventListener('click', function () { go(ti + 1); auto(); });
    tcar.addEventListener('mouseenter', function () { clearInterval(timer); });
    tcar.addEventListener('mouseleave', auto);
    layout(); auto();
  }
  /* ---------- Cybersecurity capability tabs ---------- */
  var CAPS = [
    { t: 'Risk Management', ic: 'M12 3l9 16H3zM12 10v4M12 17v.5', d: 'Strategic risk governance, exposure analysis, and prioritization frameworks tailored to business objectives.', items: ['Risk Governance', 'Exposure Analysis', 'Security Gap Identification', 'Risk Prioritization', 'Control Validation', 'Continuous Risk Optics'] },
    { t: 'Compliance Strategy', ic: 'M6 3h9l4 4v14H6zM14 3v5h5M9 13l2 2 4-4', d: 'Framework alignment, regulatory readiness, and privacy controls designed for international standards.', items: ['Framework Mapping', 'Regulatory Readiness', 'Audit Readiness Review', 'Data Privacy Controls', 'Policy Development', 'Governance Standards'] },
    { t: 'Security Technology', ic: 'M5 11h14v10H5zM8 11V7a4 4 0 0 1 8 0v4M12 15v2', d: 'Architectural safeguards protecting enterprise applications, cloud infrastructure, and databases.', items: ['Network Security', 'Endpoint Protection', 'Cloud Guardrails', 'Data Encryption', 'Application Security', 'Infrastructure Hardening'] },
    { t: 'Managed Security', ic: 'M12 3l7 3v5c0 4.5-3 8.3-7 10-4-1.7-7-5.5-7-10V6l7-3zM8 12h2l1-2 2 4 1-2h2', d: 'Operational vigilance, vulnerability tracking, and continuous posture maintenance.', items: ['Security Monitoring', 'Vulnerability Management', 'Security Operations', 'Managed Security Services', 'Continuous Protection', 'Posture Improvement'] }
  ];
  var tabBtns = Array.prototype.slice.call(document.querySelectorAll('#capabilities [role="tab"]'));
  var panel = document.querySelector('#capabilities [role="tabpanel"]');
  if (tabBtns.length && panel) {
    panel.id = 'cyber-panel';
    var li0 = panel.querySelector('ul li');
    var tpl = li0 ? li0.cloneNode(true) : null;
    var cur = -1;
    var selectTab = function (i) {
      tabBtns.forEach(function (b, j) {
        var on = i === j;
        b.setAttribute('aria-selected', on ? 'true' : 'false');
        b.setAttribute('aria-controls', 'cyber-panel');
        b.tabIndex = on ? 0 : -1;
        b.style.background = on ? NAVY : '#fff';
        b.style.color = on ? '#fff' : NAVY;
        b.style.borderColor = on ? NAVY : 'rgba(6,49,105,.14)';
        var n = b.querySelector('.ctn');
        if (n) { n.style.background = on ? '#04BECC' : 'rgba(4,190,204,.14)'; n.style.color = on ? NAVY : '#03539A'; }
      });
      var c = CAPS[i];
      if (cur === i) return; cur = i;
      panel.querySelector('h4').textContent = c.t;
      var gp = panel.querySelector('.cgfx path'); if (gp) gp.setAttribute('d', c.ic);
      panel.querySelector('p').textContent = c.d;
      var ul = panel.querySelector('ul');
      if (tpl) {
        ul.innerHTML = '';
        c.items.forEach(function (txt) {
          var li = tpl.cloneNode(true);
          li.lastChild.textContent = txt;
          ul.appendChild(li);
        });
      }
    };
    tabBtns.forEach(function (b, i) {
      b.addEventListener('click', function () { selectTab(i); });
      b.addEventListener('mouseenter', function () { selectTab(i); });
      b.addEventListener('focus', function () { selectTab(i); });
      b.addEventListener('keydown', function (e) {
        if (e.key === 'ArrowDown' || e.key === 'ArrowRight') { e.preventDefault(); var n = (i + 1) % tabBtns.length; selectTab(n); tabBtns[n].focus(); }
        if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') { e.preventDefault(); var p = (i + tabBtns.length - 1) % tabBtns.length; selectTab(p); tabBtns[p].focus(); }
      });
    });
    selectTab(0);
  }
})();

/* Contact: topic picker sets the email subject */
(function () {
  var g = document.getElementById('ctopics'), m = document.getElementById('cmail');
  if (!g || !m) return;
  var bs = g.querySelectorAll('button');
  function pick(b) {
    bs.forEach(function (x) {
      var on = x === b;
      x.setAttribute('aria-pressed', on ? 'true' : 'false');
      x.style.background = on ? '#fff' : 'rgba(255,255,255,.06)';
      x.style.color = on ? '#063169' : '#fff';
      x.style.borderColor = on ? '#fff' : 'rgba(255,255,255,.35)';
    });
    m.href = 'mailto:info@zivoit.com?subject=' + encodeURIComponent('[ZIVO Website] ' + b.textContent.trim() + ' \u2013 free consultation request');
  }
  bs.forEach(function (b) { b.addEventListener('click', function () { pick(b); }); });
})();

/* Odoo checklist: focus the row nearest the middle of the screen (fallback where CSS scroll timelines are missing) */
(function () {
  if (window.CSS && CSS.supports && CSS.supports('animation-timeline: view()')) return;
  if (!('IntersectionObserver' in window)) return;
  var rows = document.querySelectorAll('.ock li');
  var io = new IntersectionObserver(function (es) {
    es.forEach(function (e) { e.target.classList.toggle('on', e.isIntersecting); });
  }, { rootMargin: '-45% 0px -45% 0px' });
  rows.forEach(function (r) { io.observe(r); });
})();

/* Process stages: tap or click a stage to pin its "what we do" pop-up (hover shows it via CSS) */
(function () {
  var steps = Array.prototype.slice.call(document.querySelectorAll('.tlstep'));
  steps.forEach(function (st, i) {
    var b = st.querySelector('.tlb'), pop = st.querySelector('.pop');
    if (!b) return;
    if (pop) { pop.id = 'stage-pop-' + (i + 1); b.setAttribute('aria-controls', pop.id); }
    b.addEventListener('click', function () {
      var open = st.getAttribute('data-open') !== 'true';
      steps.forEach(function (o) { o.setAttribute('data-open', 'false'); var ob = o.querySelector('.tlb'); if (ob) ob.setAttribute('aria-expanded', 'false'); });
      st.setAttribute('data-open', open ? 'true' : 'false');
      b.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') steps.forEach(function (o) { o.setAttribute('data-open', 'false'); });
  });
})();

/* ERP platforms: hover highlights (CSS); click opens a "what we do" panel */
(function () {
  var deck = document.querySelector('.deck');
  if (!deck) return;
  var ERPS = [
    { n: 'Odoo', d: 'Official Partner — implement, migrate, extend, support.', w: ['Implementation and rollout', 'Migration and version upgrades', 'Custom modules and App Store apps', 'AMC and ongoing support'] },
    { n: 'SAP', d: 'Functional consulting, integration and SAP-to-Odoo migration.', w: ['SAP functional consulting', 'SAP \u21c4 Odoo integration', 'SAP to Odoo migration', 'Reporting on SAP data'] },
    { n: 'Microsoft Dynamics 365', d: 'Integration, reporting and migration into Odoo.', w: ['Dynamics 365 integration', 'Reporting and BI', 'Dynamics to Odoo migration', 'Data clean-up and mapping'] },
    { n: 'Oracle NetSuite', d: 'NetSuite-to-Odoo migrations with full history.', w: ['NetSuite to Odoo migration', 'Full transaction history moved', 'Integration during transition', 'Post-migration support'] },
    { n: 'Acumatica', d: 'Functional coverage and connected workflows.', w: ['Functional consulting', 'Acumatica integration', 'Acumatica to Odoo migration', 'Reporting and dashboards'] },
    { n: 'Zoho', d: 'Zoho One consulting and Zoho-to-Odoo moves.', w: ['Zoho One consulting', 'Zoho \u21c4 Odoo integration', 'Zoho to Odoo migration', 'Workflow automation'] }
  ];
  var cards = Array.prototype.slice.call(deck.querySelectorAll('.erpc'));
  var dlg = null, opener = null;
  function el(tag, css, text) { var e = document.createElement(tag); if (css) e.style.cssText = css; if (text) e.textContent = text; return e; }
  function close() { if (dlg) { dlg.remove(); dlg = null; if (opener) opener.focus(); } }
  function open(i, btn) {
    close(); opener = btn; var e = ERPS[i];
    dlg = el('div', 'position:absolute;inset:-8px;z-index:6;border-radius:24px;background:#fff;border:1.5px solid rgba(4,190,204,.5);box-shadow:0 40px 90px rgba(6,49,105,.25);padding:34px;display:flex;flex-direction:column;gap:16px;animation:rise .35s ease-out both;box-sizing:border-box;overflow:auto');
    dlg.setAttribute('role', 'dialog'); dlg.setAttribute('aria-label', e.n + ' services'); dlg.tabIndex = -1;
    var x = el('button', 'position:absolute;top:16px;right:16px;width:44px;height:44px;border-radius:50%;border:1px solid rgba(6,49,105,.16);background:#fff;color:#063169;cursor:pointer;font-size:22px;line-height:1');
    x.type = 'button'; x.setAttribute('aria-label', 'Close'); x.textContent = '\u00d7'; x.addEventListener('click', close);
    dlg.appendChild(x);
    dlg.appendChild(el('span', 'font-size:13px;letter-spacing:.16em;color:#03539A', 'WHAT WE DO'));
    dlg.appendChild(el('h3', 'font-size:34px;color:#063169;margin:0', e.n));
    dlg.appendChild(el('p', 'margin:0;font-size:16px;line-height:1.6;color:rgba(6,49,105,.78)', e.d));
    var ul = el('ul', 'list-style:none;margin:0;padding:0;display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:12px 20px');
    e.w.forEach(function (t) { var li = el('li', 'display:flex;align-items:center;gap:10px;font-size:15px;font-weight:600;color:#063169'); var dot = el('span', 'flex:none;width:24px;height:24px;border-radius:50%;background:linear-gradient(135deg,#04BECC,#03539A);color:#fff;display:flex;align-items:center;justify-content:center;font-size:13px', '\u2713'); dot.setAttribute('aria-hidden', 'true'); li.appendChild(dot); li.appendChild(document.createTextNode(t)); ul.appendChild(li); });
    dlg.appendChild(ul);
    var a = el('a', 'margin-top:10px;align-self:flex-start;text-decoration:none;display:inline-flex;align-items:center;gap:10px;background:#03539A;color:#fff;padding:14px 22px;border-radius:12px;font-weight:700', 'Discuss ' + e.n + ' with us \u2192');
    a.href = 'mailto:info@zivoit.com?subject=' + encodeURIComponent('[ZIVO Website] ' + e.n + ' enquiry');
    dlg.appendChild(a);
    deck.appendChild(dlg); dlg.focus();
  }
  cards.forEach(function (c, i) { c.addEventListener('click', function () { open(i, c); }); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') close(); });
})();

/* Practice switch (ERP & Odoo <-> Cybersecurity): sliding active indicator, prefetch, guarded navigation.
   The page change itself is animated by a cross-document view transition (see site.css). */
(function () {
  var nav = document.querySelector('.divbar nav');
  if (!nav) return;
  var links = Array.prototype.slice.call(nav.querySelectorAll('a.dvl'));
  if (links.length !== 2) return;
  var cur = links.filter(function (a) { return a.getAttribute('aria-current') === 'page'; })[0];
  if (!cur) return;
  var other = links[0] === cur ? links[1] : links[0];
  var ACT_BG = cur.style.background, ACT_FG = cur.style.color, IN_FG = other.style.color;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  var busy = false;

  /* One indicator element paints the active pill, so it can slide between the two options. */
  var ind = document.createElement('span');
  ind.className = 'dvind';
  ind.setAttribute('aria-hidden', 'true');
  ind.style.background = ACT_BG;
  nav.style.position = 'relative';
  nav.insertBefore(ind, nav.firstChild);
  links.forEach(function (a) { a.style.position = 'relative'; a.style.zIndex = '1'; });
  cur.style.background = 'transparent';

  function place(a) {
    ind.style.width = a.offsetWidth + 'px';
    ind.style.height = a.offsetHeight + 'px';
    ind.style.transform = 'translate3d(' + a.offsetLeft + 'px,' + a.offsetTop + 'px,0)';
  }
  function setActive(a, b) { /* a = active, b = inactive */
    a.style.color = ACT_FG; b.style.color = IN_FG;
    a.setAttribute('aria-current', 'page'); b.setAttribute('aria-current', 'false');
  }
  function reset() { busy = false; nav.removeAttribute('aria-busy'); setActive(cur, other); place(cur); }

  place(cur);
  requestAnimationFrame(function () { requestAnimationFrame(function () { ind.classList.add('dvind-on'); }); });
  window.addEventListener('resize', function () { place(busy ? other : cur); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { place(busy ? other : cur); });

  /* Warm the other page so the switch never shows a blank screen. */
  var warmed = false;
  function warm() {
    if (warmed) return; warmed = true;
    var l = document.createElement('link'); l.rel = 'prefetch'; l.href = other.href; document.head.appendChild(l);
  }
  ['pointerenter', 'touchstart', 'focus'].forEach(function (ev) { other.addEventListener(ev, warm, { passive: true }); });

  other.addEventListener('click', function (e) {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    if (busy) return;                      /* ignore rapid repeat clicks */
    busy = true; nav.setAttribute('aria-busy', 'true');
    try { sessionStorage.setItem('zvSwitch', links[1] === other ? 'to-cyber' : 'to-erp'); } catch (_) {}
    place(other); setActive(other, cur);
    var go = function () { window.location.href = other.href; };
    if (reduce.matches) go(); else setTimeout(go, 300);
  });
  cur.addEventListener('click', function (e) { if (busy) e.preventDefault(); });

  /* Back/forward cache: restore the true state of this page. */
  window.addEventListener('pageshow', function (e) { if (e.persisted) { reset(); try { sessionStorage.removeItem('zvSwitch'); } catch (_) {} } });

  /* Only animate page changes that came from this switch; others stay instant as before. */
  window.addEventListener('pageswap', function (e) {
    if (!e.viewTransition) return;
    var d = null; try { d = sessionStorage.getItem('zvSwitch'); } catch (_) {}
    if (!d) e.viewTransition.skipTransition();
  });
  /* The switch flag only lives for one page change. */
  try { sessionStorage.removeItem('zvSwitch'); } catch (_) {}
})();

/* Technology stack: highlight the layer nearest the middle of the visible screen (smooth CSS transitions) */
(function () {
  var ls = Array.prototype.slice.call(document.querySelectorAll('.lyr'));
  if (!ls.length) return;
  var cur = -1, raf = 0;
  function pick() {
    raf = 0;
    var pad = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0, mid = (pad + window.innerHeight) / 2;
    var best = -1, bd = 1e9;
    ls.forEach(function (l, i) { var r = l.getBoundingClientRect(), d = Math.abs(r.top + r.height / 2 - mid); if (d < bd) { bd = d; best = i; } });
    if (bd > 170) best = -1;
    if (best === cur) return;
    cur = best;
    ls.forEach(function (l, i) { l.setAttribute('data-on', i === best ? 'true' : 'false'); });
  }
  function onScroll() { if (!raf) raf = requestAnimationFrame(pick); }
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll);
  pick();
})();

/* Keep jump links clear of the sticky header, whatever its height on this screen */
(function () {
  var h = document.querySelector('header');
  if (!h) return;
  function fit() { document.documentElement.style.scrollPaddingTop = (h.getBoundingClientRect().height + 16) + 'px'; }
  fit();
  window.addEventListener('resize', fit);
  if (window.ResizeObserver) new ResizeObserver(fit).observe(h);
})();
