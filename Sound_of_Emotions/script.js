const emotions = [
 {id:"happiness",name:"Happiness",icon:"✦",tag:"Light & uplifting",desc:"A bright moment filled with warmth, energy, and possibility.",color:"#f2c078",freq:523,scenario:"A joyful surprise",line:"A beautiful surprise lights up the room."},
 {id:"sadness",name:"Sadness",icon:"☂",tag:"Soft & reflective",desc:"A quiet space for memories, longing, and gentle reflection.",color:"#76a8d4",freq:220,scenario:"A quiet goodbye",line:"A familiar voice fades into the distance."},
 {id:"anger",name:"Anger",icon:"ϟ",tag:"Intense & powerful",desc:"A charged atmosphere where tension builds and energy rises.",color:"#e36f61",freq:145,scenario:"A sudden conflict",line:"A sharp argument breaks the silence."},
 {id:"fear",name:"Fear",icon:"◌",tag:"Mysterious & tense",desc:"An uncertain moment filled with suspense and alertness.",color:"#a89be5",freq:330,scenario:"A strange noise",line:"A sudden sound comes from the darkness."},
 {id:"calmness",name:"Calmness",icon:"≈",tag:"Peaceful & balanced",desc:"A gentle environment that invites stillness, breathing, and ease.",color:"#83c7b0",freq:262,scenario:"A peaceful morning",line:"Soft wind moves through a quiet garden."}
];
const scenarios=[
 {id:"fear",icon:"◌",title:"A strange noise",detail:"A sudden sound comes from the darkness.",emotion:"fear",sound:"low suspense tones and a soft impact"},
 {id:"happiness",icon:"✦",title:"A joyful surprise",detail:"A beautiful surprise lights up the room.",emotion:"happiness",sound:"bright, rising musical tones"},
 {id:"sadness",icon:"☂",title:"A quiet goodbye",detail:"A familiar voice fades into the distance.",emotion:"sadness",sound:"slow, soft and descending tones"},
 {id:"anger",icon:"ϟ",title:"A sudden conflict",detail:"A sharp argument breaks the silence.",emotion:"anger",sound:"short, tense rhythmic pulses"},
 {id:"calmness",icon:"≈",title:"A peaceful morning",detail:"Soft wind moves through a quiet garden.",emotion:"calmness",sound:"gentle sustained ambient tones"}
];
const facts={
 happiness:[["SOUND","Bright rising notes"],["VISUAL","Sun rays & sparkles"],["BODY","Open, lifted arms"]],
 sadness:[["SOUND","Slow minor melody & rain"],["VISUAL","Falling rain & ripples"],["BODY","Low, loose arms"]],
 anger:[["SOUND","Harsh, hard pulses"],["VISUAL","Heat, shockwaves & flashes"],["BODY","Tense, pushed-out arms"]],
 fear:[["SOUND","Drone, heartbeat & impact"],["VISUAL","Fog & flickering dark"],["BODY","Raised, trembling arms"]],
 calmness:[["SOUND","Long, slow tones"],["VISUAL","Breathing light & waves"],["BODY","Relaxed, steady posture"]]
};
const resultCopy={
 happiness:"You are drawn to warmth, light and shared joy. Your sound is bright, rising and full of movement.",
 sadness:"You are drawn to quiet moments, memories and reflection. Your sound is slow, soft and a little nostalgic.",
 anger:"You are drawn to strong energy and honest expression. Your sound is powerful, rhythmic and direct.",
 fear:"You are drawn to mystery and the feeling of the unknown. Your sound is tense, deep and full of suspense.",
 calmness:"You are drawn to stillness, breath and balance. Your sound is gentle, slow and peaceful."
};
function buildFx(box,id){
 if(!box||box.dataset.fx===id)return;box.dataset.fx=id;box.innerHTML="";
 const r=(a,b)=>a+Math.random()*(b-a),add=(cls,style="",html="")=>{const d=document.createElement("i");d.className=cls;d.style.cssText=style;d.innerHTML=html;box.appendChild(d)};
 if(id==="happiness"){add("fx-rays");for(let i=0;i<16;i++)add("fx-spark",`left:${r(3,97)}%;font-size:${r(10,20)}px;animation-duration:${r(4,8)}s;animation-delay:${-r(0,8)}s`,"✦")}
 if(id==="sadness"){for(let i=0;i<48;i++)add("fx-drop",`left:${r(0,100)}%;height:${r(14,32)}px;animation-duration:${r(.9,1.7)}s;animation-delay:${-r(0,2)}s`);for(let i=0;i<5;i++)add("fx-ripple",`left:${r(8,88)}%;animation-delay:${-r(0,2.4)}s`)}
 if(id==="anger"){add("fx-heat");add("fx-flash");for(let i=0;i<3;i++)add("fx-shock",`animation-delay:${-i*.7}s`)}
 if(id==="fear"){add("fx-vignette");for(let i=0;i<5;i++)add("fx-fog",`top:${r(8,80)}%;animation-duration:${r(14,24)}s;animation-delay:${-r(0,14)}s`);add("fx-heart")}
 if(id==="calmness"){add("fx-breath");for(let i=0;i<3;i++)add("fx-wave",`bottom:${i*16-10}px;opacity:${.9-i*.25};animation-delay:${-i*2.3}s`)}
}
let playTimer=null;
function setPlaying(on,ms=14500){document.querySelectorAll(".fx-layer").forEach(l=>l.classList.toggle("playing",on));clearTimeout(playTimer);if(on)playTimer=setTimeout(()=>setPlaying(false),ms)}
function toast(msg){const t=document.createElement("div");t.className="toast";t.textContent=msg;document.body.appendChild(t);setTimeout(()=>t.remove(),3200)}
let selectedEmotion="happiness", selectedScenario="fear", audioCtx=null, masterGain=null, analyser=null, currentOsc=[], soundEnabled=true, animationFrame=null;
const $=s=>document.querySelector(s);
function showPage(id){
 const page=document.getElementById(id);if(!page)return;
 stopSound();
 const reduced=window.matchMedia("(prefers-reduced-motion: reduce)").matches;
 const distance=Math.abs(page.getBoundingClientRect().top);
 page.scrollIntoView({behavior:reduced||distance>window.innerHeight*1.5?"instant":"smooth",block:"start"});
 document.querySelectorAll(".nav-link").forEach(b=>b.classList.toggle("active",b.dataset.page===id));
}
document.querySelectorAll("[data-page]").forEach(b=>b.addEventListener("click",()=>showPage(b.dataset.page)));
function ensureAudio(){if(!audioCtx){audioCtx=new(window.AudioContext||window.webkitAudioContext)();masterGain=audioCtx.createGain();analyser=audioCtx.createAnalyser();analyser.fftSize=256;masterGain.gain.value=(Number($("#volume")?.value||55)/100)*.22;masterGain.connect(analyser);const outputGain=audioCtx.createGain();outputGain.gain.value=2.5;analyser.connect(outputGain);outputGain.connect(audioCtx.destination);}if(audioCtx.state==="suspended")audioCtx.resume();}
let currentBus=null, currentBuses=[], noiseBuf=null;
function stopSound(){
 // Stop every sound source, including scheduled notes and the laboratory loop.
 if(typeof SL!=="undefined"&&SL){SL.on=false;clearInterval(SL.timer);SL.timer=null;}
 const now=audioCtx?.currentTime||0;
 currentOsc.forEach(o=>{try{o.stop(now+.025)}catch(e){}});currentOsc=[];
 if(audioCtx){
  currentBuses.forEach(b=>{try{b.gain.cancelScheduledValues(now);b.gain.setValueAtTime(0,now+.025)}catch(e){}});
  // A short master fade also clears delay/reverb tails from the previous emotion.
  const target=(Number($("#volume")?.value||55)/100)*.22;
  try{masterGain.gain.cancelScheduledValues(now);masterGain.gain.setValueAtTime(masterGain.gain.value,now);masterGain.gain.linearRampToValueAtTime(0,now+.025);masterGain.gain.setValueAtTime(target,now+.11);}catch(e){}
 }
 currentBuses=[];currentBus=null;setPlaying(false);
}

