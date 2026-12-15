// After Rain. All scene data is generated in memory when the page opens.
async function read(url, binary=false) {
  const r=await fetch(url);
  if(!r.ok) throw new Error(url+' returned '+r.status);
  return binary?r.arrayBuffer():r.text();
}

const pipeline={
  light:['light.vert','light.frag'],
  grove:['screen.vert','forest.frag'],
  background:['screen.vert','backdrop.frag'],
  surface:['scene.vert','skin.frag'],
  motes:['motes.vert','motes.frag'],
  reduce:['screen.vert','reduce.frag'],
  expose:['screen.vert','expose.frag'],
  print:['screen.vert','print.frag']
};
const sources={
  'light.vert':['movement.glsl','geometry.glsl'],
  'scene.vert':['movement.glsl','vary.glsl','geometry.glsl'],
  'skin.frag':['movement.glsl','vary.glsl']
};

export async function createRenderer(canvas) {
  const gl=canvas.getContext('webgl2',{alpha:false,antialias:false,depth:false,
    preserveDrawingBuffer:true,powerPreference:'high-performance'});
  if(!gl) throw Error('Enable WebGL 2 and hardware acceleration to watch After Rain.');
  if(!gl.getExtension('EXT_color_buffer_float')&&!gl.getExtension('EXT_color_buffer_half_float'))
    throw Error('The graphics device needs floating-point color targets.');
  const files=new Set(['base.glsl',...Object.values(pipeline).flat(),...Object.values(sources).flat()]);
  const [wasm,src]=await Promise.all([
    read('forest.wasm',true).then(WebAssembly.compile),
    Promise.all(Array.from(files,async name=>[name,await read('shaders/'+name)])).then(Object.fromEntries)
  ]);
  const program={},stages={};
  function shader(name) {
    if(stages[name]) return stages[name];
    const parts=['base.glsl',...(sources[name]||[]),name];
    const s=gl.createShader(name.endsWith('.vert')?gl.VERTEX_SHADER:gl.FRAGMENT_SHADER);
    gl.shaderSource(s,parts.map(part=>src[part]).join('\n'));
    gl.compileShader(s);
    return stages[name]=s;
  }
  for(const [label,pair] of Object.entries(pipeline)){
    const obj=gl.createProgram();
    for(const name of pair) gl.attachShader(obj,shader(name));
    gl.linkProgram(obj);
    program[label]=obj;
  }
  const uniforms=gl.createBuffer();
  gl.bindBuffer(gl.UNIFORM_BUFFER,uniforms);
  gl.bufferData(gl.UNIFORM_BUFFER,160,gl.DYNAMIC_DRAW);
  gl.bindBufferBase(gl.UNIFORM_BUFFER,0,uniforms);
  const tick=()=>new Promise(resolve=>setTimeout(resolve,0));
  const parallel=gl.getExtension('KHR_parallel_shader_compile');
  let data=build();
  function build(){
    const w=new WebAssembly.Instance(wasm).exports;
    w._initialize();
    return w;
  }
  const meshes=[];
  let atlas;
  function upload(i){
    const ptr=data.mesh(i);
    const [addr,vertices,triangles,count]=new Uint32Array(data.memory.buffer,ptr,4);
    if(i===-1){
      atlas=texture(vertices,triangles,gl.RGBA8,true);
      gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,vertices,triangles,gl.RGBA,gl.UNSIGNED_BYTE,
        new Uint8Array(data.memory.buffer,addr,vertices*triangles*4));
      gl.generateMipmap(gl.TEXTURE_2D);
    }else{
      const vao=gl.createVertexArray();
      gl.bindVertexArray(vao);
      gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
      gl.bufferData(gl.ARRAY_BUFFER,new Uint8Array(data.memory.buffer,addr,vertices*64),gl.STATIC_DRAW);
      for(let a=0;a<4;a++){
        gl.vertexAttribPointer(a,a<2?3:4,gl.FLOAT,false,64,a*16);
        gl.enableVertexAttribArray(a);
      }
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint32Array(data.memory.buffer,triangles,count),gl.STATIC_DRAW);
      gl.bindVertexArray(null);
      meshes.push({vao,count});
    }
    data.release(i);
  }
  for(const [i,ids] of [[-1,0],[1,2,3,4,5],[6]].entries()) {
    data.generate(i);
    for(const id of ids) upload(id);
    await tick();
  }
  // The large construction heap can be collected. Only the camera evaluator
  // and a fixed-size frame block are used by the CPU during playback.
  data=null;
  const lens=build();
  if(parallel)while(Object.values(program).some(p=>!gl.getProgramParameter(p,parallel.COMPLETION_STATUS_KHR)))await tick();
  for(const [name,s] of Object.entries(stages)){
    if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(name+' '+gl.getShaderInfoLog(s));
    gl.deleteShader(s);
  }
  for(const obj of Object.values(program)){
    if(!gl.getProgramParameter(obj,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(obj));
    gl.useProgram(obj);
    const block=gl.getUniformBlockIndex(obj,'Frame');
    if(block!==gl.INVALID_INDEX)gl.uniformBlockBinding(obj,block,0);
    const names=['atlas','sh','interior','shade','beneath','sky','src','m1','m2','m3','m4','m5','m6','visibility'];
    names.forEach((name,i)=>gl.uniform1i(gl.getUniformLocation(obj,name),i));
  }
  const shutterCount=gl.getUniformLocation(program.expose,'samples');
  const farField=gl.getUniformLocation(program.light,'farField');
  const floatFormat=gl.RGBA16F, depthFormat=gl.DEPTH_COMPONENT24;
  const sampleCounts=gl.getInternalformatParameter(gl.RENDERBUFFER,floatFormat,gl.SAMPLES);
  const depthSamples=gl.getInternalformatParameter(gl.RENDERBUFFER,depthFormat,gl.SAMPLES);
  const ms=Array.from(sampleCounts).find(x=>x<=4&&depthSamples.includes(x))||0;
  function texture(w,h,format,mip=false){
    const tex=gl.createTexture(),target=gl.TEXTURE_2D;
    gl.bindTexture(target,tex);
    gl.texStorage2D(target,mip?1+Math.floor(Math.log2(Math.max(w,h))):1,format,w,h);
    gl.texParameteri(target,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
    gl.texParameteri(target,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
    gl.texParameteri(target,gl.TEXTURE_MIN_FILTER,mip?gl.LINEAR_MIPMAP_LINEAR:gl.LINEAR);
    gl.texParameteri(target,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
    if(format===gl.DEPTH_COMPONENT24) {
      gl.texParameteri(target,gl.TEXTURE_COMPARE_MODE,gl.COMPARE_REF_TO_TEXTURE);
      gl.texParameteri(target,gl.TEXTURE_COMPARE_FUNC,gl.LEQUAL);
    }
    return tex;
  }
  function target(w,h,kind='image',samples=0){
    const fbo=gl.createFramebuffer(),fb=gl.FRAMEBUFFER;
    gl.bindFramebuffer(fb,fbo);
    let tex,z;
    const attachments=[];
    function buffer(point,format) {
      const rb=gl.createRenderbuffer();
      gl.bindRenderbuffer(gl.RENDERBUFFER,rb);
      gl.renderbufferStorageMultisample(gl.RENDERBUFFER,samples,format,w,h);
      gl.framebufferRenderbuffer(fb,point,gl.RENDERBUFFER,rb);
      attachments.push(rb);
    }
    if(kind==='shadow'){
      tex=texture(w,h,depthFormat);
      gl.framebufferTexture2D(fb,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,tex,0);
      gl.drawBuffers([gl.NONE]);
      gl.readBuffer(gl.NONE);
    }else{
      if(samples)buffer(gl.COLOR_ATTACHMENT0,floatFormat);
      else {
        tex=texture(w,h,floatFormat);
        gl.framebufferTexture2D(fb,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,tex,0);
      }
      if(kind==='static'){
        z=texture(w,h,depthFormat);
        gl.framebufferTexture2D(fb,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,z,0);
      }
      if(kind==='scene')buffer(gl.DEPTH_ATTACHMENT,depthFormat);
    }
    if(gl.checkFramebufferStatus(fb)!==gl.FRAMEBUFFER_COMPLETE)throw Error('Unable to allocate a render target.');
    return {w,h,fbo,tex,z,dispose(){
      if(z)gl.deleteTexture(z);
      gl.deleteFramebuffer(fbo);
      if(tex)gl.deleteTexture(tex);
      attachments.forEach(r=>gl.deleteRenderbuffer(r));
    }};
  }
  function bind(slot,tex){
    gl.activeTexture(gl.TEXTURE0+slot);gl.bindTexture(gl.TEXTURE_2D,tex);
  }
  function pass(t){
    gl.bindFramebuffer(gl.FRAMEBUFFER,t?.fbo||null);
    gl.viewport(0,0,t?.w||canvas.width,t?.h||canvas.height);
  }
  function copy(from,to,depth=false){
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER,from.fbo);
    gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,to.fbo);
    gl.blitFramebuffer(0,0,from.w,from.h,0,0,to.w,to.h,gl.COLOR_BUFFER_BIT|(depth?gl.DEPTH_BUFFER_BIT:0),gl.NEAREST);
    gl.bindFramebuffer(gl.FRAMEBUFFER,from.fbo);
  }
  function quad(shader){
    gl.bindVertexArray(null);
    gl.useProgram(shader);
    gl.drawArrays(gl.TRIANGLES,0,3);
  }
  function draw(...ids){
    for(const i of ids){
      const obj=meshes[i];
      gl.bindVertexArray(obj.vao);
      gl.drawElements(gl.TRIANGLES,obj.count,gl.UNSIGNED_INT,0);
    }
  }
  const [wing,fern,dew,moth,pile,understory,branches]=[0,1,2,3,4,5,6];
  let local,canopy,wet,forest,scene,image,base,subframe,levels,targets=[];
  let width=0,samples=0;
  function resize(w,aa=true){
    const requested=aa?ms:0;
    if(w===width&&samples===requested)return;
    for(const t of targets)t.dispose();
    width=canvas.width=w;
    const h=canvas.height=Math.round(w*9/16);
    samples=requested;
    const shadowSize=w>1152?1536:1024;
    local=target(shadowSize,shadowSize,'shadow');
    canopy=target(896,896,'shadow');
    wet=target(512,288,'scene');
    forest=target(Math.ceil(w/3),Math.ceil(h/3));
    scene=target(w,h,'scene',samples);
    const sw=Math.min(1280,Math.round(.71875*w));
    subframe=target(sw*3,Math.round(sw*9/16)*2,'scene');
    image=samples?target(w,h):scene;
    base=target(w,h,'static');
    levels=Array.from({length:6},(_,i)=>target(w>>(i+1),h>>(i+1)));
    targets=Array.from(new Set([local,canopy,wet,forest,scene,image,base,subframe,...levels]));
    bind(0,atlas);
    bind(1,local.tex);
    bind(3,canopy.tex);
    bind(5,forest.tex);
    gl.depthFunc(gl.LEQUAL);
  }
  function view(t,secondary=false,tile=-1){
    const a=lens.camera(secondary?wet.w:canvas.width,secondary?wet.h:canvas.height,t,Number(secondary));
    const block=new Float32Array(lens.memory.buffer,a,40);
    if(tile>=0){
      const tw=subframe.w/3,th=subframe.h/2;
      block.set([tile%3*tw,Math.floor(tile/3)*th,1/tw,1/th],36);
    }
    gl.bufferSubData(gl.UNIFORM_BUFFER,0,block);
  }
  function backdrop(t,dest,throughDrop){
    view(t,throughDrop);
    gl.disable(gl.DEPTH_TEST);
    pass(forest);quad(program.grove);
    pass(dest);gl.clear(gl.DEPTH_BUFFER_BIT);
    quad(program.background);
    gl.enable(gl.DEPTH_TEST);
    gl.useProgram(program.surface);
  }
  // Re-project only the fast moving wings at several instants of the shutter.
  // Keep disjoint color and depth regions for each time sample.
  function flight(t,steps) {
    copy(scene,base,true);
    bind(4,base.tex);
    bind(13,base.z);
    pass(subframe);
    gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    const w=subframe.w/3,h=subframe.h/2;
    for(let i=0;i<steps;i++){
      const shutter=.315*Math.min(1,Math.sqrt(steps/6));
      view(t+(shutter/24)*((i+.5)/steps-.5),false,i);
      gl.useProgram(program.light);
      gl.uniform1i(farField,0);
      pass(local);gl.clear(gl.DEPTH_BUFFER_BIT);
      draw(wing,moth);
      pass(subframe);
      gl.viewport(i%3*w,Math.floor(i/3)*h,w,h);
      gl.useProgram(program.surface);
      draw(wing);
    }
    view(t);
    gl.disable(gl.DEPTH_TEST);
    pass(image);
    bind(6,subframe.tex);
    gl.useProgram(program.expose);
    gl.uniform1i(shutterCount,steps);
    quad(program.expose);
  }
  function render(time,steps=6){
    const t=Math.max(.5/24,Math.min(30-.5/24,time));
    const onLeaf=t<23.5,inWoods=t>=19.75,opening=t<4.5;
    view(t);
    gl.enable(gl.DEPTH_TEST);
    gl.useProgram(program.light);
    gl.uniform1i(farField,0);
    pass(local);gl.clear(gl.DEPTH_BUFFER_BIT);
    draw(wing,moth);
    if(onLeaf)draw(fern,dew);
    if(inWoods){
      gl.uniform1i(farField,1);
      pass(canopy);gl.clear(gl.DEPTH_BUFFER_BIT);
      draw(branches);
    }
    bind(2,forest.tex); bind(4,forest.tex);bind(13,local.tex);
    if(opening){
      // Re-render the scene through the rear interface of the moving drop.
      backdrop(t,wet,true);
      draw(fern,understory,moth,wing);
    }
    backdrop(t,scene,false);
    bind(2,wet.tex);
    if(onLeaf)draw(dew,fern);
    if(t<23.92)draw(understory);
    if(inWoods)draw(branches);
    draw(moth);
    if(t<23.5)draw(pile);
    const moving=t>=20.7083&&steps>1;
    if(!moving){
      // Transmit the scene beneath the four ocelli.
      copy(scene,base);
      bind(4,base.tex);
      draw(wing);
    }
    gl.bindVertexArray(null);
    gl.useProgram(program.motes);gl.depthMask(false);
    gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,7500);
    gl.disable(gl.BLEND);gl.depthMask(true);gl.disable(gl.DEPTH_TEST);
    if(moving){
      gl.enable(gl.DEPTH_TEST);
      flight(t,steps);
    }else if(samples)copy(scene,image);
    let prev=image;
    levels.forEach((level,i)=>{
      bind(6,prev.tex);pass(level);quad(program.reduce);
      bind(7+i,level.tex);prev=level;
    });
    bind(6,image.tex);pass(null);quad(program.print);
  }
  // Limit outstanding work when the score advances faster than the device.
  const queue=[];
  function available(){
    while(queue.length){
      const status=gl.clientWaitSync(queue[0],0,0);
      if(status===gl.TIMEOUT_EXPIRED)break;
      gl.deleteSync(queue.shift());
    }
    return queue.length<2;
  }
  function submit(t,n){
    render(t,n);
    const fence=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0);
    if(fence)queue.push(fence);
    gl.flush();
  }
  return {render:submit,resize,available};
}
