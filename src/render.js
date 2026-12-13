import * as T from 'three'
import { uniforms } from './model'

function floor(reflection) {
  const material = new T.ShaderMaterial({
    uniforms: { mirror: { value: reflection } },
    vertexShader: `
      varying vec4 clip;
      varying vec2 pos;
      void main(){
        pos=position.xz;
        clip=projectionMatrix*modelViewMatrix*vec4(position,1.);
        gl_Position=clip;
      }`,
    fragmentShader: `
      uniform sampler2D mirror;
      varying vec4 clip;
      varying vec2 pos;
      float hash(vec2 p){
        vec3 q=fract(p.xyx*vec3(.1031,.103,.0973));
        q+=dot(q,q.yzx+33.33);
        return fract((q.x+q.y)*q.z);
      }
      float noise(vec2 p){
        vec2 i=floor(p),f=fract(p);
        f=f*f*(3.-2.*f);
        return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
      }
      void main(){
        vec2 uv=clip.xy/clip.w*.5+.5;
        uv.y=1.-uv.y;
        vec2 tile=pos/vec2(1.05,.64);
        tile.x+=mod(floor(tile.y),2.)*.5;
        vec2 id=floor(tile);
        float grain=hash(floor(pos*420.));
        float tone=hash(id);
        float n=noise(pos*4.)*.4+noise(pos*21.)*.4+noise(pos*89.)*.2;
        vec2 edge=min(fract(tile),1.-fract(tile));
        vec2 aa=fwidth(pos)/vec2(1.05,.64);
        vec2 mask=smoothstep(.007-aa*.6,.007+aa*.6,edge);
        float seam=mask.x*mask.y;
        float rough=(.47+tone*.53)*(.64+noise(pos*1.6));
        vec2 off=vec2(noise(pos*29.)-.5+grain*.32-.16,n-.5);
        uv+=off*rough*vec2(.012,.115)+vec2(tone-.5,hash(id+3.)-.5)*vec2(.003,.018);
        vec3 ref=vec3(0.);
        for(int i=0;i<11;i++){
          float f=(float(i)+grain-5.5)/5.5;
          ref+=texture2D(mirror,uv+vec2(sin(f*19.)*.002,f*.044)*rough).rgb;
        }
        ref/=11.;
        float pool=exp(-max(0.,length(pos)-5.8)*.58);
        vec3 base=vec3(.118,.105,.13)*(.5+tone*.35+n*.66+grain*.12);
        base+=vec3(.36,.205,.084)*pool;
        vec3 c=base+ref*(.55+.21*n-.15*tone+.12*grain);
        gl_FragColor=vec4(c*(.43+.57*seam),1.);
      }`,
  })
  return new T.Mesh(new T.PlaneGeometry(154, 154).rotateX(-Math.PI / 2), material)
}

const vert = `varying vec2 vUv;
void main(){
  vUv=uv;
  gl_Position=vec4(position.xy,0.,1.);
}`

export function makePipeline(renderer, scene, camera) {
  const hdr = renderer.extensions.has('EXT_color_buffer_float')
  const buffer = (depth = false) =>
    new T.WebGLRenderTarget(1, 1, {
      type: hdr ? T.HalfFloatType : T.UnsignedByteType,
      depthBuffer: depth,
    })
  const main = buffer(true),
    reflect = buffer(true)
  main.samples = matchMedia('(pointer: coarse)').matches ? 2 : 4
  const mirrorCam = camera.clone()
  const tiles = floor(reflect.texture)
  scene.add(tiles)
  const levels = Array.from({ length: 5 }, () => buffer())
  const quad = new T.Mesh(new T.PlaneGeometry(2, 2))
  quad.frustumCulled = false
  const blur = new T.ShaderMaterial({
    uniforms: { inputMap: { value: null }, stepUV: { value: new T.Vector2() }, initial: { value: false } },
    vertexShader: vert,
    fragmentShader: `
      varying vec2 vUv;
      uniform sampler2D inputMap;
      uniform vec2 stepUV;
      uniform bool initial;
      void main(){
        vec3 sum=vec3(0.);
        for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){
          vec3 c=texture2D(inputMap,vUv+vec2(float(i),float(j))*stepUV).rgb;
          if(initial){
            float l=max(c.r,max(c.g,c.b));
            c*=smoothstep(.63,1.26,l);
          }
          sum+=c;
        }
        gl_FragColor=vec4(sum/9.,1.);
      }`,
  })
  const combine = new T.ShaderMaterial({
    uniforms: { source: { value: main.texture }, maps: { value: levels.map((l) => l.texture) } },
    vertexShader: vert,
    fragmentShader: `
      varying vec2 vUv;
      uniform sampler2D source,maps[5];
      void main(){
        vec3 rgb=texture2D(source,vUv).rgb;
        vec3 bloom=texture2D(maps[0],vUv).rgb*.19+texture2D(maps[1],vUv).rgb*.17+
          texture2D(maps[2],vUv).rgb*.18+texture2D(maps[3],vUv).rgb*.18+texture2D(maps[4],vUv).rgb*.16;
        rgb+=bloom*vec3(.79,.62,.41);
        rgb*=.91-dot(vUv-.5,vUv-.5)*.49;
        rgb=mix(rgb,1.-.22*exp(-max(rgb-.78,0.)/.22),step(.78,rgb));
        rgb+=.008*(fract(sin(dot(gl_FragCoord.xy,vec2(41.13,79.57)))*43158.2)-.5);
        gl_FragColor=vec4(rgb,1.);
      }`,
  })
  let height = 0
  function resize(w, h, dpr) {
    renderer.setSize(w, h, false)
    renderer.setPixelRatio(dpr)
    const width = renderer.domElement.width
    height = renderer.domElement.height
    main.setSize(width, height)
    reflect.setSize(Math.round(width * 0.5), Math.round(height * 0.5))
    levels.forEach((l, i) => l.setSize(Math.ceil(width / 2 ** (i + 1)), Math.ceil(height / 2 ** (i + 1))))
  }
  // Track moving pedestrians at 24 Hz and refresh every camera change.
  let lastView = ''
  let lastReflection = -1
  function render(walkTime) {
    const view = [...camera.position, ...camera.quaternion, camera.fov, camera.aspect, height].join(',')
    const scale = height / (2 * Math.tan((camera.fov * Math.PI) / 360))
    if (view !== lastView || walkTime - lastReflection >= 1 / 24) {
      lastReflection = walkTime
      lastView = view
      mirrorCam.copy(camera)
      mirrorCam.position.y *= -1
      mirrorCam.rotation.x *= -1
      tiles.visible = false
      uniforms.scale.value = scale * 0.5
      renderer.setRenderTarget(reflect)
      renderer.render(scene, mirrorCam)
      tiles.visible = true
    }
    uniforms.scale.value = scale
    renderer.setRenderTarget(main)
    renderer.render(scene, camera)
    quad.material = blur
    let input = main
    for (const level of levels) {
      blur.uniforms.inputMap.value = input.texture
      blur.uniforms.stepUV.value.set(1.23 / input.width, 1.23 / input.height)
      blur.uniforms.initial.value = input === main
      renderer.setRenderTarget(level)
      renderer.render(quad, camera)
      input = level
    }
    quad.material = combine
    renderer.setRenderTarget(null)
    renderer.render(quad, camera)
  }
  return {
    resize,
    render,
    invalidate() {
      lastView = ''
    },
  }
}