/* ===== Deeper, clearer soundscapes for SADNESS and FEAR (Web Audio, no external files) ===== */
function makeBus(wet){
 const c=audioCtx,input=c.createGain(),bus=c.createGain(),comp=c.createDynamicsCompressor(),echo=c.createDelay(1.5),fb=c.createGain(),lp=c.createBiquadFilter(),send=c.createGain();
 comp.threshold.value=-20;comp.ratio.value=5;echo.delayTime.value=.42;fb.gain.value=.42;lp.type="lowpass";lp.frequency.value=1700;send.gain.value=wet;
 input.connect(bus);input.connect(send);send.connect(echo);echo.connect(lp);lp.connect(fb);fb.connect(echo);lp.connect(bus);bus.connect(comp);comp.connect(masterGain);
 currentBus=bus;currentBuses.push(bus);return input;
}
function voice(out,o){
 const c=audioCtx,{freq,start=0,dur=2,type="sine",gain=.1,attack=.03,release=.8,glide=0,vibRate=0,vibDepth=0,lp=0,hold=false,trem=0}=o,t0=c.currentTime+start,end=t0+dur+release;
 const osc=c.createOscillator(),g=c.createGain();osc.type=type;osc.frequency.setValueAtTime(freq,t0);
 if(glide)osc.frequency.exponentialRampToValueAtTime(freq*Math.pow(2,glide/12),t0+dur);
 g.gain.setValueAtTime(.0001,t0);g.gain.exponentialRampToValueAtTime(gain,t0+attack);
 if(hold)g.gain.setValueAtTime(gain,t0+Math.max(attack,dur));
 g.gain.exponentialRampToValueAtTime(.0001,end);
 let node=osc;
 if(lp){const f=c.createBiquadFilter();f.type="lowpass";f.frequency.value=lp;osc.connect(f);node=f;}
 if(trem){const tg=c.createGain(),l=c.createOscillator(),lg=c.createGain();tg.gain.value=1-trem;lg.gain.value=trem;l.frequency.value=3.4;l.connect(lg);lg.connect(tg.gain);node.connect(tg);node=tg;l.start(t0);l.stop(end+.1);currentOsc.push(l);}
 node.connect(g);g.connect(out);
 if(vibRate){const l=c.createOscillator(),lg=c.createGain();l.frequency.value=vibRate;lg.gain.setValueAtTime(0,t0);lg.gain.linearRampToValueAtTime(vibDepth,t0+Math.min(dur,.9));l.connect(lg);lg.connect(osc.detune);l.start(t0);l.stop(end+.1);currentOsc.push(l);}
 osc.start(t0);osc.stop(end+.1);currentOsc.push(osc);
}
function noiseHit(out,o){
 const c=audioCtx,{start=0,dur=1,gain=.1,type="lowpass",freq=1000,freqTo=0,q=1,attack=.01}=o,t0=c.currentTime+start;
 if(!noiseBuf||noiseBuf.sampleRate!==c.sampleRate){noiseBuf=c.createBuffer(1,c.sampleRate*2,c.sampleRate);const d=noiseBuf.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;}
 const s=c.createBufferSource(),f=c.createBiquadFilter(),g=c.createGain();s.buffer=noiseBuf;s.loop=true;f.type=type;f.Q.value=q;f.frequency.setValueAtTime(freq,t0);
 if(freqTo)f.frequency.exponentialRampToValueAtTime(freqTo,t0+dur);
 g.gain.setValueAtTime(.0001,t0);g.gain.exponentialRampToValueAtTime(gain,t0+attack);g.gain.exponentialRampToValueAtTime(.0001,t0+dur);
 s.connect(f);f.connect(g);g.connect(out);s.start(t0);s.stop(t0+dur+.1);currentOsc.push(s);
}
function playSadness(f){
 const out=makeBus(.55),st=n=>f*Math.pow(2,n/12);
 // soft rain on a window
 noiseHit(out,{start:0,dur:14,gain:.02,type:"bandpass",freq:3200,q:.4,attack:3});
 // slow minor chords: Am - F - Dm - Em - Am (low, warm, sustained)
 [[0,3.2,[-12,-9,-5]],[2.8,3.2,[-16,-12,-9]],[5.6,3.2,[-19,-7,-4]],[8.4,3.2,[-17,-10,-2]],[11,3.4,[-24,-12,-9,-5]]].forEach(([s,d,ns])=>ns.forEach((n,i)=>voice(out,{freq:st(n),start:s,dur:d,type:i?"triangle":"sine",gain:i?.035:.06,attack:1.2,release:1.6,lp:700,hold:true})));
 // lonely descending melody with a gentle sigh at the end
 [[.6,15,2],[2.2,12,1.3],[3.4,17,1.6],[4.8,15,1.1],[5.9,12,1.5],[7.2,8,1.4],[8.6,14,1.3],[9.9,10,1.1],[11.4,12,2.4,-1.5]].forEach(([s,n,d,g])=>{
  voice(out,{freq:st(n),start:s,dur:d,type:"triangle",gain:.09,attack:.05,release:1.5,lp:2200,vibRate:5.2,vibDepth:14,glide:g||0});
  voice(out,{freq:st(n+12),start:s,dur:d*.6,type:"sine",gain:.02,attack:.03,release:.8});
 });
}
function playFear(f){
 const out=makeBus(.42),c=audioCtx;
 // Wind-like fear: airy filtered noise, deep gusts and slow rising/falling sweeps.
 noiseHit(out,{start:0,dur:13.8,gain:.12,type:"bandpass",freq:420,freqTo:1450,q:.55,attack:2.8});
 noiseHit(out,{start:1.2,dur:11.8,gain:.10,type:"lowpass",freq:260,freqTo:90,q:.7,attack:3.5});
 noiseHit(out,{start:4.2,dur:5.5,gain:.075,type:"bandpass",freq:900,freqTo:2200,q:.45,attack:2.4});
 noiseHit(out,{start:9.0,dur:4.2,gain:.08,type:"bandpass",freq:600,freqTo:1800,q:.5,attack:1.8});
 [[0,58,13,.045],[2.8,72,8,.055],[7.2,48,6,.06]].forEach(([s,fr,d,g])=>voice(out,{freq:fr,start:s,dur:d,type:"sine",gain:g,attack:2.8,release:3,hold:true,glide:-8,lp:260,vibRate:.22,vibDepth:12}));
 // A distant, airy whistle moving through the gusts — no sharp jump-scare impact.
 voice(out,{freq:520,start:3.2,dur:5.5,type:"sine",gain:.018,attack:2.5,release:2.5,glide:260,lp:1800,vibRate:.35,vibDepth:45});
 voice(out,{freq:390,start:8.2,dur:4.2,type:"triangle",gain:.014,attack:2.1,release:2.1,glide:-150,lp:1100,vibRate:.28,vibDepth:35});
}

