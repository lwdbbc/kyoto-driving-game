'use strict';
/*
 * 无 WebGL 时的三角形光栅器，读取相同的场景、材质、骨架和摄像机。
 * 使用相机空间近面裁剪、倒数深度缓冲、透视纹理插值和透明物体混合。
 */
class ScenicCPU {
  constructor(canvas) {
    this.domElement = canvas;
    this.ctx = canvas.getContext('2d', { alpha: false });
    this.images = new WeakMap();
    this.target = null;
    this.scale = 1;
    this.v = new Float32Array(4096);
    this.view = new THREE.Matrix4();
    this.matrix = new THREE.Matrix4();
    this.frustum = new THREE.Frustum();
    this.q = new Float32Array(24);
    this.data = new Float32Array(8 * 8);
    this.worldN = new THREE.Matrix3();
    this.info = { render: { calls: 0, triangles: 0 } };
  }
  setPixelRatio(r) {
    this.scale = r;
  }
  buffer(w, h) {
    const image = this.ctx.createImageData(w, h);
    return { image, w, h, color: new Uint32Array(image.data.buffer), depth: new Float32Array(w * h) };
  }
  setSize(w, h) {
    const scale = Math.min(
      this.scale,
      (this.scale < 0.96 ? 720 : 1040) / w,
      (this.scale < 0.96 ? 450 : 680) / h,
    );
    this.domElement.width = Math.floor(w * scale);
    this.domElement.height = Math.floor(h * scale);
    this.main = this.buffer(this.domElement.width, this.domElement.height);
    this.mirror = this.buffer(212, 106);
  }
  setRenderTarget(t) {
    this.target = t;
  }
  backdrop(cam, skyLine) {
    let b = this.b,
      { w, h, color } = b;
    if (!this.haze) {
      this.haze = new Uint8Array(512 * 96);
      // 连续的云带，视角变化时与山和天空一起移动。
      for (let j = 0; j < 96; j++)
        for (let i = 0; i < 512; i++) {
          let x = (i * Math.PI) / 256,
            y = j * 0.14,
            f =
              Math.sin(x * 9 + y * 0.58) +
              Math.cos(x * 11 - y * 0.8) * 0.8 +
              Math.sin(x * 20 + Math.sin(y * 3)) * 0.46 +
              Math.cos(x * 45 + y * 1.45) * 0.24;
          this.haze[j * 512 + i] = Math.max(0, Math.min(182, (f - 1) * 135));
        }
    }
    let angle = Math.atan2(cam.matrixWorld.elements[8], cam.matrixWorld.elements[10]),
      start = angle * 81.4873;
    let end = Math.min(h, Math.max(0, Math.round(skyLine)));
    for (let y = 0; y < end; y++) {
      let v = Math.max(0, Math.min(1, ((skyLine - y) / this.f) * 2.17));
      let r = 229 - 164 * v,
        g = 239 - 74 * v,
        b = 237 - 12 * v;
      let index = ((v * 95) | 0) * 512;
      for (let x = 0; x < w; x++) {
        let n = this.haze[index + (((start + ((x - 0.5 * w) * 87) / this.f) | 0) & 511)] * (v * 0.004);
        color[y * w + x] =
          0xff000000 |
          ((b + (255 - b) * n) << 16) |
          ((g + (255 - g) * n) << 8) |
          ((r + (255 - r) * n) | 0);
      }
    }
    color.fill(0xffcdc8b9, end * w);
  }
  getTexture(map) {
    if (!map) return null;
    if (map.isRenderTargetTexture) return this.mirror;
    let cv = map.image;
    if (!cv?.getContext) return null;
    let t = this.images.get(map);
    if (!t || t.version !== map.version) {
      // 远处沥青使用低频纹理，避免逐像素采样时闪烁。
      let image = cv;
      if (cv === asphaltCanvas || cv === stoneCv) {
        image = document.createElement('canvas');
        image.width = image.height = 144;
        let q = image.getContext('2d');
        q.imageSmoothingQuality = 'high';
        q.drawImage(cv, 0, 0, 144, 144);
      }
      let bytes = image.getContext('2d').getImageData(0, 0, image.width, image.height).data;
      t = { color: new Uint32Array(bytes.buffer), w: image.width, h: image.height, version: map.version };
      this.images.set(map, t);
    }
    return t;
  }
  render(scene, cam) {
    let b = this.target ? this.mirror : this.main;
    this.b = b;
    let { w, h, color, depth } = b;
    depth.fill(0);
    scene.updateMatrixWorld();
    cam.updateMatrixWorld();
    this.view.copy(cam.matrixWorldInverse);
    this.frustum.setFromProjectionMatrix(this.matrix.multiplyMatrices(cam.projectionMatrix, this.view));
    this.f = cam.projectionMatrix.elements[5] * h * 0.5;
    this.near = cam.near;
    const skyLine = h * 0.5 - this.f * cam.matrixWorld.elements[9];
    this.backdrop(cam, skyLine);
    let solids = [],
      soft = [],
      mountains = [];
    scene.traverseVisible((o) => {
      if (!o.isMesh || !this.frustum.intersectsObject(o) || o.material.side === THREE.BackSide) return;
      if (o.renderOrder < 0) mountains.push(o);
      else if (o.material.transparent) soft.push(o);
      else solids.push(o);
    });
    this.info.render.calls = this.info.render.triangles = 0;
    for (let obj of mountains) this.draw(obj);
    for (let obj of solids) this.draw(obj);
    for (let obj of soft) this.draw(obj);
    if (!this.target) this.ctx.putImageData(b.image, 0, 0);
  }
  draw(o) {
    const geo = o.geometry,
      mat = o.material,
      atts = geo.attributes,
      P = atts.position.array,
      A = atts.uv.array,
      N = atts.normal.array,
      C = atts.color?.array;
    if (!P.length) return;
    const E = this.matrix.multiplyMatrices(this.view, o.matrixWorld).elements;
    const n = this.worldN.getNormalMatrix(o.matrixWorld).elements;
    let tex = (this.tex = this.getTexture(mat.map)),
      sx = mat.map?.repeat.x ?? 1,
      sy = mat.map?.repeat.y ?? 1;
    this.blend = mat.transparent;
    this.op = mat.opacity;
    this.cut = 255 * mat.alphaTest;
    this.write = mat.depthWrite;
    this.water = mat.isShaderMaterial;
    this.clock = mat.uniforms?.clock?.value ?? 0;
    const fog = mat.fog !== false && !this.water;
    const lit = !mat.isMeshBasicMaterial && !this.water;
    const col = mat.color || { r: 0.124, g: 0.462, b: 0.494 };
    const shine = mat.envMap?.isCubeTexture;
    const total = atts.position.count,
      midX = this.b.w * 0.5,
      midY = this.b.h * 0.5,
      F = this.f,
      near = this.near;
    if (this.v.length < total * 8) this.v = new Float32Array(total * 8);
    const a = this.v;
    this.info.render.calls++;
    for (let i = 0, k = 0, j = 0, u = 0; i < total; i++, k += 8, j += 3, u += 2) {
      const x = P[j],
        y = P[j + 1],
        z = P[j + 2],
        X = E[0] * x + E[4] * y + E[8] * z + E[12],
        Y = E[1] * x + E[5] * y + E[9] * z + E[13],
        Z = -(E[2] * x + E[6] * y + E[10] * z + E[14]);
      const f = Z >= near ? F / Z : 1;
      a[k] = Z >= near ? midX + X * f : X;
      a[k + 1] = Z >= near ? midY - Y * f : Y;
      a[k + 2] = Z;
      a[k + 3] = A[u] * sx;
      a[k + 4] = A[u + 1] * sy;
      let shade = 1,
        refl = 0;
      if (lit) {
        const nx = N[j],
          ny = N[j + 1],
          nz = N[j + 2];
        let lx = n[0] * nx + n[3] * ny + n[6] * nz,
          ly = n[1] * nx + n[4] * ny + n[7] * nz,
          lz = n[2] * nx + n[5] * ny + n[8] * nz;
        const inv = 1 / Math.sqrt(lx * lx + ly * ly + lz * lz + 0.0000001);
        shade = 0.763 + 0.378 * Math.max(0, (-0.531 * lx + 0.765 * ly - 0.353 * lz) * inv);
        if (shine) refl = 0.145 + 0.081 * Math.sin((lx + ly) * inv * 6);
      }
      let air = fog ? Math.min(0.87, Math.max(0, Z - 8) ** 2 * 0.000012) : 0;
      let v = (1 - air) * 255 * shade;
      a[k + 5] = Math.min(255, v * (Math.sqrt(C ? C[j] : col.r) + refl * 0.69) + air * 211);
      a[k + 6] = Math.min(255, v * (Math.sqrt(C ? C[j + 1] : col.g) + refl * 0.8) + air * 229);
      a[k + 7] = Math.min(255, v * (Math.sqrt(C ? C[j + 2] : col.b) + refl * 0.9) + air * 235);
    }
    const ind = geo.index?.array,
      count = ind ? ind.length : total;
    this.info.render.triangles += count / 3;
    for (let i = 0; i < count; i += 3) {
      const a0 = 8 * (ind ? ind[i] : i),
        b0 = 8 * (ind ? ind[i + 1] : i + 1),
        c0 = 8 * (ind ? ind[i + 2] : i + 2);
      const za = a[a0 + 2],
        zb = a[b0 + 2],
        zc = a[c0 + 2];
      if (za < near && zb < near && zc < near) continue;
      if (za < near || zb < near || zc < near) this.clip(a, a0, b0, c0);
      else this.triangle(a, a0, b0, c0);
    }
  }
  clip(src, a, b, c) {
    const out = this.data,
      f = this.f,
      w = this.b.w / 2,
      h = this.b.h / 2,
      n = this.near;
    let count = 0;
    const index = [a, b, c, a];
    for (let i = 0; i < 3; i++) {
      let j = index[i],
        k = index[i + 1],
        s = src[j + 2],
        t = src[k + 2];
      if (s >= n) {
        for (let l = 0; l < 8; l++) out[count++] = src[j + l];
      }
      if (s >= n !== t >= n) {
        let x = s < n ? src[j] : ((src[j] - w) * s) / f,
          y = s < n ? src[j + 1] : ((h - src[j + 1]) * s) / f;
        let u = t < n ? src[k] : ((src[k] - w) * t) / f,
          v = t < n ? src[k + 1] : ((h - src[k + 1]) * t) / f;
        const r = (n - s) / (t - s);
        out[count++] = w + ((x + (u - x) * r) * f) / n;
        out[count++] = h - ((y + (v - y) * r) * f) / n;
        out[count++] = n;
        for (let l = 3; l < 8; l++) out[count++] = src[j + l] + (src[k + l] - src[j + l]) * r;
      }
    }
    if (count >= 24) this.triangle(out, 0, 8, 16);
    if (count === 32) this.triangle(out, 0, 16, 24);
  }
  triangle(a, i, j, k) {
    const { color, depth, w, h } = this.b;
    const ax = a[i],
      ay = a[i + 1],
      bx = a[j],
      by = a[j + 1],
      cx = a[k],
      cy = a[k + 1];
    let x0 = Math.max(0, Math.ceil(Math.min(ax, bx, cx))),
      x1 = Math.min(w - 1, Math.floor(Math.max(ax, bx, cx)));
    if (x0 > x1) return;
    let y0 = Math.max(0, Math.ceil(Math.min(ay, by, cy))),
      y1 = Math.min(h - 1, Math.floor(Math.max(ay, by, cy)));
    if (y0 > y1) return;
    const d = (by - cy) * (ax - cx) + (cx - bx) * (ay - cy);
    if (Math.abs(d) < 0.019) return;
    const du = (by - cy) / d,
      dv = (cy - ay) / d,
      dy = (cx - bx) / d,
      dz = (ax - cx) / d;
    const za = 1 / a[i + 2],
      zb = 1 / a[j + 2],
      zc = 1 / a[k + 2],
      t = this.tex;
    let r = (a[i + 5] + a[j + 5] + a[k + 5]) / 3,
      g = (a[i + 6] + a[j + 6] + a[k + 6]) / 3,
      b = (a[i + 7] + a[j + 7] + a[k + 7]) / 3;
    let ra = a[i + 3] * za,
      rb = a[j + 3] * zb,
      rc = a[k + 3] * zc,
      sa = a[i + 4] * za,
      sb = a[j + 4] * zb,
      sc = a[k + 4] * zc;
    for (let y = y0; y <= y1; y++) {
      let X0 = x0,
        X1 = x1;
      let U = du * (x0 - cx) + dy * (y - cy),
        V = dv * (x0 - cx) + dz * (y - cy);
      // 对大三角形逐扫描线裁剪，只对覆盖的像素做深度与纹理运算。
      if (x1 - x0 > 28) {
        if (du > 0) X0 = Math.max(X0, x0 + Math.ceil((-1e-6 - U) / du));
        if (du < 0) X1 = Math.min(X1, x0 + Math.floor((-1e-6 - U) / du));
        if (dv > 0) X0 = Math.max(X0, x0 + Math.ceil((-1e-6 - V) / dv));
        if (dv < 0) X1 = Math.min(X1, x0 + Math.floor((-1e-6 - V) / dv));
        if (du + dv < 0) X0 = Math.max(X0, x0 + Math.ceil((1.000001 - U - V) / (du + dv)));
        if (du + dv > 0) X1 = Math.min(X1, x0 + Math.floor((1.000001 - U - V) / (du + dv)));
        U += du * (X0 - x0);
        V += dv * (X0 - x0);
      }
      for (let x = X0, p = y * w + X0; x <= X1; x++, p++, U += du, V += dv) {
        if (U < -0.000001 || V < -0.000001) continue;
        let W = 1 - U - V;
        if (W < -0.000001) continue;
        let Z = U * za + V * zb + W * zc;
        if (Z < depth[p]) continue;
        let R = r,
          G = g,
          B = b,
          alpha = this.op;
        if (t) {
          let u = (U * ra + V * rb + W * rc) / Z,
            v = (U * sa + V * sb + W * sc) / Z;
          let xx = Math.floor((u - Math.floor(u)) * t.w),
            yy = t.h - 1 - Math.floor((v - Math.floor(v)) * t.h);
          let rgba = t.color[yy * t.w + xx],
            fade = rgba >>> 24;
          if (fade < this.cut) continue;
          if (this.blend) alpha *= fade / 255;
          R *= (rgba & 255) / 255;
          G *= ((rgba >>> 8) & 255) / 255;
          B *= ((rgba >>> 16) & 255) / 255;
        } else if (this.water) {
          const s =
            Math.sin(x * 0.21 + y * 0.92 + this.clock) * 13 +
            Math.sin(x * 0.04 + y * 1.8 - this.clock * 0.8) * 9;
          R += s;
          G += s;
          B += s;
        }
        if (this.blend) {
          let back = color[p];
          R = R * alpha + (back & 255) * (1 - alpha);
          G = G * alpha + ((back >>> 8) & 255) * (1 - alpha);
          B = B * alpha + ((back >>> 16) & 255) * (1 - alpha);
        }
        color[p] = 0xff000000 | ((B | 0) << 16) | ((G | 0) << 8) | (R | 0);
        if (this.write) depth[p] = Z;
      }
    }
  }
}
