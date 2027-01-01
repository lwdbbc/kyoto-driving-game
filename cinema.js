'use strict';
// Process the resolved canvas in display space, after native AA, ACES and sRGB.
// Keep mirrors, the DOM dashboard and the software renderer outside this pass.
const cinema = (() => {
  // QA only: renderer.info is reset by later postprocess / mirror draws.
  // Snapshot the actual main scene pass before either can overwrite it.
  const mainFrameStats={calls:null,triangles:null,frame:null};
  function captureMainStats(){
    if(!window.kyotoQaFps)return;
    const r=renderer.info.render;mainFrameStats.calls=r.calls;mainFrameStats.triangles=r.triangles;mainFrameStats.frame=r.frame;
  }
  // iOS can return a black canvas copy without throwing a JS exception.
  // Keep the native high-quality scene and skip all framebuffer post-processing.
  const appleTouch = /iPhone|iPad|iPod/i.test(navigator.userAgent) ||
    (navigator.maxTouchPoints > 1 && /Mac/i.test(navigator.platform || navigator.userAgent));
  if (appleTouch) {
    return {
      draw(cam) { renderer.render(scene, cam); captureMainStats(); },
      mainFrameStats,
      reduce() {},
      reset() {},
      setBudget() {},
    };
  }

  let fx, disabled = false, reduced = false, suspended=false;
  const origin = new T.Vector2();
  const sunPoint = new T.Vector3();
  const vertexShader = `
    varying vec2 uv0;
    void main() { uv0 = uv; gl_Position = vec4(position.xy, 0., 1.); }
  `;
  const common = `
    varying vec2 uv0;
    uniform sampler2D frame, lights;
    uniform vec2 stepUV, solar;
    uniform float aspect, shaftPower, warmth, bloom;
    float luma(vec3 c) { return dot(c, vec3(.2126, .7152, .0722)); }
  `;
  // RGB stores bright highlights. Alpha masks bright sky near the sun.
  const extract = `
    void main() {
      vec2 d = stepUV * .24;
      vec3 c = (texture2D(frame, uv0+d).rgb + texture2D(frame, uv0-d).rgb
              + texture2D(frame, uv0+vec2(d.x,-d.y)).rgb
              + texture2D(frame, uv0+vec2(-d.x,d.y)).rgb) * .25;
      float peak = max(c.r, max(c.g, c.b));
      float energy = smoothstep(.73, .99, peak) * (.32 + .68 * smoothstep(.4,.98,luma(c)));
      float dist = length((uv0-solar)*vec2(aspect,1.));
      float sky = smoothstep(.58,.92,luma(c)) * (1.-smoothstep(.015,.24,dist));
      gl_FragColor = vec4(c*c*energy, sky);
    }
  `;
  // Gather bloom and integrate occlusion along screen-space sun rays.
  const scatter = `
    void main() {
      vec3 glow = texture2D(lights, uv0).rgb * .12;
      for (int i=0; i<12; i++) {
        float n = float(i)+.5;
        vec2 dir = vec2(cos(n*2.4),sin(n*2.4));
        glow += texture2D(lights, uv0+dir*stepUV*(.55+.35*n)).rgb * (.88/12.);
      }
      float rays = 0.;
      if (shaftPower > 0.) {
        vec2 delta = (solar-uv0) * (.94/18.);
        for (int j=0; j<18; j++) {
          vec2 p = uv0 + delta*(float(j)+.5);
          rays += texture2D(lights,p).a;
        }
      }
      gl_FragColor = vec4(glow, rays/18.);
    }
  `;
  const finish = `
    void main() {
      vec3 c = texture2D(frame, uv0).rgb;
      vec4 haze = texture2D(lights, uv0);
      float y = luma(c);
      // Soft contrast curve, cool shadows and amber highlights.
      c = mix(c, c*c*(3.-2.*c), .21);
      c = mix(vec3(luma(c)), c, 1.09);
      c += vec3(-.017,.009,.033)*(1.-y) + warmth*vec3(.049,.012,-.043)*y;
      float shafts = haze.a*shaftPower*smoothstep(.12,.52,uv0.y);
      vec3 light = bloom*haze.rgb + vec3(1.,.73,.39)*shafts;
      c += light*(1.-clamp(c,0.,1.));
      vec2 edge = uv0-.5;
      gl_FragColor = vec4(c*(1.-.13*dot(edge,edge)),1.);
    }
  `;
  function release() {
    if (!fx) return;
    for (const obj of fx.resources) obj.dispose();
    fx = null;
  }
  function build(w,h) {
    const scale = reduced ? 8 : touchDevice ? 6 : 4;
    const x = Math.ceil(w/scale), y = Math.ceil(h/scale);
    const frame = new T.FramebufferTexture(w,h);
    frame.minFilter = frame.magFilter = T.LinearFilter;
    const a = new T.WebGLRenderTarget(x,y,{ depthBuffer:false });
    const b = a.clone();
    const uniforms = {
      frame:{ value:frame }, lights:{ value:null }, stepUV:{ value:new T.Vector2(1/x,1/y) },
      solar:{ value:new T.Vector2() }, aspect:{ value:w/h }, shaftPower:{ value:0 },
      warmth:{ value:1 }, bloom:{ value:.4 },
    };
    const passes = [extract,scatter,finish].map(body => new T.ShaderMaterial({
      uniforms, vertexShader, fragmentShader:common+body, depthTest:false, depthWrite:false,
      blending:T.NoBlending, toneMapped:false,
    }));
    const geometry = new T.PlaneGeometry(2,2);
    const quad = new T.Mesh(geometry,passes[0]);
    quad.frustumCulled = false;
    const stage = new T.Scene();
    stage.add(quad);
    fx = { w,h,frame,a,b,uniforms,passes,quad,stage,camera:new T.Camera(),
      resources:[frame,a,b,geometry,...passes] };
  }
  function draw(cam) {
    renderer.render(scene,cam);captureMainStats();
    if (!context || disabled || suspended || qualityMode !== 'high' || context.isContextLost()) return;
    // Show the pilot geometry itself, not a framebuffer filter. Native draw
    // is also the safest path on constrained/browser-specific GPUs.
    if (cam.position.z < -50 && cam.position.z > -300 && Math.abs(cam.position.x) < 60) return;
    const w = context.drawingBufferWidth, h = context.drawingBufferHeight;
    if (!w || !h) return;
    try {
      if (!fx || fx.w !== w || fx.h !== h) {
        release();
        build(w,h);
      }
      const { frame,a,b,uniforms:u,passes,quad,stage,camera } = fx;
      sunPoint.copy(skyUniforms.sunDir.value).transformDirection(cam.matrixWorldInverse);
      const front = sunPoint.z < -.01;
      if (front) sunPoint.applyMatrix4(cam.projectionMatrix);
      const edge = front ? max(abs(sunPoint.x),abs(sunPoint.y)) : 2;
      u.solar.value.set(sunPoint.x*.5+.5,sunPoint.y*.5+.5);
      const level=streetAtmosR15.brightness(),night=skyUniforms.nightAmt.value;
      u.shaftPower.value = (reduced ? 0 : sat((1-edge)*6)) * (.54+(1-night)*Math.max(0,level-.06)*.6)*(1-night);
      u.warmth.value = (.8+Math.max(0,level-.06)*1.2)*(1-night)+.22*night;
      u.bloom.value = .28+level*.34;
      renderer.copyFramebufferToTexture(origin,frame);
      // WebGL copy failure need not throw a JavaScript exception. Check once
      // per allocated target and retain the direct render if unsupported.
      if (!fx.copyChecked) {
        if (context.getError() !== context.NO_ERROR) throw Error('Framebuffer copy unsupported');
        fx.copyChecked = true;
      }
      function pass(index,source,target) {
        u.lights.value = source;
        quad.material = passes[index];
        renderer.setRenderTarget(target);
        renderer.render(stage,camera);
      }
      pass(0,null,a);
      pass(1,a.texture,b);
      pass(2,b.texture,null);
    } catch (error) {
      disabled = true;
      renderer.setRenderTarget(null);
      release();
      console.warn('Cinema disabled',error);
      renderer.render(scene,cam);captureMainStats();
    }
  }
  screenEl.addEventListener('webglcontextlost', () => { disabled = true; release(); });
  function reduce() {
    if (reduced || disabled) return;
    reduced = true;
    release();
  }
  function reset() {
    reduced = suspended = false;
    release();
  }
  function setBudget(pressure){
    const r=pressure>=1,s=pressure>=2;
    if(r===reduced&&s===suspended)return;
    reduced=r;suspended=s;
    // Release stale/costly targets; native scene continues uninterrupted.
    release();
  }
  return { draw, reduce, reset, setBudget, mainFrameStats };
})();