function playTone(freq,duration=2,type="sine",delay=0){ensureAudio();if(!soundEnabled)return;const osc=audioCtx.createOscillator(),gain=audioCtx.createGain();osc.type=type;osc.frequency.setValueAtTime(freq,audioCtx.currentTime+delay);gain.gain.setValueAtTime(.0001,audioCtx.currentTime+delay);gain.gain.exponentialRampToValueAtTime(.16,audioCtx.currentTime+delay+.12);gain.gain.exponentialRampToValueAtTime(.0001,audioCtx.currentTime+delay+duration);osc.connect(gain);gain.connect(masterGain);osc.start(audioCtx.currentTime+delay);osc.stop(audioCtx.currentTime+delay+duration+.05);currentOsc.push(osc);}
function playSoundscape(id,keep){
 if(!keep)stopSound(); ensureAudio(); if(!soundEnabled){toast("Sound is off. Press ♫ at the top to turn it on.");return;} setPlaying(true);
 if(extraSounds[id]){MT.age=0;extraSounds[id]();return}
 const e=emotions.find(x=>x.id===id), f=e.freq;
 if(id==="sadness"){playSadness(f);return;} if(id==="fear"){playFear(f);return;}
 // A longer 12–16 second layered soundscape, with gentle evolving notes.
 const patterns={
  happiness:[[1,0,2.1,"sine"],[1.25,1.0,2.2,"triangle"],[1.5,2.0,2.5,"sine"],[1.33,3.0,2.2,"triangle"],[2,4.0,2.4,"sine"],[1.5,5.1,2.5,"triangle"],[1.25,6.2,2.3,"sine"],[2,7.3,2.4,"triangle"],[1.5,8.4,2.6,"sine"],[2.25,9.5,2.2,"triangle"],[1.33,10.6,2.8,"sine"]],
  sadness:[[1,0,3.5,"sine"],[.75,1.8,3.6,"sine"],[1.12,3.6,3.4,"triangle"],[.9,5.3,3.8,"sine"],[.67,7.2,3.8,"sine"],[1,9.1,3.5,"triangle"],[.75,11,3.7,"sine"]],
  anger:[[1,0,1.7,"sawtooth"],[.75,.8,1.8,"square"],[1.2,1.7,1.6,"sawtooth"],[.9,2.6,1.8,"square"],[1.35,3.5,1.7,"sawtooth"],[.8,4.5,1.8,"square"],[1.1,5.5,1.8,"sawtooth"],[.7,6.5,2,"triangle"],[1,7.6,2.3,"sawtooth"],[.5,9,3,"sine"]],
  fear:[[1,0,3.1,"triangle"],[.5,1.1,3.6,"sine"],[1.5,2.4,2.8,"triangle"],[.66,3.8,3.2,"sine"],[1.8,5.2,2.5,"triangle"],[.5,6.5,3.5,"sine"],[1.33,8,2.8,"triangle"],[.75,9.5,3.4,"sine"],[1,11,3,"triangle"]],
  calmness:[[1,0,4.5,"sine"],[1.5,1.8,4.6,"sine"],[1.25,3.8,4.5,"triangle"],[.75,5.7,4.8,"sine"],[1.33,7.7,4.6,"sine"],[1,9.7,4.5,"triangle"],[1.5,11.6,4.3,"sine"]]
 };
 (patterns[id]||patterns.calmness).forEach(([ratio,delay,duration,type])=>playTone(f*ratio,duration,type,delay));
 // Soft low bed adds continuity underneath the melodic phrase.
 playTone(f*.5,13,"sine",0);
}
function drawVisualizer(){const canvas=$("#visualizer");if(!canvas)return;if(!$("#worlds").classList.contains("in-view")){animationFrame=requestAnimationFrame(drawVisualizer);return}const ctx=canvas.getContext("2d"),w=canvas.width,h=canvas.height;ctx.clearRect(0,0,w,h);let data=new Uint8Array(analyser?analyser.frequencyBinCount:64);if(analyser)analyser.getByteFrequencyData(data);else data=Array.from({length:64},(_,i)=>10+Math.sin(Date.now()/500+i*.3)*8);const color=emotions.find(e=>e.id===selectedEmotion).color;const bars=64,barW=w/bars*.56;for(let i=0;i<bars;i++){const v=data[i]||0;const bh=Math.max(3,v/255*h*.82);ctx.fillStyle=color;ctx.globalAlpha=.45+v/510;ctx.beginPath();ctx.roundRect(i*(w/bars)+3,(h-bh)/2,barW,bh,5);ctx.fill()}ctx.globalAlpha=1;animationFrame=requestAnimationFrame(drawVisualizer);}
function buildWorlds(){const grid=$("#emotionGrid");grid.innerHTML=emotions.map((e,i)=>`<button class="emotion-card ${i===0?"selected":""}" data-emotion="${e.id}" style="--emotion:${e.color}"><span class="emotion-icon">${e.icon}</span><b>${e.name}</b><small>${e.tag}</small></button>`).join("");grid.querySelectorAll("button").forEach(b=>b.addEventListener("click",()=>selectEmotion(b.dataset.emotion)));selectEmotion("happiness");}
function selectEmotion(id){selectedEmotion=id;const e=emotions.find(x=>x.id===id);document.querySelectorAll(".emotion-card").forEach(b=>b.classList.toggle("selected",b.dataset.emotion===id));$("#stageNumber").textContent="EMOTION 0"+(emotions.indexOf(e)+1);$("#stageTitle").textContent=e.name;$("#stageDescription").textContent=e.desc;$("#stageBackdrop").style.setProperty("--emotion",e.color);buildFx($("#stageFx"),id);$("#stageFacts").innerHTML="";$("#worldStage").style.setProperty("--emotion",e.color);makeParticles();}
function makeParticles(){const holder=$("#stageParticles");holder.innerHTML="";for(let i=0;i<28;i++){const p=document.createElement("i");p.className="particle";p.style.left=Math.random()*100+"%";p.style.top=(40+Math.random()*60)+"%";p.style.animationDuration=(4+Math.random()*7)+"s";p.style.animationDelay=(-Math.random()*8)+"s";p.style.background=emotions.find(e=>e.id===selectedEmotion).color;holder.appendChild(p)}}
$("#playEmotion").addEventListener("click",()=>playSoundscape(selectedEmotion));$("#stopEmotion").addEventListener("click",stopSound);
$("#volume").addEventListener("input",e=>{if(masterGain)masterGain.gain.setTargetAtTime(Number(e.target.value)/100*.22,audioCtx.currentTime,.04)});
$("#globalSound").addEventListener("click",()=>{soundEnabled=!soundEnabled;$("#globalSound").innerHTML=soundEnabled?"♫ <span>Sound On</span>":"♫ <span>Sound Off</span>";if(!soundEnabled)stopSound()});
function buildScenarios(){
 const list=$("#scenarioList"),catalog=[...emotions,...extraEmos];
 list.innerHTML=catalog.map(e=>`<button class="scenario-option ${e.id===selectedScenario?"selected":""}" data-scenario="${e.id}"><b>${e.name}</b></button>`).join("");
 list.querySelectorAll("button").forEach(b=>b.addEventListener("click",()=>selectScenario(b.dataset.scenario)));selectScenario(selectedScenario);
}
function selectScenario(id){
 selectedScenario=id;const e=emotions.find(x=>x.id===id)||extraEmos.find(x=>x.id===id);if(!e)return;
 document.querySelectorAll(".scenario-option").forEach(b=>b.classList.toggle("selected",b.dataset.scenario===id));
 const scene=$("#humanScene"),avatar=$("#avatar"),pose=emotions.some(x=>x.id===id)?id:"calmness";
 scene.dataset.emotion=pose;buildFx($("#sceneFx"),pose);avatar.dataset.pose=pose;
 $("#sceneSubtitle").textContent=e.name;scene.style.setProperty("--scene-light",e.color+"66");
 $("#sceneObject").style.filter=`drop-shadow(0 0 34px ${e.color})`;
 $("#sceneObject").style.transform=`translate(-50%,-50%) scale(${id==="anger"||id==="tension"?1.25:1})`;
}
$("#playScene").addEventListener("click",()=>{selectScenario(selectedScenario);playSoundscape(selectedScenario);const avatar=$("#avatar");avatar.animate([{filter:"brightness(1)"},{filter:"brightness(1.5)"},{filter:"brightness(1)"}],{duration:1200,iterations:2});});
const questions=[
 {q:"When you have a hard day, what do you do?",a:[["Talk to a friend","happiness"],["Stay quiet for a while","sadness"],["Get upset and speak up","anger"],["Worry about what may happen","fear"]]},
 {q:"Your friend gives you a kind gift. How do you feel?",a:[["Happy and excited","happiness"],["Calm and thankful","calmness"],["Shy and quiet","sadness"],["Surprised and unsure","fear"]]},
 {q:"You hear a strange sound at night. What do you do?",a:[["Go and check it","happiness"],["Stay still and listen","fear"],["Call someone for help","fear"],["Take a deep breath","calmness"]]},
 {q:"Someone speaks to you in a rude way. What do you do?",a:[["Tell them I do not like it","anger"],["Feel sad and leave","sadness"],["Stay calm and talk","calmness"],["Keep thinking about it","fear"]]},
 {q:"What helps you feel better when you are sad?",a:[["Spend time with people I love","happiness"],["Listen to quiet music","calmness"],["Cry or talk about it","sadness"],["Take a walk alone","calmness"]]}
];let qIndex=0,answers=[];
function renderQuestion(){const q=questions[qIndex];$("#questionCount").textContent=`QUESTION 0${qIndex+1} / 05`;$("#questionText").textContent=q.q;$("#progressBar").style.width=((qIndex+1)/5*100)+"%";$("#answers").innerHTML=q.a.map((a,i)=>`<button class="answer-option" data-value="${a[1]}">${a[0]}</button>`).join("");$("#nextQuestion").disabled=true;$("#nextQuestion").textContent=qIndex===4?"See my result →":"Continue →";$("#answers").querySelectorAll("button").forEach(b=>b.addEventListener("click",()=>{answers[qIndex]=b.dataset.value;$("#answers").querySelectorAll("button").forEach(x=>x.classList.toggle("selected",x===b));$("#nextQuestion").disabled=false;}));}
$("#nextQuestion").addEventListener("click",()=>{if(!answers[qIndex])return;if(qIndex<4){qIndex++;renderQuestion()}else showResult()});
function showResult(){const counts={},last={};answers.forEach((a,i)=>{counts[a]=(counts[a]||0)+1;last[a]=i});const id=Object.keys(counts).sort((a,b)=>counts[b]-counts[a]||last[b]-last[a])[0];const e=emotions.find(x=>x.id===id);$("#quizCard").classList.add("hidden");$("#quizResult").classList.remove("hidden");$("#resultTitle").textContent=e.name;$("#resultTitle").style.color=e.color;$("#resultText").textContent=resultCopy[id]+" This activity is for reflection and entertainment, not a psychological assessment.";$("#hearResult").onclick=()=>playSoundscape(id);$("#exploreResult").onclick=()=>{showPage("matter");selectMatter(id)};}
$("#retryQuiz").addEventListener("click",()=>{qIndex=0;answers=[];$("#quizResult").classList.add("hidden");$("#quizCard").classList.remove("hidden");renderQuestion()});

