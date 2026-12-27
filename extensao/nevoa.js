/* A névoa de pontos atrás do mapa: junta em volta dos assuntos e assenta no pé da tela. Cada ponto é tinta ou papel, nunca cinza.
   Roda na placa de vídeo numa tela três vezes menor que a janela. Sem WebGL, devolve null e o mapa usa o brilho simples. */
var Nevoa = tela => {
  const gl = tela.getContext('webgl', {alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false, powerPreference: 'low-power'}); if (!gl) return null;
  const VERT = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}', FRAG = `precision highp float;
uniform sampler2D campo;uniform vec2 tam;uniform float tempo;uniform vec3 tinta;uniform float forca;
float acaso(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.y);}
float onda(vec2 p){vec2 i=floor(p),f=p-i;f=f*f*(3.-2.*f);return mix(mix(acaso(i),acaso(i+vec2(1.,0.)),f.x),mix(acaso(i+vec2(0.,1.)),acaso(i+1.),f.x),f.y);}
float nuvem(vec2 p){return onda(p)*.53+onda(p*2.1+7.3)*.29+onda(p*4.3+19.1)*.18;}
void main(){
  vec2 q=floor(gl_FragCoord.xy),u=(q+.5)/tam,p=vec2(u.x*tam.x/tam.y,u.y);
  float a=nuvem(p*2.6+vec2(tempo*.030,-tempo*.012)),b=nuvem(p*4.4+vec2(-tempo*.022,tempo*.017)+31.);
  float junto=texture2D(campo,u+(vec2(a,b)-.5)*.11).a;
  float d=junto*(.12+1.05*smoothstep(.28,.78,a*.6+b*.4));
  float morro=.02+.24*nuvem(vec2(p.x*1.5+tempo*.014,tempo*.02));
  float pe=clamp((morro-u.y)/max(morro,.001),0.,1.);
  d=max(d*.6,pe*(.08+.62*b));
  float limite=fract(dot(q,vec2(.7548776662,.5698402910)));
  gl_FragColor=d>limite+.02?vec4(tinta*forca,forca):vec4(0.);
}`;
  let usa = null, quando = performance.now() / 1000;
  function monta() {
    const prog = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]]) { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) { console.warn('[YouTube em grafo] névoa', gl.getShaderInfoLog(x)); return false; } gl.attachShader(prog, x); }
    gl.linkProgram(prog); if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return false; gl.useProgram(prog);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); const p = gl.getAttribLocation(prog, 'p'); gl.enableVertexAttribArray(p); gl.vertexAttribPointer(p, 2, gl.FLOAT, false, 0, 0);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); for (const [k, x] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, x);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); usa = Object.fromEntries(['tam', 'tempo', 'tinta', 'forca'].map(n => [n, gl.getUniformLocation(prog, n)])); gl.uniform3f(usa.tinta, 230 / 255, 225 / 255, 213 / 255); return true;
  }
  if (!monta()) return null;
  tela.addEventListener('webglcontextlost', e => { e.preventDefault(); usa = null; }); tela.addEventListener('webglcontextrestored', monta);
  // campo = onde há vídeos, numa tela pequena; sem ele, repete o último
  return (campo, forca) => {
    if (!usa) return; if (campo) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, campo); quando = performance.now() / 1000;
    gl.viewport(0, 0, tela.width, tela.height); gl.uniform2f(usa.tam, tela.width, tela.height); gl.uniform1f(usa.tempo, quando % 9000); gl.uniform1f(usa.forca, forca); gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
};
