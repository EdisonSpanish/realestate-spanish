/* Spanish for Real Estate — interactivos (sin dependencias; formatearErrores MAX 10000) */
(function(){
'use strict';
var $=function(s,r){return (r||document).querySelector(s)};
var $$=function(s,r){return Array.prototype.slice.call((r||document).querySelectorAll(s))};
var h=function(tag,attrs,kids){var e=document.createElement(tag);for(var k in (attrs||{})){if(k==='class')e.className=attrs[k];else if(k==='html')e.innerHTML=attrs[k];else if(k==='text')e.textContent=attrs[k];else e.setAttribute(k,attrs[k]);}(kids||[]).forEach(function(c){if(c)e.appendChild(typeof c==='string'?document.createTextNode(c):c)});return e};
var shuffle=function(a){a=a.slice();for(var i=a.length-1;i>0;i--){var j=Math.floor(Math.random()*(i+1));var t=a[i];a[i]=a[j];a[j]=t}return a};
var norm=function(s){return String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'')};

/* ---------- progreso ---------- */
var KEY='realestate-muestra-v1';
function load(){try{return JSON.parse(localStorage.getItem(KEY)||'{}')}catch(e){return {}}}
function save(o){try{localStorage.setItem(KEY,JSON.stringify(o))}catch(e){}}
function marcar(id,v){var o=load();o[id]=v;save(o)}
function leer(id){return load()[id]}

/* ---------- voz ---------- */
var voz=null,haySintesis=('speechSynthesis' in window);
function elegirVoz(){if(!haySintesis)return;var vs=speechSynthesis.getVoices();voz=null;['es-MX','es-US','es-419','es-CO','es-AR','es'].some(function(p){var v=vs.filter(function(x){return x.lang.replace('_','-').indexOf(p)===0})[0];if(v){voz=v;return true}});}
if(haySintesis){elegirVoz();speechSynthesis.onvoiceschanged=elegirVoz}
/* --- voz de palabras y frases: MP3 grabados (Chatterbox es_mx_f1) con respaldo a la voz del navegador --- */
var MAPA_PAL=null,MAPA_COLA=null,palSeq=0;
function normPal(t){return String(t).replace(/\u270e/g,'').replace(/\s+/g,' ').trim()}
function cargarMapaPal(cb){MAPA_PAL=MAPA_PAL||{};cb()}
/* Si el texto entero está en el mapa, un solo MP3. Si no, intenta encadenar trozos
   (constructor de receta; «¿Le duele X? Me duele X.»). Si falta algún trozo, null → TTS. */
function trozosPal(t){
  var k=normPal(t),f=MAPA_PAL[k];if(f)return [{t:k,f:f}];
  var partes=k.match(/[^.,;?!]+[.,;?!]?/g)||[],out=[];
  for(var i=0;i<partes.length;i++){var p=partes[i].trim();if(!p)continue;f=MAPA_PAL[p];if(!f)return null;out.push({t:p,f:f})}
  return out.length?out:null}
cargarMapaPal(function(){});
function hablarTTS(t){if(!haySintesis){return}speechSynthesis.cancel();var u=new SpeechSynthesisUtterance(t);u.lang=voz?voz.lang:'es-MX';if(voz)u.voice=voz;u.rate=.85;speechSynthesis.speak(u)}
function hablar(t){
  var mi=++palSeq;if(haySintesis)speechSynthesis.cancel();if(actual){actual.pause();actual.onended=null;actual=null}
  cargarMapaPal(function(){
    if(mi!==palSeq)return;
    var tr=trozosPal(t);if(!tr){hablarTTS(t);return}
    (function sig(i){if(mi!==palSeq||i>=tr.length)return;
      reproducir('audio/palabras/'+tr[i].f,function(err){
        if(mi!==palSeq)return;
        if(err){hablarTTS(tr.slice(i).map(function(x){return x.t}).join(' '));return}
        setTimeout(function(){sig(i+1)},120)})})(0)})}
if(!haySintesis)document.documentElement.classList.add('sin-voz-tts');

/* ---------- audio ---------- */
var actual=null;
function reproducir(src,onend){
  if(actual){actual.pause();actual.onended=null}
  var a=new Audio(src);actual=a;a.onended=function(){actual=null;if(onend)onend()};a.onerror=function(){actual=null;if(onend)onend(true)};
  var p=a.play();if(p&&p.catch)p.catch(function(){actual=null;if(onend)onend(true)});return a}

/* ---------- diálogo ---------- */
function iniciarDialogo(){
  var lista=$('.burbujas');if(!lista)return;
  var lineas=$$('.linea',lista),parar=false,btn=$('#escuchar-todo'),btnEn=$('#alternar-en');
  var tieneAudio=lista.getAttribute('data-audio')==='si';
  function quitar(){lineas.forEach(function(l){l.classList.remove('sonando')})}
  function decir(l,cb){quitar();l.classList.add('sonando');var src=l.getAttribute('data-src'),txt=$('.es',l).textContent;
    var fin=function(){l.classList.remove('sonando');if(cb)cb()};
    if(tieneAudio&&src){reproducir(src,function(err){if(err&&haySintesis){hablar(txt);setTimeout(fin,2500)}else fin()})}
    else{hablar(txt);setTimeout(fin,Math.max(1800,txt.length*70))}}
  lineas.forEach(function(l){var b=$('.son',l);if(b)b.addEventListener('click',function(){parar=true;decir(l)})});
  if(btn)btn.addEventListener('click',function(){
    if(btn.getAttribute('data-estado')==='on'){parar=true;if(actual){actual.pause();actual=null}if(haySintesis)speechSynthesis.cancel();quitar();btn.setAttribute('data-estado','off');btn.textContent='▶ Escuchar el diálogo';return}
    parar=false;btn.setAttribute('data-estado','on');btn.textContent='■ Detener';var i=0;
    (function sig(){if(parar||i>=lineas.length){btn.setAttribute('data-estado','off');btn.textContent='▶ Escuchar el diálogo';quitar();return}var l=lineas[i++];l.scrollIntoView({block:'nearest',behavior:'smooth'});decir(l,function(){setTimeout(sig,380)})})();
  });
  if(btnEn)btnEn.addEventListener('click',function(){var s=lista.classList.toggle('solo-es');btnEn.setAttribute('aria-pressed',s?'true':'false');btnEn.textContent=s?'Mostrar inglés':'Ocultar inglés'});
}

/* ---------- frases (flip) ---------- */
/* frases-dir v1: interruptor ES→EN / EN→ES (se recuerda en localStorage «medical:frases-dir»). En EN→ES se ve el inglés,
   el alumno dice o escribe la frase en español (campo opcional, sin nota) y al destapar aparece el español con su audio. */
var DIR_CLAVE='realestate:muestra-frases-dir';
function dirFrases(){try{return localStorage.getItem(DIR_CLAVE)==='en-es'?'en-es':'es-en'}catch(e){return 'es-en'}}
function iniciarFrases(){
  var APL=[];
  $$('.frases').forEach(function(cont){iniciarFrasesBloque(cont,APL)});
}
function iniciarFrasesBloque(cont,APL){
  function oirFrase(f){var src=f.getAttribute('data-src');if(src)reproducir(src,function(err){if(err)hablar($('.f-es',f).textContent)});else hablar($('.f-es',f).textContent)}
  var tarjetas=$$('.flip',cont);
  tarjetas.forEach(function(f){
    var b=$('.flip-btn',f),son=$('.son-f',f);
    b.setAttribute('data-aria-es-en',b.getAttribute('aria-label')||'');
    b.addEventListener('click',function(e){if(e.target.closest('.son-f'))return;var v=f.classList.toggle('vuelta');b.setAttribute('aria-pressed',v?'true':'false');
      if(v&&cont.classList.contains('inv'))oirFrase(f)});
    if(son)son.addEventListener('click',function(e){e.stopPropagation();oirFrase(f)});
  });
  if(!tarjetas.length||cont.getAttribute('data-dir-listo'))return;
  cont.setAttribute('data-dir-listo','1');
  var ayuda=cont.previousElementSibling,ayudaEs=ayuda&&ayuda.classList.contains('ayuda')?ayuda.textContent:null;
  /* cada tarjeta: copia del inglés en el frente y del español en el dorso (solo se ven en EN→ES), más el campo para el intento */
  tarjetas.forEach(function(f,n){
    var fr=$('.frente',f),dr=$('.dorso',f),es=$('.f-es',f),en=$('.f-en',f);if(!fr||!dr||!es||!en)return;
    var numero=n+1;
    var enF=h('p',{class:'f-en-frente',text:en.textContent});fr.insertBefore(enF,$('.pista',fr));
    var pe=es.cloneNode(true);$$('.lapiz',pe).forEach(function(x){x.parentNode.removeChild(x)});
    var esD=h('p',{class:'f-es-dorso',text:pe.textContent.trim()});dr.appendChild(esD);
    var pista=h('span',{class:'pista pista-inv',text:'Dila o escríbela en español · pulsa para ver la respuesta'});fr.appendChild(pista);
    var cel=h('div',{class:'flip-cel'});f.parentNode.insertBefore(cel,f);cel.appendChild(f);
    var campo=h('div',{class:'intento'});
    var inp=h('input',{type:'text',class:'intento-txt',placeholder:'Tu intento en español (opcional)',autocomplete:'off',autocapitalize:'off',spellcheck:'false','aria-label':'Frase '+numero+': escribe tu intento en español (opcional)'});
    inp.addEventListener('keydown',function(e){if(e.key==='Enter'){e.preventDefault();if(!f.classList.contains('vuelta'))$('.flip-btn',f).click()}});
    campo.appendChild(inp);cel.appendChild(campo);
  });
  var barra=h('div',{class:'frases-dir',role:'group','aria-label':'Dirección de las tarjetas'});
  var bEs=h('button',{class:'btn sec dir-btn',type:'button','data-dir':'es-en',text:'ES → EN'}),bEn=h('button',{class:'btn sec dir-btn',type:'button','data-dir':'en-es',text:'EN → ES'});
  var nota=h('span',{class:'dir-nota'});
  barra.appendChild(bEs);barra.appendChild(bEn);barra.appendChild(nota);
  cont.parentNode.insertBefore(barra,cont);
  function aplicar(d){
    var inv=d==='en-es';cont.classList.toggle('inv',inv);
    [bEs,bEn].forEach(function(x){var on=x.getAttribute('data-dir')===d;x.setAttribute('aria-pressed',on?'true':'false');x.classList.toggle('activo',on)});
    nota.textContent=inv?'Ves el inglés: dilo o escríbelo en español y destapa la tarjeta.':'Ves el español: pulsa la tarjeta para ver el inglés.';
    if(ayuda&&ayudaEs!==null)ayuda.textContent=inv?'Mira la frase en inglés. Intenta decirla o escribirla en español; después pulsa la tarjeta para ver el español y oírlo. Pulsa 🔊 para repetir el audio.':ayudaEs;
    tarjetas.forEach(function(f,n){
      f.classList.remove('vuelta');var b=$('.flip-btn',f);b.setAttribute('aria-pressed','false');
      var inp=$('.intento-txt',f.parentNode);if(inp)inp.value='';
      var en=$('.f-en',f).textContent;
      b.setAttribute('aria-label',inv?('Frase '+(n+1)+' en inglés: '+en+'. Pulsa para ver la frase en español'):b.getAttribute('data-aria-es-en'));
    });
    }
  APL.push(aplicar);
  [bEs,bEn].forEach(function(x){x.addEventListener('click',function(){var d=x.getAttribute('data-dir');if(d===dirFrases()&&cont.classList.contains('inv')===(d==='en-es'))return;
    try{localStorage.setItem(DIR_CLAVE,d)}catch(e){}
    try{if(actual){actual.pause();actual=null}if(haySintesis)speechSynthesis.cancel()}catch(e){}
    APL.forEach(function(f){f(d)})})});
  aplicar(dirFrases());
}

/* ---------- escena interactiva ---------- */
function iniciarEscenas(){
  $$('.escena-int').forEach(function(sc){
    var pts=JSON.parse(sc.getAttribute('data-pts')),cuerpo=sc.getAttribute('data-cuerpo')==='1';
    var puntos=$$('.punto',sc),tarjeta=$('.tarjeta-palabra',sc),modo='explorar',reto=null,aciertos=0,cola=[],idx=0,intentoMal=false,bloqueado=false,tReto=null;
    var barra=$('.reto-barra',sc),preg=$('.pregunta',barra),retro=$('.retro',barra),marc=$('.marcador',barra),dial=$('.dialogo-corp',sc);
    function mostrar(i){var p=pts[i];puntos.forEach(function(x,j){x.classList.toggle('sel',j===i)});
      tarjeta.innerHTML='';tarjeta.appendChild(h('p',{class:'pre'},['Palabra '+(i+1)+' de '+pts.length]));tarjeta.appendChild(h('p',{class:'pal',text:p.es}));tarjeta.appendChild(h('p',{class:'tr',text:p.en}));
      var b=h('button',{class:'son-mini','aria-label':'Escuchar '+p.es,type:'button',text:'🔊'});b.addEventListener('click',function(){hablar(p.es)});tarjeta.appendChild(b);
      if(cuerpo&&dial){var art=p.es.split(' ')[0],plural=(art==='los'||art==='las');var v=plural?'duelen':'duele';
        var q='¿Le '+v+' '+p.es+'?',a='Me '+v+' '+p.es+'.';dial.innerHTML='';
        var L=function(cls,src,txt){var m=h('div',{class:'mini '+cls},[h('img',{class:'avatar',src:src,alt:'',width:'40',height:'40'}),h('div',{class:'b',text:txt})]);return m};
        dial.appendChild(L('','img/avatars/ramirez.webp',q));dial.appendChild(L('der',sc.getAttribute('data-pac')||'img/avatars/ortiz.webp',a));
        setTimeout(function(){hablar(q+' '+a)},50);}
      else hablar(p.es);}
    function later(fn,ms){if(tReto)clearTimeout(tReto);tReto=setTimeout(function(){tReto=null;fn()},ms)}
    function textoFin(){return '✔ '+aciertos+' de '+cola.length+' a la primera'}
    function arrancarReto(){
      if(tReto){clearTimeout(tReto);tReto=null}
      cola=shuffle(pts.map(function(_,i){return i}));idx=0;aciertos=0;intentoMal=false;bloqueado=false;
      puntos.forEach(function(p){p.classList.remove('bien','mal','sel')});
      tarjeta.innerHTML='<p class="pre">Modo reto</p><p class="tr">Haz clic en la imagen, no en la lista.</p>';
      nuevaPregunta();}
    function nuevaPregunta(){
      if(idx>=cola.length){
        bloqueado=true;preg.textContent='¡Reto terminado!';retro.textContent='';retro.className='retro';
        marc.textContent=textoFin();tarjeta.innerHTML='';tarjeta.appendChild(h('p',{class:'pre',text:textoFin()}));
        var b=h('button',{class:'btn',type:'button',text:'Jugar otra vez'});b.addEventListener('click',arrancarReto);tarjeta.appendChild(b);return}
      reto=cola[idx];intentoMal=false;bloqueado=false;
      preg.textContent=cuerpo?('¿Dónde le duele? → '+pts[reto].es):('Encuentra: '+pts[reto].es);
      retro.textContent='';retro.className='retro';marc.textContent='Palabra '+(idx+1)+' de '+cola.length;}
    function irModo(m){modo=m;$$('.modos button',sc).forEach(function(b){b.setAttribute('aria-pressed',b.getAttribute('data-modo')===m?'true':'false')});
      barra.hidden=(m!=='reto');if(dial&&m==='reto')dial.innerHTML='';
      puntos.forEach(function(p){p.classList.remove('bien','mal','sel');p.classList.toggle('oculto-num',m==='reto'&&sc.getAttribute('data-ocultar')==='1')});
      if(m==='reto')arrancarReto();else{if(tReto){clearTimeout(tReto);tReto=null}bloqueado=false;tarjeta.innerHTML='<p class="pre">Modo explorar</p><p class="tr">Haz clic en un número para ver y oír la palabra.</p>'}}
    $$('.modos button',sc).forEach(function(b){b.addEventListener('click',function(){irModo(b.getAttribute('data-modo'))})});
    puntos.forEach(function(p,i){p.addEventListener('click',function(){
      if(modo==='explorar'){mostrar(i);return}
      if(bloqueado)return;
      if(i===reto){if(!intentoMal)aciertos++;bloqueado=true;p.classList.add('bien');retro.textContent='¡Muy bien!';retro.className='retro ok';sonido(true);hablar(pts[i].es);idx++;later(function(){p.classList.remove('bien');nuevaPregunta()},900)}
      else{intentoMal=true;p.classList.add('mal');retro.textContent='Esa es '+pts[i].es+'. Prueba otra vez.';retro.className='retro mal';sonido(false);setTimeout(function(){p.classList.remove('mal')},500)}});});
    $$('.panel-escena li button',sc).forEach(function(b,i){b.addEventListener('click',function(){if(modo==='explorar')mostrar(i)})});
    irModo('explorar');
  });
  // pestañas frente/espalda
  $$('.tabs-cuerpo').forEach(function(t){var btns=$$('button',t),sec=$$('.escena-int',t.parentNode);btns.forEach(function(b){b.addEventListener('click',function(){btns.forEach(function(x){x.setAttribute('aria-selected',x===b?'true':'false')});sec.forEach(function(s){s.hidden=(s.id!==b.getAttribute('data-ir'))})})})});
}

/* ---------- ejercicios ---------- */
/* sonidos-ejercicios v1 */
var SON_CLAVE = 'realestate:sonido', sonCtx = null;
function sonidoActivo() { try { return localStorage.getItem(SON_CLAVE) !== 'off'; } catch (e) { return true; } }
// correcto: arpegio ascendente suave (do–mi–sol–do); incorrecto: dos notas graves y cortas, sin estridencia
function sonido(ok) {
  if (!sonidoActivo()) return;
  try {
    var AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    sonCtx = sonCtx || new AC();
    if (sonCtx.state === 'suspended' && sonCtx.resume) sonCtx.resume();
    var t0 = sonCtx.currentTime + 0.02, sal = sonCtx.createGain();
    sal.gain.value = ok ? 0.20 : 0.16; sal.connect(sonCtx.destination);
    var notas = ok ? [[523.25, 0, 0.32], [659.25, 0.07, 0.32], [783.99, 0.14, 0.34], [1046.5, 0.21, 0.5]]
                   : [[246.94, 0, 0.2], [196.00, 0.13, 0.34]];
    notas.forEach(function (n) {
      [['sine', 1], ['triangle', ok ? 0.25 : 0.35]].forEach(function (capa) {
        var o = sonCtx.createOscillator(), g = sonCtx.createGain(), t = t0 + n[1];
        o.type = capa[0]; o.frequency.setValueAtTime(n[0], t);
        if (!ok) o.frequency.exponentialRampToValueAtTime(n[0] * 0.94, t + n[2]);
        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(capa[1], t + 0.015);
        g.gain.exponentialRampToValueAtTime(0.0001, t + n[2]);
        o.connect(g); g.connect(sal); o.start(t); o.stop(t + n[2] + 0.05);
      });
    });
  } catch (e) {}
}
function cambiarSonido(b) {
  var on = !sonidoActivo();
  try { localStorage.setItem(SON_CLAVE, on ? 'on' : 'off'); } catch (e) {}
  b.setAttribute('aria-pressed', String(on)); b.textContent = on ? '🔊' : '🔇';
  b.title = on ? 'Sound effects: on (tap to mute)' : 'Sound effects: off (tap to turn on)';
  if (on) sonido(true);
}
// botón 🔊/🔇 junto al título de los ejercicios (se pone cuando aparecen los ejercicios, también tras el login)
function crearBotonSonido() {
  var on = sonidoActivo();
  var b = document.createElement('button'); b.type = 'button'; b.className = 'son-efectos';
  b.style.cssText = 'font:inherit;font-size:1.15rem;line-height:1;background:none;border:0;cursor:pointer;min-width:44px;min-height:44px;border-radius:50%;vertical-align:middle;margin-left:.4rem';
  b.setAttribute('aria-pressed', String(on)); b.setAttribute('aria-label', 'Sound effects');
  b.title = on ? 'Sound effects: on (tap to mute)' : 'Sound effects: off (tap to turn on)'; b.textContent = on ? '🔊' : '🔇';
  b.addEventListener('click', function () { cambiarSonido(b); });
  return b;
}
  /* ---------- registro de errores para «Progreso web» (máx. 10000 chars, JSON válido) ---------- */
  function limpiarTxtErr(s, max) {
    var t = String(s == null ? '' : s).replace(/\s+/g, ' ').trim();
    return max && t.length > max ? t.slice(0, Math.max(1, max - 1)) + '…' : t;
  }
  function formatearErrores(lista, prefijo) {
    try {
      var MAX = 10000;
      var pre = prefijo ? limpiarTxtErr(prefijo) : '';
      var arr = Array.isArray(lista) ? lista.filter(Boolean) : [];
      function obj(it, lim) {
        return {
          n: typeof it.n === 'number' ? it.n : (+it.n || 0),
          pregunta: limpiarTxtErr(it.pregunta, lim[0]) || '(sin enunciado)',
          respuesta: limpiarTxtErr(it.respuesta, lim[1]) || '(sin respuesta)',
          correcta: limpiarTxtErr(it.correcta, lim[2]) || '(sin dato)'
        };
      }
      if (!arr.length) {
        var sin = pre ? (pre + ' | sin errores') : 'sin errores';
        return sin.length <= MAX ? sin : limpiarTxtErr(pre, MAX - 14) + ' | sin errores';
      }
      var sep = pre ? ' | errores: ' : 'errores: ';
      var reserva = 150;
      if (pre && pre.length + sep.length + reserva > MAX) pre = limpiarTxtErr(pre, Math.max(24, MAX - sep.length - reserva));
      var base = pre + sep;
      var niveles = [[200, 120, 120], [120, 80, 80]];
      for (var k = 0; k < niveles.length; k++) {
        var todo = arr.map(function (it) { return obj(it, niveles[k]); });
        var cand = base + JSON.stringify(todo);
        if (cand.length <= MAX) return cand;
      }
      var packed = [];
      for (var i = 0; i < arr.length; i++) {
        var next = packed.concat([obj(arr[i], niveles[1])]);
        if ((base + JSON.stringify(next)).length <= MAX) packed = next;
        else break;
      }
      if (!packed.length) {
        var uno = [obj(arr[0], [48, 28, 28])];
        if ((base + JSON.stringify(uno)).length <= MAX) packed = uno;
        else packed = [obj(arr[0], [28, 18, 18])];
      }
      return base + JSON.stringify(packed);
    } catch (e) { return null; }
  }

function mensajeConPista(msg,it){return (typeof it.pista==='string'&&it.pista.trim())?msg+' Pista: '+it.pista.trim():msg}
function ejercicios(){
  var progUnidad=document.body.getAttribute('data-unidad');
  $$('.ejercicio').forEach(function(box){
    var d=JSON.parse(box.getAttribute('data-ex')),id=box.id,cuerpo=$('.ej-cuerpo',box);
    var total=0,ok=0,res=h('p',{class:'resultado','aria-live':'polite'}),malos={},avisado=false;
    function fallo(n,preg,resp,corr){if(!malos[n])malos[n]={n:n+1,pregunta:preg||'',respuesta:resp||'',correcta:corr||''}}
    /* avisa al módulo de acceso (una vez por ejercicio): con sesión de alumno guarda una fila en «Progreso web»; aciertos = a la primera */
    function anuncia(){return;avisado=true;var lista=Object.keys(malos).sort(function(a,b){return +a-+b}).map(function(k){return malos[k]}),h1=$('main h1'),u=progUnidad||(id.match(/^u(\d+)/)||[])[1]||'';
      try{document.dispatchEvent(new CustomEvent('ejercicio:terminado',{detail:{ejercicio:id,titulo:d.title||'',numero:+(id.match(/ex(\d+)$/)||[])[1]||0,aciertos:Math.max(0,total-lista.length),total:total,tema:'unidad-'+u,tema_titulo:'Unidad '+u+(h1?' · '+h1.textContent.trim():''),detalles:(function(){try{if(typeof formatearErrores==='function'){var s=formatearErrores(lista);if(s!=null)return s}}catch(e){}return lista.length?('errores antes de acertar en: '+lista.map(function(x){return x&&x.n!=null?x.n:x}).join(', ')):'sin errores'})()}}))}catch(e){}}
    function termina(){var hecho=(ok>=total&&total>0);res.textContent=hecho?'✔ Completado: '+ok+' de '+total+'.':ok+' de '+total+' bien. Puedes repetir.';if(hecho){box.classList.add('hecho');marcar(id,1);anuncia()}}
    function elecciones(items,opts){
      total=items.length;
      items.forEach(function(it,n){
        var fila=h('div',{class:'item'}),ops=h('div',{class:'opciones'}),fb=h('p',{class:'fb','aria-live':'polite'});
        var cab=h('div',{class:'t'},[document.createTextNode((n+1)+'. '+it.t)]);
        if(it.say){var sb=h('button',{class:'btn sec',type:'button','aria-label':'Escuchar',text:'🔊 Escuchar',style:'margin-left:.5rem;min-height:40px'});sb.addEventListener('click',function(){hablar(it.say)});cab.appendChild(sb);if(!haySintesis)cab.appendChild(h('div',{class:'ayuda',text:'«'+it.say+'»'}))}
        if(it.img){var S=d.zoom||2.4;cab.appendChild(h('div',{class:'zoom'},[h('img',{src:it.img,alt:'Detalle de la escena',style:'width:'+(S*100)+'%;left:'+(50-S*it.x)+'%;top:'+(50-S*it.y)+'%'}),h('span',{class:'mira'})]))}
        fila.appendChild(cab);
        var lista=shuffle(it.o);var done=false;
        lista.forEach(function(o){var b=h('button',{class:'op',type:'button',text:o});b.addEventListener('click',function(){if(done)return;
          if(o===it.a){done=true;b.classList.add('bien');fila.classList.add('bien');fb.textContent='✔ '+(it.fb||'');fb.className='fb ok';sonido(true);ok++;termina()}
          else{fallo(n,(it.say?'[audio] '+it.say+(it.t?' · '+it.t:''):(it.img?'[imagen] ':'')+(it.t||'')),o,it.a);b.classList.add('mal');fila.classList.add('mal');fb.textContent=mensajeConPista('✘ Prueba otra vez.',it);fb.className='fb mal';sonido(false);setTimeout(function(){b.classList.remove('mal');fila.classList.remove('mal')},700)}});ops.appendChild(b)});
        fila.appendChild(ops);fila.appendChild(fb);cuerpo.appendChild(fila)});
    }
    if(['completar','situaciones','corregir','contexto','escuchar','imagen'].indexOf(d.kind)>-1){elecciones(d.items)}
    else if(d.kind==='vf'){
      var items=d.items.map(function(x){return {t:x.t,o:['Verdadero','Falso'],a:x.a?'Verdadero':'Falso',fb:x.fb,pista:x.pista}});elecciones(items)}
    else if(d.kind==='relacionar'){
      total=d.pairs.length;var rights=shuffle(d.pairs.map(function(p){return p[1]}));
      d.pairs.forEach(function(p,n){var fila=h('div',{class:'item'}),fb=h('p',{class:'fb'}),sel=h('select',{'aria-label':'Respuesta para '+p[0]});
        sel.appendChild(h('option',{value:'',text:'— elige —'}));rights.forEach(function(r){sel.appendChild(h('option',{value:r,text:r}))});
        var done=false;sel.addEventListener('change',function(){if(done||!sel.value)return;if(sel.value===p[1]){done=true;sel.disabled=true;fila.classList.remove('mal');fila.classList.add('bien');fb.textContent='✔';fb.className='fb ok';sonido(true);ok++;termina()}else{fallo(n,p[0],sel.value,p[1]);fila.classList.add('mal');fb.textContent='✘ Prueba otra vez.';fb.className='fb mal';sonido(false);sel.value=''}});
        fila.appendChild(h('div',{class:'t',text:(n+1)+'. '+p[0]}));fila.appendChild(sel);fila.appendChild(fb);cuerpo.appendChild(fila)});
    }
    else if(d.kind==='clasificar'){
      total=d.items.length;d.items.forEach(function(it,n){var fila=h('div',{class:'item'}),ops=h('div',{class:'cat-botones'}),fb=h('p',{class:'fb'});fila.appendChild(h('div',{class:'t',text:(n+1)+'. '+it.t}));var done=false;
        d.cats.forEach(function(c){var b=h('button',{class:'op',type:'button',text:c});b.addEventListener('click',function(){if(done)return;if(c===it.a){done=true;b.classList.add('bien');fila.classList.add('bien');fb.textContent='✔';fb.className='fb ok';sonido(true);ok++;termina()}else{fallo(n,it.t,c,it.a);b.classList.add('mal');fila.classList.add('mal');fb.textContent=mensajeConPista('✘ Prueba otra vez.',it);fb.className='fb mal';sonido(false);setTimeout(function(){b.classList.remove('mal');fila.classList.remove('mal')},700)}});ops.appendChild(b)});
        fila.appendChild(ops);fila.appendChild(fb);cuerpo.appendChild(fila)});
    }
    else if(d.kind==='ordenar'){
      total=1;var n=d.steps.length,orden=shuffle(d.steps.map(function(_,i){return i})),lista=h('ol',{class:'ord-lista'});
      var comprobar=h('button',{class:'btn',type:'button',text:'Comprobar'}),mezclar=h('button',{class:'btn sec',type:'button',text:'Mezclar otra vez'});
      function pinta(chk){lista.innerHTML='';orden.forEach(function(idx,pos){var li=h('li');if(chk)li.className=(idx===pos)?'bien':'mal';li.appendChild(h('span',{class:'pos',text:String(pos+1)}));li.appendChild(h('span',{class:'linea-o',text:d.steps[idx]}));
        var bt=h('span',{class:'ord-btns'});var up=h('button',{type:'button','aria-label':'Subir',text:'↑'}),dn=h('button',{type:'button','aria-label':'Bajar',text:'↓'});
        up.addEventListener('click',function(){if(pos>0){var t=orden[pos-1];orden[pos-1]=orden[pos];orden[pos]=t;pinta(false)}});
        dn.addEventListener('click',function(){if(pos<n-1){var t=orden[pos+1];orden[pos+1]=orden[pos];orden[pos]=t;pinta(false)}});bt.appendChild(up);bt.appendChild(dn);li.appendChild(bt);lista.appendChild(li)})}
      // evitar orden ya correcto
      if(orden.every(function(v,i){return v===i}))orden.push(orden.shift());
      pinta(false);
      comprobar.addEventListener('click',function(){pinta(true);var bien=orden.filter(function(v,i){return v===i}).length;if(bien===n){ok=1}else{ok=0;fallo(0,'Ordenar: '+(d.title||''),orden.map(function(idx){return limpiarTxtErr(d.steps[idx])}).join(' / '),d.steps.map(function(s){return limpiarTxtErr(s)}).join(' / '))}
        res.textContent=(bien===n)?'✔ ¡Orden correcto!':bien+' de '+n+' en su lugar. Mueve las líneas con ↑ ↓.';sonido(bien===n);if(bien===n){box.classList.add('hecho');marcar(id,1);anuncia()}});
      mezclar.addEventListener('click',function(){orden=shuffle(orden);pinta(false);res.textContent=''});
      var z=h('div',{class:'ordenar-zona'},[lista,h('div',{class:'controles'},[comprobar,mezclar])]);cuerpo.appendChild(z);
    }

    else if(d.kind==='escribir'){
      total=d.items.length;
      d.items.forEach(function(it,n){
        var fila=h('div',{class:'item'}),inp=h('input',{type:'text',class:'campo','aria-label':'Tu respuesta',autocomplete:'off',autocapitalize:'off',spellcheck:'false'}),bt=h('button',{class:'btn',type:'button',text:'Comprobar'}),ver=h('button',{class:'btn sec',type:'button',text:'Ver respuesta',hidden:'hidden'}),fb=h('p',{class:'fb','aria-live':'polite'}),done=false,fallos=0;
        var limpia=function(s){return norm(s).replace(/[¿?¡!.,;:«»"]/g,'').replace(/\s+/g,' ').trim()};
        /* forma correcta completa de lo que se aceptó (tildes, ñ, ¿¡, puntuación final): la mejor entre fb y las variantes aceptadas */
        function forma(v){var lv=limpia(v);if(limpia(it.fb)===lv)return it.fb;
          var c=it.a.concat([it.fb]).filter(function(a){return limpia(a)===lv});if(!c.length)return it.fb;
          var pt=function(a){return (a.match(/[^\u0000-\u007f]/g)||[]).length*2+(a.match(/[¿?¡!.]/g)||[]).length};
          c.sort(function(x,y){return pt(y)-pt(x)});var f=c[0].trim();
          f=f.charAt(0).toUpperCase()+f.slice(1);
          if(!/[.?!]$/.test(f))f+=/^¿/.test(f)?'?':(/^¡/.test(f)?'!':'.');
          return f}
        function comprobar(){if(done)return;var v=inp.value;if(!v.trim())return;var ok1=it.a.some(function(a){return limpia(a)===limpia(v)})||limpia(it.fb)===limpia(v);
          if(ok1){done=true;inp.disabled=true;fila.classList.remove('mal');fila.classList.add('bien');
            var fm=forma(v),exacto=v.trim().replace(/\s+/g,' ').toLowerCase()===fm.toLowerCase();
            /* se acepta sin perder punto aunque falten tildes, ñ, ¿ ¡ o el punto final; si difiere, se muestra suave la forma completa */
            if(exacto){fb.textContent='✔ '+it.fb}
            else{fb.textContent='✔ Correcto';fb.appendChild(h('span',{class:'forma',text:' · Se escribe: '+fm}))}
            fb.className='fb ok';sonido(true);ok++;termina()}
          else{fallos++;fallo(n,it.t,v.trim(),it.fb||(it.a&&it.a[0])||'');fila.classList.add('mal');fb.textContent=mensajeConPista('✘ Casi. Prueba otra vez.',it);fb.className='fb mal';sonido(false);if(fallos>=2)ver.hidden=false}}
        bt.addEventListener('click',comprobar);inp.addEventListener('keydown',function(e){if(e.key==='Enter')comprobar()});
        ver.addEventListener('click',function(){fb.textContent='Modelo: '+it.fb;fb.className='fb'});
        fila.appendChild(h('div',{class:'t',text:(n+1)+'. '+it.t}));fila.appendChild(h('div',{class:'campo-fila'},[inp,bt,ver]));fila.appendChild(fb);cuerpo.appendChild(fila)});
    }
    else if(d.kind==='palabras'){
      total=d.items.length;
      d.items.forEach(function(it,n){
        var fila=h('div',{class:'item'}),resp=[],banco=shuffle(it.words.map(function(w,i){return {w:w,i:i}})),zona=h('div',{class:'frase-zona','aria-live':'polite'}),bank=h('div',{class:'frase-banco'}),fb=h('p',{class:'fb','aria-live':'polite'}),done=false;
        var modelo=it.words.join(' ');
        if(banco.every(function(b,i){return b.i===i})&&banco.length>1)banco.push(banco.shift());
        function pinta(){zona.innerHTML='';bank.innerHTML='';
          resp.forEach(function(b,k){var x=h('button',{class:'ficha-p',type:'button',text:b.w});x.addEventListener('click',function(){if(done)return;banco.push(resp.splice(k,1)[0]);fila.classList.remove('mal');fb.textContent='';pinta()});zona.appendChild(x)});
          banco.forEach(function(b,k){var x=h('button',{class:'ficha-p banco',type:'button',text:b.w});x.addEventListener('click',function(){if(done)return;resp.push(banco.splice(k,1)[0]);pinta();if(!banco.length)revisa()});bank.appendChild(x)})}
        function revisa(){var s=resp.map(function(b){return b.w}).join(' ');if(s===modelo){done=true;fila.classList.add('bien');fb.textContent='✔ '+modelo+'  =  '+it.en;fb.className='fb ok';sonido(true);ok++;termina()}else{fallo(n,it.en,s,modelo);fila.classList.add('mal');fb.textContent='✘ No es el orden. Toca una palabra para quitarla.';fb.className='fb mal';sonido(false)}}
        fila.appendChild(h('div',{class:'t',text:(n+1)+'. '+it.en}));fila.appendChild(zona);fila.appendChild(bank);fila.appendChild(fb);cuerpo.appendChild(fila);pinta()});
    }
    else if(d.kind==='roleplay'){
      total=d.items.length;
      d.items.forEach(function(it,n){
        var fila=h('div',{class:'item'}),ta=h('textarea',{class:'campo',rows:'2','aria-label':'Tu respuesta (opcional)',placeholder:'Escribe o di tu respuesta en voz alta…'}),ver=h('button',{class:'btn sec',type:'button',text:'Ver modelo'}),dije=h('button',{class:'btn',type:'button',text:'✔ Lo dije',hidden:'hidden'}),mod=h('p',{class:'modelo',hidden:'hidden'}),oir=h('button',{class:'son-mini',type:'button','aria-label':'Escuchar el modelo',text:'🔊'}),done=false;
        var mic=h('button',{class:'btn sec mic-rp',type:'button',text:'🎤 Hablar','aria-pressed':'false','aria-label':'Hablar: dictar tu respuesta con el micrófono'}),est=h('span',{class:'estado-mic','aria-live':'polite'});
        ver.addEventListener('click',function(){mod.textContent=it.model;mod.hidden=false;dije.hidden=false;mod.appendChild(oir)});
        oir.addEventListener('click',function(){hablar(it.model)});
        dije.addEventListener('click',function(){if(done)return;done=true;fila.classList.add('bien');dije.disabled=true;ok++;termina()});
        mic.addEventListener('click',function(){dictarRoleplay(mic,ta,est)});
        fila.appendChild(h('div',{class:'t',text:(n+1)+'. '+it.sit}));fila.appendChild(ta);fila.appendChild(h('div',{class:'controles rp-controles',style:'margin:0'},[mic,ver,dije,est]));fila.appendChild(mod);cuerpo.appendChild(fila)});
    }
    box.appendChild(res);
    if(leer(id))box.classList.add('hecho');
  });
}

/* ---------- Mini role-play: botón 🎤 Hablar (reconocimiento de voz del navegador, Web Speech API) ---------- */
var ReconocerVoz=window.SpeechRecognition||window.webkitSpeechRecognition||null,dictadoActivo=null;
function limpiarDictado(t){return String(t||'').replace(/\s+/g,' ').trim()}
function dictarRoleplay(mic,ta,est){
  if(dictadoActivo&&dictadoActivo.mic===mic){try{dictadoActivo.rec.stop()}catch(e){}return}
  if(dictadoActivo){try{dictadoActivo.rec.stop()}catch(e){}}
  if(!ReconocerVoz){est.textContent='Tu navegador no reconoce la voz. Puedes escribir tu respuesta o decirla en voz alta.';return}
  var r;try{r=new ReconocerVoz()}catch(e){est.textContent='El micrófono no está disponible en este navegador.';return}
  r.lang='es-US';r.interimResults=true;r.maxAlternatives=1;r.continuous=false;
  var base=ta.value.replace(/\s+$/,''),final='',huboError=false,sesion={mic:mic,rec:r};
  function pintar(txt){var t=limpiarDictado(txt);ta.value=base&&t?base+' '+t:(t||base);try{ta.dispatchEvent(new Event('input',{bubbles:true}))}catch(e){}}
  function terminar(){mic.textContent='🎤 Hablar';mic.classList.remove('grabando');mic.setAttribute('aria-pressed','false');if(dictadoActivo===sesion)dictadoActivo=null}
  dictadoActivo=sesion;
  mic.textContent='⏹ Detener';mic.classList.add('grabando');mic.setAttribute('aria-pressed','true');est.textContent='Escuchando…';
  r.onresult=function(e){
    var interino='';final='';
    for(var i=0;i<e.results.length;i++){var x=e.results[i][0]?e.results[i][0].transcript:'';if(e.results[i].isFinal)final+=' '+x;else interino+=' '+x}
    pintar(final+' '+interino)};
  r.onerror=function(e){huboError=true;var k=e&&e.error;
    est.textContent=(k==='not-allowed'||k==='service-not-allowed')?'Necesito permiso para usar el micrófono.':k==='no-speech'?'No te oí. Prueba otra vez.':k==='aborted'?'':k==='audio-capture'?'No encuentro un micrófono en este dispositivo.':'No se pudo usar el micrófono. Puedes escribir tu respuesta.'};
  r.onend=function(){terminar();if(!huboError){var t=limpiarDictado(final);if(t){pintar(t);est.textContent='Oí: «'+t+'»'}else if(est.textContent==='Escuchando…')est.textContent='No te oí. Prueba otra vez.'}};
  try{r.start()}catch(e){terminar();est.textContent='No se pudo usar el micrófono. Puedes escribir tu respuesta.'}
}

/* ---------- listas de comprobación ---------- */
function checklist(){$$('.checklist input').forEach(function(c){var id=c.id;if(leer(id))c.checked=true;c.addEventListener('change',function(){marcar(id,c.checked?1:0)})})}

/* ---------- índice: progreso ---------- */
function progresoIndice(){$$('.tarjeta-u').forEach(function(t){var n=t.getAttribute('data-n'),hecho=0;var total=parseInt(t.getAttribute('data-ejercicios')||'8',10)||8;for(var k=1;k<=total;k++){if(leer('u'+n+'-ex'+k))hecho++}var i=$('.progreso-u i',t);if(i)i.style.width=(hecho*100/total)+'%';var s=$('.prog-txt',t);if(s)s.textContent=hecho?(hecho+'/'+total+' ejercicios'):''})}

var iniciado=false;
function navUnidades(){
  document.addEventListener('click',function(e){
    $$('.nav-grupo[open]').forEach(function(d){if(!d.contains(e.target))d.removeAttribute('open')});
  });
  document.addEventListener('keydown',function(e){
    if(e.key==='Escape')$$('.nav-grupo[open]').forEach(function(d){d.removeAttribute('open')});
  });
}
/* ---------- historia: mostrar/ocultar traducción al inglés (HE-210) ---------- */
function iniciarHistoria(){
  $$('.historia-latina .historia-btn-en').forEach(function(b){
    if(b.getAttribute('data-hist-listo'))return;b.setAttribute('data-hist-listo','1');
    var caja=document.getElementById(b.getAttribute('aria-controls'));if(!caja)return;
    b.addEventListener('click',function(){var abrir=caja.hidden;caja.hidden=!abrir;b.setAttribute('aria-expanded',abrir?'true':'false');b.textContent=abrir?'Ocultar inglés':'Mostrar inglés'});
  });
}
function iniciar(){
  if(iniciado||document.querySelector('script[data-acceso-bloque]'))return;
  iniciado=true;
  if(!haySintesis)document.body.classList.add('sin-voz');
  iniciarDialogo();iniciarFrases();iniciarEscenas();ejercicios();checklist();progresoIndice();navUnidades();iniciarHistoria();
  var he=$('#ejercicios h2');if(he&&!he.querySelector('.son-efectos'))he.appendChild(crearBotonSonido());
}
/* con el acceso para alumnos el contenido llega cifrado: se inicia cuando el módulo lo descifra */
document.addEventListener('DOMContentLoaded',iniciar);
document.addEventListener('acceso:contenido',iniciar);
if(document.readyState!=='loading')iniciar();
})();