/* ===== LIVING EMOTION: each feeling is invisible "matter" that moves with the REAL sound (analyser FFT) ===== */
const matterInfo={
 happiness:{c:"242,192,120",c2:"255,241,204",line:"Glowing energy that spreads and scatters.",react:"Every beat bursts the light outward."},
 sadness:{c:"143,187,227",c2:"214,236,255",line:"Drops of light gather, then fall.",react:"The louder the sound, the more drops let go."},
 anger:{c:"227,111,97",c2:"255,208,198",line:"Sharp waves that explode and expand.",react:"Every hit of the sound fires a new shockwave."},
 fear:{c:"168,155,229",c2:"228,222,255",line:"Broken vibrations that tremble and pull back.",react:"The louder the sound, the harder the matter shakes and retreats."},
 calmness:{c:"131,199,176",c2:"214,246,234",line:"Smooth, harmonious waves.",react:"The waves rise and fall gently with the sound."}
};
const MW=1280,MH=720,mr=(a,b)=>a+Math.random()*(b-a);
const MT={emo:null,parts:[],rings:[],t:0,last:0,lvl:0,bass:0,mid:0,hi:0,slow:0,cool:0,kick:false,acc:0,acc2:0,glitch:0,fq:null,amp:[0,0,0,0,0,0]};
function matterAudio(dt){
 let b=0,m=0,hi=0;
 if(analyser&&audioCtx){if(!MT.fq)MT.fq=new Uint8Array(analyser.frequencyBinCount);analyser.getByteFrequencyData(MT.fq);const f=MT.fq;let s=0;for(let i=0;i<6;i++)s+=f[i];b=s/6/255;s=0;for(let i=6;i<31;i++)s+=f[i];m=s/25/255;s=0;for(let i=31;i<100;i++)s+=f[i];hi=s/70/255}
 const lvl=Math.min(1,(b*1.1+m*.9+hi*.6)/1.8);
 MT.lvl+=(lvl-MT.lvl)*.25;MT.bass=b;MT.mid=m;MT.hi=hi;
 MT.slow+=(b-MT.slow)*.05;MT.kick=false;MT.cool-=dt;
 if(b-MT.slow>.05&&MT.cool<=0&&b>.12){MT.kick=true;MT.cool=.18}
}
function matterSpawnSpark(x,y,sp){const a=Math.random()*6.283,l=mr(1,2.6);MT.parts.push({x,y,vx:Math.cos(a)*sp,vy:Math.sin(a)*sp,life:l,max:l,s:mr(1.2,3.6)})}
const matterSteps={
 happiness(ctx,dt,i){
  const act=.1+MT.lvl;MT.acc+=dt*(14+act*260);
  while(MT.acc>1){MT.acc--;matterSpawnSpark(MW/2+mr(-50,50),MH/2+mr(-35,35),mr(60,240)*(1+MT.lvl*2.2))}
  if(MT.kick){for(let k=0;k<70;k++)matterSpawnSpark(MW/2+mr(-30,30),MH/2+mr(-20,20),mr(180,620))}
  const cg=ctx.createRadialGradient(MW/2,MH/2,0,MW/2,MH/2,90+MT.lvl*260);cg.addColorStop(0,`rgba(${i.c2},${.18+MT.lvl*.45})`);cg.addColorStop(1,`rgba(${i.c},0)`);ctx.fillStyle=cg;ctx.fillRect(0,0,MW,MH);
  MT.parts=MT.parts.filter(p=>{p.life-=dt;if(p.life<=0)return false;p.x+=p.vx*dt;p.y+=p.vy*dt;p.vx*=.985;p.vy*=.985;const a=p.life/p.max,tw=.6+.4*Math.sin(MT.t*14+p.x);ctx.fillStyle=`rgba(${a>.5?i.c2:i.c},${a*tw})`;ctx.beginPath();ctx.arc(p.x,p.y,p.s*(.6+a*.8),0,7);ctx.fill();ctx.fillStyle=`rgba(${i.c},${a*.12})`;ctx.beginPath();ctx.arc(p.x,p.y,p.s*5*a,0,7);ctx.fill();return true});
 },
 sadness(ctx,dt,i){
  const cl=[MW*.22,MW*.5,MW*.78];MT.acc+=dt*(2+MT.lvl*16);
  while(MT.acc>1&&MT.parts.length<260){MT.acc--;MT.parts.push({x:mr(0,MW),y:mr(40,MH*.5),tx:cl[Math.floor(Math.random()*3)]+mr(-110,110),ty:mr(MH*.18,MH*.4),st:0,t:0,hold:mr(.8,2.4),vy:0,py:0,s:mr(2.5,5)})}
  MT.parts=MT.parts.filter(p=>{
   if(p.st===0){p.x+=(p.tx-p.x)*2.2*dt;p.y+=(p.ty-p.y)*2.2*dt;p.t+=dt;if(p.t>p.hold||(MT.kick&&Math.random()<.5)){p.st=1;p.vy=0}
    const pu=.7+.3*Math.sin(MT.t*5+p.tx);ctx.fillStyle=`rgba(${i.c2},${.75*pu})`;ctx.beginPath();ctx.arc(p.x,p.y,p.s,0,7);ctx.fill();ctx.fillStyle=`rgba(${i.c},.14)`;ctx.beginPath();ctx.arc(p.x,p.y,p.s*4,0,7);ctx.fill();return true}
   p.vy+=(520+MT.lvl*420)*dt;p.py=p.y;p.y+=p.vy*dt;
   ctx.strokeStyle=`rgba(${i.c2},.7)`;ctx.lineWidth=p.s*.7;ctx.beginPath();ctx.moveTo(p.x,p.py-p.vy*.02);ctx.lineTo(p.x,p.y);ctx.stroke();ctx.fillStyle=`rgba(${i.c2},.9)`;ctx.beginPath();ctx.arc(p.x,p.y,p.s*.8,0,7);ctx.fill();
   if(p.y>MH-46){MT.rings.push({x:p.x,y:MH-46,r:3,life:1});return false}return true});
  MT.rings=MT.rings.filter(r=>{r.r+=70*dt;r.life-=dt*1.2;if(r.life<=0)return false;ctx.strokeStyle=`rgba(${i.c},${r.life*.7})`;ctx.lineWidth=1.5;ctx.beginPath();ctx.ellipse(r.x,r.y,r.r,r.r*.28,0,0,7);ctx.stroke();return true});
  ctx.fillStyle=`rgba(${i.c},.06)`;ctx.fillRect(0,MH-46,MW,1.5);
 },
 anger(ctx,dt,i){
  MT.acc2+=dt;
  if(MT.kick||MT.acc2>(1.1-MT.lvl*.7)){MT.acc2=0;const jit=[];for(let k=0;k<30;k++)jit.push(k%2?1.14+mr(0,.1):.9-mr(0,.08));MT.rings.push({x:MW/2+mr(-50,50),y:MH/2+mr(-30,30),r:12,sp:mr(420,600)*(1+MT.lvl*.9),life:1,jit});
   for(let k=0;k<30;k++){const a=Math.random()*6.283,sp=mr(520,1200);MT.parts.push({x:MW/2,y:MH/2,vx:Math.cos(a)*sp,vy:Math.sin(a)*sp,life:mr(.35,.9),max:.9,len:mr(16,46)})}}
  const hg=ctx.createRadialGradient(MW/2,MH/2,0,MW/2,MH/2,380);hg.addColorStop(0,`rgba(${i.c},${.1+MT.lvl*.3})`);hg.addColorStop(1,`rgba(${i.c},0)`);ctx.fillStyle=hg;ctx.fillRect(0,0,MW,MH);
  MT.rings=MT.rings.filter(r=>{r.r+=r.sp*dt;r.life-=dt*.85;if(r.life<=0)return false;ctx.strokeStyle=`rgba(${r.life>.6?i.c2:i.c},${r.life})`;ctx.lineWidth=2+r.life*6;ctx.lineJoin="miter";ctx.beginPath();r.jit.forEach((j,k)=>{const a=k/30*6.283,x=r.x+Math.cos(a)*r.r*j,y=r.y+Math.sin(a)*r.r*j*.78;k?ctx.lineTo(x,y):ctx.moveTo(x,y)});ctx.closePath();ctx.stroke();return true});
  MT.parts=MT.parts.filter(p=>{p.life-=dt;if(p.life<=0)return false;p.x+=p.vx*dt;p.y+=p.vy*dt;const n=Math.hypot(p.vx,p.vy);ctx.strokeStyle=`rgba(${i.c2},${p.life/p.max})`;ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(p.x,p.y);ctx.lineTo(p.x-p.vx/n*p.len,p.y-p.vy/n*p.len);ctx.stroke();return true});
 },
 fear(ctx,dt,i){
  if(MT.glitch>0)MT.glitch-=dt;
  if(MT.kick){MT.glitch=.1;MT.parts.forEach(p=>{const a=Math.atan2(p.hy-MH/2,p.hx-MW/2),f=mr(250,700)*(.5+MT.lvl*1.5);p.vx+=Math.cos(a)*f;p.vy+=Math.sin(a)*f})}
  else if(Math.random()<.004)MT.glitch=.12;
  const sh=2+MT.lvl*22;
  MT.parts.forEach(p=>{p.vx+=(p.hx-p.x)*7*dt;p.vy+=(p.hy-p.y)*7*dt;p.vx*=.9;p.vy*=.9;const ox=p.x,oy=p.y;p.x+=p.vx*dt+mr(-1,1)*sh*.35;p.y+=p.vy*dt+mr(-1,1)*sh*.35;
   if(MT.glitch>0&&Math.random()<.8)return;
   const on=Math.random()>.22,a=on?mr(.35,1):.05;ctx.fillStyle=`rgba(${i.c2},${a})`;ctx.fillRect(p.x,p.y,p.s,p.s);
   if(on&&Math.random()<.3){ctx.strokeStyle=`rgba(${i.c},${a*.6})`;ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(ox,oy);ctx.lineTo(p.x+mr(-sh,sh),p.y+mr(-sh,sh));ctx.stroke()}});
  const cg=ctx.createRadialGradient(MW/2,MH/2,0,MW/2,MH/2,200);cg.addColorStop(0,`rgba(${i.c},${.04+MT.lvl*.14})`);cg.addColorStop(1,`rgba(${i.c},0)`);ctx.fillStyle=cg;ctx.fillRect(0,0,MW,MH);
 },
 calmness(ctx,dt,i){
  for(let k=0;k<6;k++){const target=18+k*7+MT.lvl*(70+k*8);MT.amp[k]+=(target-MT.amp[k])*.04;
   const ph=MT.t*(.35+k*.07),yb=MH/2+(k-2.5)*40,amp=MT.amp[k];
   ctx.beginPath();for(let x=0;x<=MW;x+=8){const y=yb+Math.sin(x*.0055*(1+k*.12)+ph)*amp+Math.sin(x*.012+ph*1.6)*amp*.35;x?ctx.lineTo(x,y):ctx.moveTo(x,y)}
   ctx.strokeStyle=`rgba(${i.c},${.1})`;ctx.lineWidth=10;ctx.stroke();ctx.strokeStyle=`rgba(${k%2?i.c2:i.c},${.5-k*.05})`;ctx.lineWidth=1.8;ctx.stroke()}
 }
};
const MT_F=["parts","rings","acc","acc2","glitch","flash","weight","blobs","amp"];
const matterRepel=["anger","fear","tension","guilt"];
Object.assign(MT,{list:[],layers:{},blend:false,touch:[],ptr:{x:0,y:0,on:false,down:false},tap:false,pOut:null});
function newLayer(id){
 const L={parts:[],rings:[],acc:0,acc2:0,glitch:0,flash:0,weight:0,blobs:null,amp:[0,0,0,0,0,0]};
 if(id==="fear")for(let k=0;k<280;k++){const a=Math.random()*6.283,r=60+Math.pow(Math.random(),.7)*300,x=MW/2+Math.cos(a)*r*1.35,y=MH/2+Math.sin(a)*r*.85;L.parts.push({x,y,hx:x,hy:y,vx:0,vy:0,s:mr(1.5,3.5)})}
 return L;
}
function matterName(id){return(emotions.find(e=>e.id===id)||extraEmos.find(e=>e.id===id)).name}
function matterTouchForce(id,dt){
 const P=MT.ptr;if(!P.on&&!P.down)return;
 const R=P.down?260:190,k=(P.down?1100:420)*dt,rep=matterRepel.includes(id)?1:-.55;
 MT.parts.forEach(p=>{if(p.x===undefined)return;const dx=p.x-P.x,dy=p.y-P.y,d=Math.hypot(dx,dy);if(d<R&&d>1){const f=(1-d/R)*k*rep;p.x+=dx/d*f;p.y+=dy/d*f}});
}
function matterPluck(x){
 if(!soundEnabled||!audioCtx||!MT.list.length)return;
 if(!MT.pOut||MT.pOutCtx!==audioCtx){MT.pOut=audioCtx.createGain();MT.pOut.connect(masterGain);MT.pOutCtx=audioCtx}
 const id=MT.list[MT.list.length-1],i=Math.max(0,Math.min(9,Math.floor(x/MW*10)));
 const minor=["sadness","fear","anger","guilt","loneliness","tension"].includes(id),sc=minor?[0,3,5,7,10,12,15,17,19,22]:[0,2,4,7,9,12,14,16,19,21];
 const type=["anger","fear","tension"].includes(id)?"sawtooth":id==="calmness"?"sine":"triangle";
 voice(MT.pOut,{freq:261.63*Math.pow(2,sc[i]/12),dur:.15,type,gain:.1,attack:.005,release:.9,lp:2600});
}
function matterFrame(ts){
 requestAnimationFrame(matterFrame);
 if(!$("#matter").classList.contains("in-view")){MT.last=0;return}
 const dt=Math.min(.05,MT.last?(ts-MT.last)/1000:.016);MT.last=ts;MT.t+=dt;MT.age=(MT.age||0)+dt;
 const ctx=$("#matterCanvas").getContext("2d");matterAudio(dt);
 if(MT.tap){MT.kick=true;MT.tap=false;MT.cool=.18}
 const first=MT.list[0];
 ctx.globalCompositeOperation="source-over";ctx.fillStyle=`rgba(5,6,12,${first==="calmness"?.2:first==="anger"?.26:.15})`;ctx.fillRect(0,0,MW,MH);
 MT.list.forEach(id=>{const L=MT.layers[id];if(!L)return;MT_F.forEach(f=>MT[f]=L[f]);matterTouchForce(id,dt);ctx.globalCompositeOperation="lighter";matterSteps[id](ctx,dt,matterInfo[id]);ctx.globalCompositeOperation="source-over";MT_F.forEach(f=>L[f]=MT[f])});
 if(first){
  const P=MT.ptr,col=matterInfo[first].c2;
  if(P.down||(P.on&&Math.random()<.5))MT.touch.push({x:P.x,y:P.y,life:.9,max:.9,type:0,s:P.down?4:2.5});
  ctx.globalCompositeOperation="lighter";
  MT.touch=MT.touch.filter(o=>{o.life-=dt;if(o.life<=0)return false;const a=o.life/o.max;
   if(o.type===0){const g=ctx.createRadialGradient(o.x,o.y,0,o.x,o.y,o.s*5);g.addColorStop(0,`rgba(${col},${a*.5})`);g.addColorStop(1,`rgba(${col},0)`);ctx.fillStyle=g;ctx.fillRect(o.x-o.s*5,o.y-o.s*5,o.s*10,o.s*10)}
   else{ctx.strokeStyle=`rgba(${col},${a*.8})`;ctx.lineWidth=2+a*3;ctx.beginPath();ctx.arc(o.x,o.y,10+(1-a)*130,0,7);ctx.stroke()}return true});
  ctx.globalCompositeOperation="source-over";
 }
 $("#matterLevel").style.width=Math.min(100,MT.lvl*130)+"%";
}
function matterUI(){
 const l=MT.list,lc=s=>s.charAt(0).toLowerCase()+s.slice(1).replace(/\.$/,"");
 MT.emo=l[0]||null;if(!l.length)return;
 if(l.length===2){$("#matterLine").textContent=matterName(l[0])+" + "+matterName(l[1]);$("#matterReact").textContent="Two feelings at once: "+lc(matterInfo[l[0]].line)+", while "+lc(matterInfo[l[1]].line)+"."}
 else{$("#matterLine").textContent=matterInfo[l[0]].line;$("#matterReact").textContent=matterInfo[l[0]].react}
 $("#matterHint").classList.add("gone");
 document.querySelectorAll(".matter-tab").forEach(b=>b.classList.toggle("active",l.includes(b.dataset.m)));
}
function matterPlayAll(){
 const l=MT.list;if(!l.length){toast("Choose a feeling first.");return}
 MT.age=0;
 if(l.length===1){playSoundscape(l[0]);return;}
 // A purpose-built third sound: a new hybrid timbre and melody, not either source played over the other.
 stopSound();ensureAudio();if(!soundEnabled){toast("Sound is off. Press ♫ at the top to turn it on.");return;}setPlaying(true,16000);
 const a=emotions.find(e=>e.id===l[0])||extraEmos.find(e=>e.id===l[0]);
 const b=emotions.find(e=>e.id===l[1])||extraEmos.find(e=>e.id===l[1]);
 const out=makeBus(.62),base=Math.sqrt((a.freq||260)*(b.freq||260)),scale=[0,3,7,10,14,17,21,24];
 // Cross the two emotional frequency centers into a new, bell-like evolving sound.
 voice(out,{freq:base*.5,start:0,dur:14,type:"sine",gain:.065,attack:2.8,release:2.5,lp:1500,hold:true});
 voice(out,{freq:base*1.414,start:0,dur:13,type:"triangle",gain:.032,attack:3.5,release:2.2,lp:2400,hold:true,vibRate:.22,vibDepth:18});
 scale.forEach((n,i)=>{const f=base*Math.pow(2,n/12);voice(out,{freq:f,start:.45+i*.72,dur:1.15+(i%3)*.25,type:i%2?"sine":"triangle",gain:.075,attack:.035,release:1.8,lp:3200,glide:(i%2?1:-1)*.8});});
 noiseHit(out,{start:1,dur:12,gain:.009,type:"bandpass",freq:Math.min(4200,base*5),freqTo:Math.min(6500,base*8),q:.5,attack:5});
}
function matterSetList(l){const nl={};l.forEach(id=>nl[id]=MT.layers[id]||newLayer(id));MT.layers=nl;MT.list=l;matterUI()}
function selectMatter(id,play=true){
 if(MT.blend){
  const l=MT.list.slice(),k=l.indexOf(id);
  if(k>=0){if(l.length>1)l.splice(k,1)}else{l.push(id);if(l.length>2)l.shift()}
  matterSetList(l);if(play)matterPlayAll();return;
 }
 MT.layers={};MT.age=0;matterSetList([id]);if(play)playSoundscape(id);
}
function buildMatter(){
 const tab=e=>`<button class="matter-tab" data-m="${e.id}" style="--c:${e.color}"><i></i>${e.name}</button>`;
 $("#matterTabs").innerHTML=emotions.map(tab).join("")+extraEmos.map(tab).join("");
 document.querySelectorAll(".matter-tab").forEach(b=>b.addEventListener("click",()=>selectMatter(b.dataset.m)));
 $("#matterPlay").addEventListener("click",matterPlayAll);
 $("#matterStop").addEventListener("click",stopSound);
 $("#matterBlend").addEventListener("click",()=>{
  MT.blend=!MT.blend;$("#matterBlend").classList.toggle("on",MT.blend);
  $("#matterBlend").textContent=MT.blend?"⊕ Blend: ON":"⊕ Blend two feelings";
  $("#matterBlendHint").textContent=MT.blend?"Now choose two feelings and watch them mix.":"";
  if(!MT.blend&&MT.list.length>1){matterSetList([MT.list[0]]);stopSound()}
 });
 const cv=$("#matterCanvas"),pos=ev=>{const r=cv.getBoundingClientRect();return{x:(ev.clientX-r.left)/r.width*MW,y:(ev.clientY-r.top)/r.height*MH}};
 let lastZone=-1,lastNote=0;
 cv.addEventListener("pointerdown",ev=>{if(!MT.list.length)return;ev.preventDefault();try{cv.setPointerCapture(ev.pointerId)}catch(e){}Object.assign(MT.ptr,pos(ev),{down:true,on:true});MT.tap=true;MT.touch.push({x:MT.ptr.x,y:MT.ptr.y,life:1,max:1,type:1});matterPluck(MT.ptr.x);lastZone=Math.floor(MT.ptr.x/MW*10)});
 cv.addEventListener("pointermove",ev=>{const p=pos(ev);Object.assign(MT.ptr,p,{on:true});if(MT.ptr.down){const z=Math.floor(p.x/MW*10);if(z!==lastZone&&performance.now()-lastNote>110){lastZone=z;lastNote=performance.now();matterPluck(p.x)}}});
 ["pointerup","pointercancel"].forEach(n=>cv.addEventListener(n,()=>{MT.ptr.down=false}));
 cv.addEventListener("pointerleave",()=>{MT.ptr.on=false;MT.ptr.down=false});
 const c=cv.getContext("2d");c.fillStyle="#05060c";c.fillRect(0,0,MW,MH);
 requestAnimationFrame(matterFrame);
}


/* ===== NEW FEELINGS: Love, Nostalgia, Hope, Loneliness (new sounds + new living matter) ===== */
const extraEmos=[
 {id:"guilt",name:"Guilt",color:"#b08696"},
 {id:"tension",name:"Tension",color:"#f0d46a"},
 {id:"hope",name:"Hope",color:"#ffc88c"},
 {id:"loneliness",name:"Loneliness",color:"#96a0be"},
 {id:"gratitude",name:"Gratitude",color:"#d8b879"}
];
Object.assign(matterInfo,{
 guilt:{c:"176,134,150",c2:"232,206,214",line:"A heavy shadow presses down on a small, trembling light.",react:"Every heavy hit makes the shadow sink lower, and louder sound makes it press harder."},
 tension:{c:"240,212,106",c2:"255,246,200",line:"Taut strings that stretch, vibrate and tighten.",react:"The louder the sound, the wilder they vibrate, and every sharp sound makes them snap."},
 hope:{c:"255,200,140",c2:"255,244,214",line:"A slow sunrise that lifts light into the sky.",react:"The sun rises with the music, and louder sound sends more light upward."},
 loneliness:{c:"150,160,190",c2:"210,220,245",line:"One small light in a huge, dark space.",react:"Each sound travels away from it in quiet rings and never comes back."},
 gratitude:{c:"216,184,121",c2:"255,238,190",line:"A warm golden light gathering around small moments.",react:"Each sound makes the golden light expand in gentle waves."}
});
// Gratitude: a living golden glow, drifting light particles and expanding rings.
// The motion gently pulses with the audio level and blooms on stronger beats.
matterSteps.gratitude=function(ctx,dt,i){
 const cx=MW/2,cy=MH/2;
 MT.acc+=(.8+MT.lvl*5)*dt;
 while(MT.acc>1&&MT.parts.length<180){
  MT.acc--;
  const a=Math.random()*Math.PI*2,r=24+Math.random()*65;
  MT.parts.push({x:cx+Math.cos(a)*r,y:cy+Math.sin(a)*r*.62,
   vx:Math.cos(a)*mr(8,32),vy:-mr(10,34),life:mr(2.2,4.8),max:4.8,s:mr(1.5,4)});
 }
 if(MT.kick){
  MT.rings.push({x:cx,y:cy,r:34,sp:150+MT.lvl*210,life:1});
  for(let k=0;k<18;k++){const a=Math.random()*Math.PI*2,sp=mr(45,150)*(1+MT.lvl);
   MT.parts.push({x:cx+mr(-12,12),y:cy+mr(-10,10),vx:Math.cos(a)*sp,vy:Math.sin(a)*sp,
    life:mr(1.1,2.2),max:2.2,s:mr(2,4.5)});
  }
 }
 const pulse=1+Math.sin(MT.t*1.5)*.07+MT.lvl*.42;
 const glow=ctx.createRadialGradient(cx,cy,4,cx,cy,150*pulse);
 glow.addColorStop(0,`rgba(${i.c2},${.24+MT.lvl*.28})`);
 glow.addColorStop(.42,`rgba(${i.c},${.12+MT.lvl*.12})`);
 glow.addColorStop(1,`rgba(${i.c},0)`);
 ctx.fillStyle=glow;ctx.fillRect(0,0,MW,MH);
 // Soft, continuous golden halos around the central light.
 for(let k=0;k<3;k++){
  const rr=48+k*35+Math.sin(MT.t*(.8+k*.16)+k)*7+MT.lvl*24;
  ctx.beginPath();ctx.ellipse(cx,cy,rr*1.45,rr*.72,0,0,Math.PI*2);
  ctx.strokeStyle=`rgba(${k===1?i.c2:i.c},${.18+MT.lvl*.16-k*.025})`;
  ctx.lineWidth=1.5+k*.35;ctx.stroke();
 }
 MT.rings=MT.rings.filter(r=>{
  r.r+=r.sp*dt;r.life-=dt*.42;if(r.life<=0)return false;
  ctx.beginPath();ctx.ellipse(r.x,r.y,r.r*1.35,r.r*.72,0,0,Math.PI*2);
  ctx.strokeStyle=`rgba(${i.c2},${r.life*.65})`;ctx.lineWidth=2+r.life*2;ctx.stroke();return true;
 });
 MT.parts=MT.parts.filter(p=>{
  p.life-=dt;if(p.life<=0)return false;
  p.x+=p.vx*dt;p.y+=p.vy*dt;p.vx*=.995;p.vy-=5*dt;
  const a=Math.max(0,p.life/p.max),tw=.72+.28*Math.sin(MT.t*3+p.x*.025);
  ctx.beginPath();ctx.arc(p.x,p.y,p.s*(.65+a*.45),0,Math.PI*2);
  ctx.fillStyle=`rgba(${i.c2},${a*tw})`;ctx.fill();
  ctx.beginPath();ctx.arc(p.x,p.y,p.s*3.8,0,Math.PI*2);
  ctx.fillStyle=`rgba(${i.c},${a*.12})`;ctx.fill();return true;
 });
};
const extraSounds={
 gratitude(){
  const out=makeBus(.58),st=n=>196*Math.pow(2,n/12);
  [[0,[0,4,7]],[3.5,[2,5,9]],[7,[0,4,7]],[10.5,[2,5,9]]].forEach(([t,ns])=>ns.forEach((n,i)=>voice(out,{freq:st(n),start:t,dur:3.2,type:i?"triangle":"sine",gain:.055,attack:1.1,release:2.1,lp:1800,hold:true})));
  [0,4,7,11,14,11,7,4,2,5,9,14].forEach((n,i)=>voice(out,{freq:st(n+12),start:.5+i*.8,dur:1.1,type:"sine",gain:.045,attack:.08,release:1.4}));
 },
 guilt(){
  const out=makeBus(.45),st=n=>130.81*Math.pow(2,n/12);
  [[0,[0,3,7]],[3,[-4,0,3]],[6,[-7,-4,0]],[9,[-5,-1,2]],[12,[-12,-9,-5]]].forEach(([s,ns])=>ns.forEach((n,k)=>voice(out,{freq:st(n),start:s,dur:3,type:k?"triangle":"sine",gain:.06,attack:1,release:1.8,lp:500,hold:true})));
  [[.8,19,1.6],[3.2,17,1.6],[5.6,15,1.8],[8.2,14,1.6],[10.6,12,2.6]].forEach(([s,n,d])=>voice(out,{freq:st(n),start:s,dur:d,type:"triangle",gain:.08,attack:.12,release:1.8,lp:1100,vibRate:4,vibDepth:12,glide:-.4}));
  [.8,4.8,8.8,12.6].forEach(t=>[1,2.76,5.4].forEach((m,k)=>voice(out,{freq:st(-12)*m,start:t,dur:.2,type:"sine",gain:[.14,.06,.03][k],attack:.004,release:3.2-k*.6})));
  [2.4,4.1,6.7,9.4,11.2].forEach(t=>noiseHit(out,{start:t,dur:.55,gain:.035,type:"bandpass",freq:2600,q:3,attack:.18}));
  for(let t=1.6;t<13;t+=2)voice(out,{freq:62,start:t,dur:.25,gain:.25,attack:.01,release:.2,glide:-8});
 },
 tension(){
  const out=makeBus(.25),st=n=>164.81*Math.pow(2,n/12);
  let t=.5,g=.72;while(t<11.4){noiseHit(out,{start:t,dur:.03,gain:.1,type:"bandpass",freq:3500,q:3,attack:.002});voice(out,{freq:900,start:t,dur:.04,type:"sine",gain:.05,attack:.002,release:.04,glide:-6});t+=g;g=Math.max(.17,g*.9)}
  voice(out,{freq:st(0),start:0,dur:11.4,type:"sawtooth",gain:.05,attack:2,release:.15,lp:1300,hold:true,glide:14,vibRate:7,vibDepth:30});
  [0,1].forEach(n=>voice(out,{freq:st(n+12),start:.3,dur:11,type:"sawtooth",gain:.04,attack:2,release:.15,lp:900,hold:true,trem:.7}));
  voice(out,{freq:st(36),start:2,dur:9.4,type:"sine",gain:.015,attack:4,release:.15,hold:true,vibRate:6,vibDepth:40,glide:3});
  noiseHit(out,{start:11.6,dur:.35,gain:.16,type:"highpass",freq:2500,attack:.003});
  voice(out,{freq:70,start:11.6,dur:.4,gain:.3,attack:.005,release:.3,glide:-10});
 },
 hope(){
  const out=makeBus(.45),st=n=>293.66*Math.pow(2,n/12);
  [-24,-17,-12].forEach((n,k)=>voice(out,{freq:st(n),start:0,dur:9,type:k?"triangle":"sine",gain:.06,attack:4.5,release:3,lp:900,hold:true}));
  noiseHit(out,{start:0,dur:9,gain:.035,type:"bandpass",freq:400,freqTo:3200,q:1.2,attack:7});
  [0,4,7,12,16,19,24,19,16,24,28,31].forEach((n,k)=>voice(out,{freq:st(n),start:.8+k*.55,dur:.5,type:"triangle",gain:.09,attack:.01,release:1.6,lp:3500}));
  [12,16,19,24,28].forEach(n=>voice(out,{freq:st(n),start:8.2,dur:3.4,type:"sine",gain:.05,attack:.8,release:3}));
  for(let k=0;k<10;k++)voice(out,{freq:st(31+Math.floor(Math.random()*12)),start:8.4+k*.45,dur:.2,type:"sine",gain:.03,attack:.003,release:.9});
 },
 loneliness(){
  const out=makeBus(.8),st=n=>329.63*Math.pow(2,n/12);
  [[1,0],[4.5,-5],[8,3],[11.5,-2]].forEach(([s,n])=>voice(out,{freq:st(n),start:s,dur:2.4,type:"sine",gain:.16,attack:.3,release:3}));
  voice(out,{freq:st(-24),start:0,dur:12,type:"sine",gain:.03,attack:3,release:2.5,hold:true});
  noiseHit(out,{start:0,dur:14,gain:.014,type:"bandpass",freq:500,q:.7,attack:5});
  voice(out,{freq:1760,start:6,dur:.2,type:"sine",gain:.02,attack:.005,release:2});
 }
};
Object.assign(matterSteps,{
 guilt(ctx,dt,i){
  if(MT.kick)MT.weight=1;MT.weight=Math.max(0,(MT.weight||0)-dt*1.4);
  const press=.34+MT.lvl*.3+MT.weight*.1,by=MH*press;
  const cx=MW/2,cy=MH*.78,fl=.6+.4*Math.random()*(1-MT.lvl*.5);
  const bg=ctx.createRadialGradient(cx,MH*.5,0,cx,MH*.5,520);bg.addColorStop(0,`rgba(${i.c},.12)`);bg.addColorStop(1,`rgba(${i.c},0)`);ctx.fillStyle=bg;ctx.fillRect(0,0,MW,MH);
  const lg=ctx.createRadialGradient(cx,cy,0,cx,cy,60+MT.lvl*40);lg.addColorStop(0,`rgba(${i.c2},${.45*fl})`);lg.addColorStop(1,`rgba(${i.c},0)`);ctx.fillStyle=lg;ctx.fillRect(cx-140,cy-140,280,280);
  ctx.fillStyle=`rgba(255,255,255,${.8*fl})`;ctx.beginPath();ctx.arc(cx+mr(-1.5,1.5)*(1+MT.lvl*3),cy+mr(-1,1),3,0,7);ctx.fill();
  ctx.globalCompositeOperation="source-over";
  ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(MW,0);for(let x=MW;x>=0;x-=16){ctx.lineTo(x,by+Math.sin(x*.011+MT.t*.8)*18+Math.sin(x*.027-MT.t*1.3)*8)}ctx.closePath();
  const dg=ctx.createLinearGradient(0,0,0,by+40);dg.addColorStop(0,"rgba(2,2,5,1)");dg.addColorStop(1,"rgba(6,5,10,.96)");ctx.fillStyle=dg;ctx.fill();
  ctx.strokeStyle=`rgba(${i.c},.35)`;ctx.lineWidth=2;ctx.beginPath();for(let x=0;x<=MW;x+=16){const y=by+Math.sin(x*.011+MT.t*.8)*18+Math.sin(x*.027-MT.t*1.3)*8;x?ctx.lineTo(x,y):ctx.moveTo(x,y)}ctx.stroke();
  ctx.globalCompositeOperation="lighter";
  MT.acc+=dt*(2+MT.lvl*10);while(MT.acc>1){MT.acc--;MT.parts.push({x:mr(0,MW),y:by+mr(0,10),vy:mr(25,70),life:mr(3,6),s:mr(.8,2)})}
  MT.parts=MT.parts.filter(p=>{p.life-=dt;if(p.life<=0||p.y>MH)return false;p.y+=p.vy*dt;ctx.fillStyle=`rgba(${i.c2},${Math.min(1,p.life/2)*.35})`;ctx.beginPath();ctx.arc(p.x,p.y,p.s,0,7);ctx.fill();return true});
  if(MT.kick)for(let k=0;k<3;k++)MT.rings.push({y:mr(.3,.7)*MH,x:mr(.1,.5)*MW,w:mr(200,420),life:1});
  MT.rings=MT.rings.filter(r=>{r.life-=dt*.9;if(r.life<=0)return false;r.x+=40*dt;ctx.strokeStyle=`rgba(${i.c2},${r.life*.25})`;ctx.lineWidth=1.2;ctx.beginPath();ctx.moveTo(r.x,r.y);for(let k=1;k<=12;k++)ctx.lineTo(r.x+r.w*k/12,r.y+Math.sin(k*1.7+MT.t*6)*3);ctx.stroke();return true});
 },
 tension(ctx,dt,i){
  MT.flash=Math.max(0,(MT.flash||0)-dt*2.2);if(MT.kick)MT.flash=1;
  const amp=3+MT.lvl*42+MT.flash*32,freq=14+MT.lvl*22;
  const line=(x0,y0,x1,y1,n,k)=>{const dx=x1-x0,dy=y1-y0,len=Math.hypot(dx,dy),nx=-dy/len,ny=dx/len;
   ctx.beginPath();for(let s=0;s<=60;s++){const u=s/60,off=Math.sin(u*Math.PI*n)*Math.sin(MT.t*freq+k*1.7)*amp+(Math.random()-.5)*MT.lvl*5;const x=x0+dx*u+nx*off,y=y0+dy*u+ny*off;s?ctx.lineTo(x,y):ctx.moveTo(x,y)}
   ctx.strokeStyle=`rgba(${i.c},.18)`;ctx.lineWidth=7;ctx.stroke();ctx.strokeStyle=`rgba(${i.c2},${.55+MT.lvl*.35})`;ctx.lineWidth=1.6;ctx.stroke();
   ctx.fillStyle=`rgba(${i.c2},.9)`;ctx.beginPath();ctx.arc(x0,y0,3.5,0,7);ctx.arc(x1,y1,3.5,0,7);ctx.fill()};
  for(let k=0;k<7;k++){const y=MH*(.16+k*.113);line(30,y,MW-30,y+(k%2?14:-14),2+k%3,k)}
  for(let k=0;k<5;k++){const x=MW*(.14+k*.18);line(x,24,x+(k%2?20:-20),MH-24,1+k%3,k+9)}
  if(MT.flash>.7){ctx.fillStyle=`rgba(${i.c2},${(MT.flash-.7)*.25})`;ctx.fillRect(0,0,MW,MH)}
  const tk=(MT.t*3)%1;ctx.strokeStyle=`rgba(${i.c},${(1-tk)*.5})`;ctx.lineWidth=2;ctx.beginPath();ctx.arc(MW/2,MH/2,20+tk*60,0,7);ctx.stroke();
 },
 hope(ctx,dt,i){
  const rise=Math.min(1,MT.age/9),sy=MH+70-(rise*.58+MT.lvl*.05)*MH,sx=MW/2;
  const gl=ctx.createRadialGradient(sx,sy,0,sx,sy,260+rise*220+MT.lvl*320);gl.addColorStop(0,`rgba(${i.c2},${.3+MT.lvl*.2})`);gl.addColorStop(.3,`rgba(${i.c},${.12+MT.lvl*.1})`);gl.addColorStop(1,`rgba(${i.c},0)`);ctx.fillStyle=gl;ctx.fillRect(0,0,MW,MH);
  ctx.save();ctx.translate(sx,sy);for(let k=0;k<16;k++){const a=-Math.PI/2+(k-7.5)*.17+Math.sin(MT.t*.3+k)*.02;ctx.fillStyle=`rgba(${i.c2},${(.015+MT.lvl*.05)*(.3+rise)})`;ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(Math.cos(a-.035)*900,Math.sin(a-.035)*900);ctx.lineTo(Math.cos(a+.035)*900,Math.sin(a+.035)*900);ctx.fill()}ctx.restore();
  ctx.fillStyle=`rgba(${i.c2},.8)`;ctx.beginPath();ctx.arc(sx,sy,26+MT.lvl*10,0,7);ctx.fill();
  MT.acc+=dt*(6+MT.lvl*70);while(MT.acc>1){MT.acc--;MT.parts.push({x:mr(0,MW),y:MH+10,vy:-mr(40,140)*(1+MT.lvl),vx:mr(-12,12),life:mr(3,6),max:6,s:mr(1.2,3.2)})}
  MT.parts=MT.parts.filter(p=>{p.life-=dt;if(p.life<=0)return false;p.x+=p.vx*dt;p.y+=p.vy*dt;const a=Math.min(1,p.life/2)*.75;ctx.fillStyle=`rgba(${i.c2},${a})`;ctx.beginPath();ctx.arc(p.x,p.y,p.s,0,7);ctx.fill();ctx.fillStyle=`rgba(${i.c},${a*.15})`;ctx.beginPath();ctx.arc(p.x,p.y,p.s*5,0,7);ctx.fill();return true});
  ctx.fillStyle=`rgba(${i.c},.08)`;ctx.fillRect(0,MH-2,MW,2);
 },
 loneliness(ctx,dt,i){
  const dx=MW*.5+Math.sin(MT.t*.3)*40,dy=MH*.56+Math.cos(MT.t*.22)*22;
  if(MT.kick){[0,.6,1.2].forEach((d,k)=>MT.rings.push({x:dx,y:dy,r:4,life:1,d,k}))}
  MT.rings=MT.rings.filter(r=>{if(r.d>0){r.d-=dt;return true}r.r+=95*dt;r.life-=dt*.4;if(r.life<=0)return false;ctx.strokeStyle=`rgba(${i.c},${r.life*(.5-r.k*.12)})`;ctx.lineWidth=1.2;ctx.beginPath();ctx.arc(r.x,r.y,r.r,0,7);ctx.stroke();return true});
  MT.acc+=dt*(1.2+MT.lvl*6);while(MT.acc>1){MT.acc--;MT.parts.push({x:dx,y:dy,vx:mr(-30,30),vy:mr(-30,30),life:mr(4,8),max:8,s:mr(.8,1.8)})}
  MT.parts=MT.parts.filter(p=>{p.life-=dt;if(p.life<=0)return false;p.x+=p.vx*dt;p.y+=p.vy*dt;p.vx*=.995;p.vy*=.995;ctx.fillStyle=`rgba(${i.c},${Math.min(1,p.life/3)*.4})`;ctx.beginPath();ctx.arc(p.x,p.y,p.s,0,7);ctx.fill();return true});
  const rad=16+MT.lvl*60,g=ctx.createRadialGradient(dx,dy,0,dx,dy,rad);g.addColorStop(0,`rgba(${i.c2},${.55+MT.lvl*.3})`);g.addColorStop(1,`rgba(${i.c},0)`);ctx.fillStyle=g;ctx.fillRect(dx-rad,dy-rad,rad*2,rad*2);
  ctx.fillStyle=`rgba(255,255,255,.95)`;ctx.beginPath();ctx.arc(dx,dy,3.5+MT.lvl*3,0,7);ctx.fill();
 }
});


/* ===== EMOTION SOUND LABORATORY: see the waves, change them, mix emotions ===== */
const slDefs={
 happiness:{color:"#f2c078",root:261.63,scale:[0,2,4,7,9,12,14,16],gap:.22,dur:.3,gain:.2,att:.01,rel:.6,type:"triangle",lp:4200,preset:{bright:6000,echo:.2,speed:1.2,pitch:0}},
 sadness:{color:"#76a8d4",root:220,scale:[0,2,3,5,7,8,10,12],gap:.9,dur:1.2,gain:.2,att:.05,rel:1.6,type:"triangle",lp:1800,vib:5,preset:{bright:1800,echo:.5,speed:.8,pitch:0}},
 anger:{color:"#e36f61",root:110,scale:[0,1,4,5,7],gap:.3,dur:.18,gain:.13,att:.004,rel:.25,type:"sawtooth",lp:1400,thump:.6,preset:{bright:1500,echo:.1,speed:1.3,pitch:0}},
 fear:{color:"#a89be5",root:164.81,scale:[0,1,3,6,7,10,11,13],gap:.8,dur:1.1,gain:.11,att:.05,rel:1.4,type:"sawtooth",lp:1000,vib:7,thump:1.1,preset:{bright:1100,echo:.5,speed:1,pitch:0}},
 calmness:{color:"#83c7b0",root:261.63,scale:[0,2,4,7,9,12,14,16],gap:1.2,dur:2,gain:.2,att:.2,rel:2.2,type:"sine",lp:3000,vib:3,preset:{bright:3000,echo:.45,speed:.8,pitch:0}}
};
const SL={on:false,timer:null,chain:null,next:{},idx:{},vol:{happiness:0,sadness:.7,anger:0,fear:0,calmness:.5},pitch:0,speed:1,bright:5000,echo:.25,wave:"original"};
const slNames=["C","C#","D","D#","E","F","F#","G","G#","A","A#","B"];
function slBuild(){
 ensureAudio();const c=audioCtx;
 if(SL.chain&&SL.chain.ctx===c)return SL.chain;
 const mix=c.createGain(),filt=c.createBiquadFilter(),dry=c.createGain(),send=c.createGain(),del=c.createDelay(1.5),fb=c.createGain(),out=c.createGain(),an=c.createAnalyser(),stems={};
 filt.type="lowpass";filt.frequency.value=SL.bright;send.gain.value=SL.echo;del.delayTime.value=.34;fb.gain.value=.4;an.fftSize=2048;an.smoothingTimeConstant=.6;
 mix.connect(filt);filt.connect(dry);dry.connect(out);filt.connect(send);send.connect(del);del.connect(fb);fb.connect(del);del.connect(out);out.connect(masterGain);out.connect(an);
 Object.keys(slDefs).forEach(id=>{const g=c.createGain();g.gain.value=SL.vol[id];g.connect(mix);stems[id]=g});
 SL.chain={ctx:c,mix,filt,send,out,an,stems};return SL.chain;
}
function slNote(id,t){
 const d=slDefs[id],ch=SL.chain,c=audioCtx,sc=d.scale;
 SL.idx[id]=Math.max(0,Math.min(sc.length-1,(SL.idx[id]??2)+Math.round((Math.random()-.5)*4)));
 const f=d.root*Math.pow(2,(sc[SL.idx[id]]+SL.pitch)/12),type=SL.wave==="original"?d.type:SL.wave;
 voice(ch.stems[id],{freq:f,start:Math.max(0,t-c.currentTime),dur:d.dur,type,gain:d.gain,attack:d.att,release:d.rel,lp:d.lp,vibRate:d.vib||0,vibDepth:d.type==="sawtooth"?30:12});
}
function slTick(){
 const c=audioCtx,ch=SL.chain;if(!ch||!SL.on)return;
 Object.keys(slDefs).forEach(id=>{
  const d=slDefs[id];if(SL.next[id]===undefined||SL.next[id]<c.currentTime)SL.next[id]=c.currentTime+.05;
  while(SL.next[id]<c.currentTime+.3){
   slNote(id,SL.next[id]);SL.next[id]+=d.gap/SL.speed*(.85+Math.random()*.3);
  }
  if(d.thump){SL.th=SL.th||{};if(SL.th[id]===undefined||SL.th[id]<c.currentTime)SL.th[id]=c.currentTime+.05;
   while(SL.th[id]<c.currentTime+.3){voice(ch.stems[id],{freq:90,start:Math.max(0,SL.th[id]-c.currentTime),dur:.18,gain:.3,attack:.006,release:.12,glide:-12});SL.th[id]+=d.thump/SL.speed}}
 });
}
function slStart(){
 if(!soundEnabled){toast("Sound is off. Press ♫ at the top to turn it on.");return}
 stopSound();slBuild();if(audioCtx.state==="suspended")audioCtx.resume();
 SL.on=true;SL.next={};SL.th={};clearInterval(SL.timer);SL.timer=setInterval(slTick,60);slTick();
 $("#slStatus").textContent="Running. Move the sliders and watch the waves change.";
}
function slStop(){SL.on=false;clearInterval(SL.timer);stopSound();$("#slStatus").textContent="Stopped. Press Start to listen again."}
function slApply(){
 const ch=SL.chain;if(!ch)return;const t=audioCtx.currentTime;
 Object.keys(slDefs).forEach(id=>ch.stems[id].gain.setTargetAtTime(SL.vol[id],t,.05));
 ch.filt.frequency.setTargetAtTime(SL.bright,t,.05);ch.send.gain.setTargetAtTime(SL.echo,t,.05);
}
function slUI(){
 Object.keys(slDefs).forEach(id=>{$(`#slVol_${id}`).value=Math.round(SL.vol[id]*100);$(`#slVolV_${id}`).textContent=Math.round(SL.vol[id]*100)+"%"});
 $("#slPitch").value=SL.pitch;$("#slPitchV").textContent=(SL.pitch>0?"+":"")+SL.pitch+" semitones";
 $("#slSpeed").value=Math.round(SL.speed*100);$("#slSpeedV").textContent=Math.round(SL.speed*100)+"%";
 $("#slBright").value=Math.round(Math.log(SL.bright/300)/Math.log(8000/300)*100);$("#slBrightV").textContent=Math.round(SL.bright)+" Hz";
 $("#slEcho").value=Math.round(SL.echo*100);$("#slEchoV").textContent=Math.round(SL.echo*100)+"%";
 document.querySelectorAll(".sl-wave").forEach(b=>b.classList.toggle("active",b.dataset.w===SL.wave));
 $("#slShape").textContent=SL.wave==="original"?"Original":SL.wave[0].toUpperCase()+SL.wave.slice(1);
}
function slPreset(id){
 const p=slDefs[id].preset;Object.keys(slDefs).forEach(k=>SL.vol[k]=k===id?1:0);
 SL.pitch=p.pitch;SL.speed=p.speed;SL.bright=p.bright;SL.echo=p.echo;SL.wave="original";slUI();slApply();
 if(!SL.on)slStart();
}
function slFrame(){
 requestAnimationFrame(slFrame);
 if(!$("#soundlab").classList.contains("in-view"))return;
 const wv=$("#slWave"),sp=$("#slSpec"),w=wv.getContext("2d"),s=sp.getContext("2d"),W=wv.width,H=wv.height;
 const top=Object.keys(SL.vol).sort((a,b)=>SL.vol[b]-SL.vol[a])[0],col=SL.vol[top]>0?slDefs[top].color:"#e8c09d";
 w.fillStyle="#05060c";w.fillRect(0,0,W,H);s.fillStyle="#05060c";s.fillRect(0,0,W,H);
 w.strokeStyle="rgba(255,255,255,.08)";w.lineWidth=1;w.beginPath();w.moveTo(0,H/2);w.lineTo(W,H/2);w.stroke();
 const ch=SL.chain;
 if(!ch||!SL.on){w.strokeStyle=col+"66";w.beginPath();w.moveTo(0,H/2);w.lineTo(W,H/2);w.stroke();s.fillStyle="#6e6d80";s.font="13px 'DM Sans',sans-serif";s.textAlign="center";s.fillText("Press Start to see the sound",W/2,H/2);$("#slFreq").textContent="— Hz";$("#slLoud").textContent="0%";return}
 const td=new Float32Array(2048);ch.an.getFloatTimeDomainData(td);
 let sum=0;for(const v of td)sum+=v*v;const rms=Math.sqrt(sum/td.length);
 let trig=0;for(let i=1;i<1024;i++){if(td[i-1]<0&&td[i]>=0){trig=i;break}}
 w.strokeStyle=col;w.lineWidth=2;w.shadowColor=col;w.shadowBlur=8;w.beginPath();
 const gain=Math.min(14,.35/Math.max(.02,rms*2.2));
 for(let x=0;x<W;x++){const v=td[trig+Math.floor(x/W*900)]||0,y=H/2-v*(H/2)*Math.min(gain,10);x?w.lineTo(x,y):w.moveTo(x,y)}
 w.stroke();w.shadowBlur=0;
 const fd=new Uint8Array(ch.an.frequencyBinCount);ch.an.getByteFrequencyData(fd);
 const binHz=audioCtx.sampleRate/ch.an.fftSize,maxHz=4000,nb=Math.floor(maxHz/binHz),bars=100;let peak=0,pk=0;
 for(let b=0;b<bars;b++){let m=0;const a=Math.floor(b/bars*nb),z=Math.floor((b+1)/bars*nb);for(let i=a;i<=z;i++)m=Math.max(m,fd[i]);const h=m/255*(H-24);s.fillStyle=col;s.globalAlpha=.35+m/255*.65;s.fillRect(b*(W/bars)+1,H-20-h,W/bars-2,h);s.globalAlpha=1}
 for(let i=2;i<nb;i++)if(fd[i]>peak){peak=fd[i];pk=i}
 s.fillStyle="#8d8c9c";s.font="11px 'DM Sans',sans-serif";s.textAlign="center";for(let k=0;k<=4;k++){s.fillText(k+"k",Math.min(W-10,Math.max(10,k/4*W)),H-5)}
 if(peak>40&&rms>.003){const f=pk*binHz,mid=Math.round(69+12*Math.log2(f/440));$("#slFreq").textContent=Math.round(f)+" Hz · "+slNames[((mid%12)+12)%12]+(Math.floor(mid/12)-1)}else $("#slFreq").textContent="— Hz";
 $("#slLoud").textContent=Math.min(100,Math.round(rms*500))+"%";
}
function buildSoundLab(){
 $("#slMixer").innerHTML=Object.keys(slDefs).map(id=>`<label class="sl-row" style="--c:${slDefs[id].color}"><span><i></i>${emotions.find(e=>e.id===id).name}</span><input type="range" id="slVol_${id}" min="0" max="100" value="0"><b id="slVolV_${id}">0%</b></label>`).join("");
 $("#slPresets").innerHTML=Object.keys(slDefs).map(id=>`<button class="matter-tab" data-p="${id}" style="--c:${slDefs[id].color}"><i></i>${emotions.find(e=>e.id===id).name}</button>`).join("");
 document.querySelectorAll("#slPresets button").forEach(b=>b.addEventListener("click",()=>slPreset(b.dataset.p)));
 Object.keys(slDefs).forEach(id=>$(`#slVol_${id}`).addEventListener("input",ev=>{SL.vol[id]=ev.target.value/100;slUI();slApply()}));
 $("#slPitch").addEventListener("input",ev=>{SL.pitch=Number(ev.target.value);slUI()});
 $("#slSpeed").addEventListener("input",ev=>{SL.speed=ev.target.value/100;slUI()});
 $("#slBright").addEventListener("input",ev=>{SL.bright=300*Math.pow(8000/300,ev.target.value/100);slUI();slApply()});
 $("#slEcho").addEventListener("input",ev=>{SL.echo=ev.target.value/100;slUI();slApply()});
 document.querySelectorAll(".sl-wave").forEach(b=>b.addEventListener("click",()=>{SL.wave=b.dataset.w;slUI()}));
 $("#slStart").addEventListener("click",slStart);$("#slStop").addEventListener("click",slStop);
 slUI();requestAnimationFrame(slFrame);
}


const pageObserver=new IntersectionObserver(entries=>{
 entries.forEach(entry=>{
  entry.target.classList.toggle("in-view",entry.isIntersecting);
  if(entry.isIntersecting){document.querySelectorAll(".nav-link").forEach(b=>b.classList.toggle("active",b.dataset.page===entry.target.id));}
 });
},{threshold:.08,rootMargin:"-12% 0px -48% 0px"});
document.querySelectorAll("main .page").forEach(page=>pageObserver.observe(page));
buildWorlds();buildScenarios();buildMatter();buildSoundLab();renderQuestion();drawVisualizer();
