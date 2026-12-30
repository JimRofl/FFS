'use strict';
(()=>{
const root=document.getElementById("ft-contour");
const paths=[
 '<path d="M8 4H6a2 2 0 0 0-2 2v14h16V6a2 2 0 0 0-2-2h-2"/><rect x="8" y="2" width="8" height="5" rx="2"/><path d="M8 12h8m-8 4h5"/>',
 '<path d="M7 3c-1 3-4 1-4 6l2 2 2-2c1 3 0 7-1 10 4 2 8 2 12 0-1-3-2-7-1-10l2 2 2-2c0-5-3-3-4-6-2 3-8 3-10 0Z"/>',
 '<path d="M3 20h18M5 16v-4m7 4V9m7 7V5M4 8l6-4 3 1 6-3"/>',
 '<path d="M10 3a9 9 0 1 0 11 11H10Z"/><path d="M14 2v8h8a9.6 9.6 0 0 0-8-8Z"/>',
 '<path d="M4 3v6c0 4 7 4 7 0V3M7.5 3v18M19 3c-3 1-4 6-4 10h4m0-10v18"/>',
 '<circle cx="12" cy="12" r="9"/><path d="m8 12 2.8 2.8L16.5 9"/>',
 '<circle cx="12" cy="12" r="3"/><path d="M10 3h4l.7 2.2 1.8.8 2.3-1 2.1 3.6-1.8 1.8v3.2l1.8 1.8-2.1 3.6-2.3-1-1.8.8L14 21h-4l-.7-2.2-1.8-.8-2.3 1-2.1-3.6 1.8-1.8v-3.2L3.1 8.6 5.2 5l2.3 1 1.8-.8Z"/>',
 '<path d="m9 6 6 6-6 6"/>','<path d="M4 12h16m-6-6 6 6-6 6"/>','<path d="M12 4v16m-6-6 6 6 6-6"/>',
 '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
 '<path d="m6 6 12 12M18 6 6 18"/>',
 '<rect x="3" y="3" width="18" height="18" rx="5"/><path d="M7 9a6 6 0 0 1 10 0m-5 2 2-3"/>',
 '<path d="M12 2c-1 4-7 9-7 13a7 7 0 0 0 14 0c0-4-6-9-7-13Z"/>',
 '<path d="M20 4C10 4 4 7 5 14c1 6 9 6 12 1 2-3 2-7 3-11ZM4 21l9-10"/>'
];
const icon=(n,size=21)=>'<svg width="'+size+'" height="'+size+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linejoin="round" stroke-linecap="round" stroke-width="1.8" aria-hidden="true">'+paths[n]+'</svg>';
const logo='<svg class="logo" viewBox="0 0 1089 249" role="img" aria-label="FitFatTest"><g fill="var(--logo)" transform="translate(-95.5 -62.2) scale(.364)"><path d="M474.345 170.667H676.329A85.33 85.33 0 0 1 676.329 341.327H482.618A49.617 49.617 0 0 0 433 391V768A85.33 85.33 0 0 1 262.341 768V382.671A212.005 212.005 0 0 1 474.345 170.667Z"/><path d="M475.95 441.66H597.44A85.33 85.33 0 0 1 597.44 612.32H475.95Z"/></g><text x="186" y="161" fill="currentColor" style="font:900 207px FTSN,sans-serif;letter-spacing:0">itFatTest</text></svg>';
const contour='<svg class="mesh" viewBox="0 0 360 220" preserveAspectRatio="none" fill="none" aria-hidden="true">'+Array.from({length:35},(_,i)=>{
 const x=182+5.8*i;
 return '<path d="M'+x+' -30 C'+(x+54)+' '+(70-i*3)+' '+(x-42)+' '+(105-i*2)+' '+(x+60)+' '+(109-i*.6)+' S'+(396+i*3)+' '+(143+i*5)+' '+(369+i*2)+' 250" stroke="var(--lime)" stroke-width=".85" opacity="'+(.16+Math.sin(i*.105)*.33)+'"/>';
}).join('')+'</svg>';

const a=root.querySelector('.ft-app');
const ui={radius:30,accent:'#01a669',compact:false,lines:true};
const demo=new URLSearchParams(location.search).get('demo')==='1';
function read(key){try{return JSON.parse(localStorage.getItem('ffs.'+key))}catch{return null}}
function write(key,val){try{localStorage.setItem('ffs.'+key,JSON.stringify(val))}catch{}}
const pref=read('settings')||{};
// The browser exposes the user's preferred locale, not an independent OS language.
function preferredLanguage(){
 const locale=navigator.languages?.[0]||navigator.language||Intl.DateTimeFormat().resolvedOptions().locale;
 return /^ru(?:[-_]|$)/i.test(locale)?0:1;
}
// 1.04 saved Auto even if the user never touched the theme selector.
const theme=[0,1,2].includes(pref.theme)?pref.theme:(pref.mode===2?2:1);
const s={attempted:false,tab:demo?5:0,lang:pref.languageOverride??preferredLanguage(),mode:theme,
 units:pref.units===1?1:0,sound:pref.sound===0?0:1,settings:false,open:[],sample:demo};
const saved=read('data');
// Preserve the other measurements of a previously saved profile below the new age limit.
const restored=saved && Number(saved.age)<fields.age[0] && valid({...saved,age:fields.age[0]})
 ? {...saved,age:''} : null;
const initial=valid(saved)?saved:restored??{sex:'female'};
let draft=demo?{...PRESET}:initial;
let result=calculate(draft);
function save(){
 const {mode,units,sound}=s;
 write('settings',{languageOverride:pref.languageOverride,theme:mode,units,sound});
}
function phrase(id){return window.PHRASES[id][s.lang?'en':'ru']}
function activityHint(){
 const key=choices.activity[draft.activity];
 return key?phrase(key+'_info'):'';
}
function resetData(usePreset){
 s.sample=usePreset;
 draft=usePreset?{...PRESET}:{sex:'female'};
 result=usePreset?calculate(draft):null;
 s.attempted=false;s.settings=false;s.tab=0;s.open=[];
 if(!usePreset){
   try{localStorage.removeItem('ffs.data')}catch{}
   if(demo){
     const url=new URL(location.href);
     url.searchParams.delete('demo');
     history.replaceState(history.state,'',url);
   }
 }
}
function render(){
 const en=s.lang;
 const t=phrase, imperial=s.units===1;
 document.documentElement.lang=en?'en':'ru';
 document.documentElement.style.colorScheme=['light dark','light','dark'][s.mode];
 const kg=t('kg_1'),weightUnit=imperial?t('lb'):kg,g=t('g'),cal=t('kcal_2');
 const f=n=>String(n).replace('.',en?'.':',');
 const round=(n,d=1)=>f(Number(n.toFixed(d)));
 const weightNumber=n=>round(n/inputScale('weight',imperial));
 const mass=n=>n==null?'—':weightNumber(n)+' '+weightUnit;
 const metricMass=n=>round(n)+' '+kg;
 const lengthNumber=n=>round(n/inputScale('height',imperial));
 const stature=n=>imperial?heightParts(n).map(f).join('′ ')+'″':lengthNumber(n)+t('cm');
 const volume=n=>imperial?round(n*1000/ML_PER_IMP_OZ)+t('fl_oz'):f(n)+t('l');
 a.style.colorScheme=['inherit','light','dark'][s.mode];
 a.style.setProperty('--radius',ui.radius+'px');
 a.style.setProperty('--g',ui.compact?'9px':'14px');
 a.style.setProperty('--logo','light-dark('+ui.accent+',color-mix(in srgb,'+ui.accent+',#fff 33%))');
 a.style.setProperty('--forest','light-dark(color-mix(in srgb,'+ui.accent+',#0a201e 76%),color-mix(in srgb,'+ui.accent+',#0a241f 70%))');
 a.dataset.tab=s.settings?'settings':s.tab;
 a.lang=en?'en':'ru';
 const tab=t('data_shape');
 const names=t('my_data_body_shape');
 const btn=(action,html,cl,label='')=>'<button type="button" class="cursor-interaction '+cl+'" data-act="'+action+'"'+(label?' aria-label="'+label+'"':'')+'>'+html+'</button>';

 const head='<div class="top row">'+'<div class="brand">'+logo+btn('preset','','preset',s.sample?t('clear_data'):t('use_sample_data'))+'</div>'+btn('settings',icon(s.settings?11:6,23),'util',s.settings?t('close_3'):t('settings'))+'</div>';
 const dock='<nav class="dock" aria-label="'+t('screens')+'">'+tab.map((label,i)=>'<button type="button" class="cursor-interaction" data-act="'+i+'" aria-label="'+names[i]+'" aria-pressed="'+(s.tab===i&&!s.settings)+'"><span>'+icon(i,21)+'</span>'+label+'</button>').join('')+'</nav>';
 function pair(a,b,c,d){return '<div class="pair"><div><span>'+a+'</span><b>'+b+'</b></div><div><span>'+c+'</span><b>'+d+'</b></div></div>'}

 a.style.setProperty('--line-tone',ui.lines?'1':'0');
 const cm=imperial?' '+t('inch'):t('cm'),kcal=' '+cal;
 const wt=t('current_weight_4'),goal=t('your_ideal_weight'),delta=t('to_target');
 const height=t('height'),waist=t('waist'),hips=t('hips'),wrist=t('wrist');
 const lean=t('lean_mass'),fat=t('fat_mass'),bf=t('body_fat_5');
 const protein=t('protein_6'),lipid=t('fat_7'),carb=t('carbs'),fibre=t('fibre_8'),water=t('water_9');
 const activity=t('activity_10'),chest=t('chest'),abdomen=t('abdomen');
 const energy=t('daily_calories_11'),intake=t('daily_nutrition');
 const chart=t('chart_range'),mid=t('range_midpoint');
 const current=t('now'),dest=t('target');
 const known=t('known_body_fat_12');
 const h=x=>'<h3>'+x+'</h3>',p=x=>'<p>'+x+'</p>';
 const next=(i,label)=>btn(i,label+icon(8,19),'cta');
 const line=(x,y)=>'<div class="line"><span>'+x+'</span><b>'+y+'</b></div>';
 const lines=rows=>rows.map(r=>line(...r)).join('');
 const matrix=(labels,rows)=>'<div class="matrix">'+labels.map(l=>'<span class="dim">'+l+'</span>').join('')+rows.map(([x,y,z])=>'<span>'+x+'</span><b>'+y+'</b><b>'+z+'</b>').join('')+'</div>';
 const dot=c=>'<i class="dot" style="background:var(--'+c+')"></i>';
 const trio=rows=>'<div class="trio">'+rows.map(([label,x])=>'<div><span class="caption">'+label+'</span><b>'+x+'</b></div>').join('')+'</div>';
 const group=(segments,marker,left,right)=>'<div class="bands" aria-hidden="true">'+segments.map(n=>'<span class="'+(n<0?'good':'')+'" style="flex:'+Math.abs(n)+'"></span>').join('')+'<i style="left:'+marker+'%"></i></div><div class="points"><span>'+left+'</span><span>'+right+'</span></div>';
 let seq=0;
 function card(label,brief,body,ico=null){
   const key=s.tab+'-'+seq++,open=s.open.includes(key),lead=ico!==null;
   const mark=lead?'<span class="row eyebrow">'+icon(ico,18)+label+'</span>':'<span>'+label+'</span>';
   const toggle='<button type="button" class="switch cursor-interaction" data-card="'+key+'" aria-expanded="'+open+'" id="ct-btn-'+key+'" aria-controls="ct-detail-'+key+'">'+mark+'<span class="indicator">'+icon(7,19)+'</span></button>';
   return '<section class="'+(lead?'hero':'surface')+'"><div class="'+(lead?'lead':'short')+'">'+(lead?contour:'')+toggle+brief+'</div><div class="reveal'+(open?' on':'')+'" id="ct-detail-'+key+'" aria-labelledby="ct-btn-'+key+'" aria-hidden="'+(!open)+'"'+(open?'':' inert')+'><div><div class="info">'+body+'</div></div></div></section>';
 }
 const metric=(n,unit)=>'<div class="big">'+n+'<small>'+unit+'</small></div>';
 const hero=(name,n,unit,values,body,ico,note='')=>card(name,metric(n,unit)+pair(...values)+(note?'<div class="note">'+note+'</div>':''),body,ico);
 const field=(id,label,unit='')=>{
   const raw=draft[id]??'';
   if(choices[id]){
     const example=id==='goal'?t('maintain_weight'):t('light_1_375');
     return '<label class="line picker"><span>'+label+'</span><select id="'+id+'" required><option disabled hidden value="" '+(!raw?'selected':'')+'>'+example+'</option>'+
       Object.entries(choices[id]).map(([v,name])=>'<option value="'+v+'" '+(String(raw)===v?'selected':'')+'>'+t(name)+'</option>').join('')+'</select></label>';
   }
   const {min,max,step}=limits(id,imperial);
   const scale=inputScale(id,imperial);
   const value=raw===''?'':displayNumber(raw/scale);
   const example=fields[id][2];
   const hint=id==='bodyfat'?t('hint_bodyfat'):Math.round(example/scale);
   const input='<input id="'+id+'" type="number" inputmode="'+(step===1?'numeric':'decimal')+'" min="'+min+'" max="'+max+'" step="'+step+'" placeholder="'+hint+'" value="'+value+'" '+(id==='bodyfat'?'':'required')+'>';
   if(id==='weight')return '<label class="big weightInput"><span class="weightLine">'+
     '<span aria-hidden="true">'+(value===''?hint:f(value))+'</span>'+input+'</span>'+
     '<small>'+weightUnit+'</small><span class="weightCaption">'+wt+'</span></label>';
   if(id==='age'||id==='height')return '<label><span>'+label+(unit?' · '+unit.trim():'')+'</span>'+input+'</label>';
   if(id==='bodyfat')return '<label class="line full fatEdit"><span>'+label+',&nbsp;%</span>'+input+'</label>';
   return '<label class="measure"><span class="caption">'+label+'</span><b>'+
      '<span class="digits"><span aria-hidden="true">'+(value===''?hint:f(value))+'</span>'+input+'</span>'+
      '<span class="suffix">'+unit+'</span></b></label>';
 };
 const grid=body=>'<div class="trio measures">'+body+'</div>';
 const ref=(x,y,selected,desc='')=>'<div class="reference'+(selected?' match':'')+'">'+line(x,y)+(desc?'<small>'+desc+'</small>':'')+'</div>';
 const empty=(name,txt)=>'<section class="surface empty">'+h(name)+p(txt)+'</section>';
 const heading=(name,content='')=>'<section class="hero"><div class="lead'+(content?'':' pending')+'">'+contour+
   '<h2 class="row eyebrow'+(content?' entryTitle':'')+'">'+icon(s.tab,18)+name+'</h2>'+content+'</div></section>';
 const emptyHero=(name,txt)=>heading(name)+'<section class="surface message">'+p(txt)+'</section>';
 const details=t('calculation');
 const ratio=n=>f(n.toFixed(2));
 let main='';
 if(s.settings){
   const choice=(what,labels,order=[0,1])=>'<div class="choice">'+order.map(i=>
     '<button type="button" data-act="'+what+i+'" aria-pressed="'+(s[what]===i)+'" class="cursor-interaction">'+labels[i]+'</button>'
   ).join('')+'</div>';
   main='<section class="surface choices"><h2>'+t('settings')+'</h2>'+
     h(t('language'))+choice('lang',t('english'))+
     h(t('units'))+choice('units',t('systems'))+
     h(t('appearance'))+choice('mode',t('auto_light'),[1,0,2])+
     h(t('button_sounds'))+choice('sound',t('off_on'),[1,0])+
     '<div class="version">FitFatTest · FFS 1.14</div></section>';
 }else if(s.tab===0){
   const male=draft.sex==='male';
   const sexControl='<button type="button" id="sex" class="sexToggle" aria-pressed="'+male+'" data-act="sex">'+
     '<span>'+t('sex_13')+'<i aria-hidden="true"></i></span><b>'+t(choices.sex[draft.sex])+'</b></button>';
   const [feet,inches]=draft.heightDraft??heightParts(draft.height);
   const [sampleFeet,sampleInches]=heightParts(fields.height[2]);
   const heightField=imperial?
     '<div class="stature"><span>'+height+' · ′ / ″</span><div>'+
     '<input id="feet" type="number" aria-label="'+height+' ('+t('ft')+')" min="3" max="8" step="1" placeholder="'+sampleFeet+'" inputmode="numeric" value="'+feet+'" required>'+
     '<input id="inches" type="number" aria-label="'+height+' ('+t('inch')+')" min="0" max="11.9" step="0.1" placeholder="'+f(sampleInches)+'" inputmode="decimal" value="'+inches+'" required></div></div>':
     field('height',height,cm);
   main='<section class="hero entry"><div class="lead">'+contour+'<div class="row between entryTitle">'+
     '<span class="row eyebrow">'+icon(0,18)+names[0]+'</span>'+
     btn('clear',t('clear_data'),'clearData')+'</div>'+
     field('weight',wt)+'<div class="pair basics">'+sexControl+field('age',t('age'))+heightField+'</div></div></section>'+
     card(t('measurements'),grid(field('chest',chest,cm)+field('waist',waist,cm)+field('hips',hips,cm)+
        field('neck',t('neck'),cm)+field('abdomen',abdomen,cm)+field('wrist',wrist,cm)),
       '<div class="footnotes">'+t('measurement_notes').map(p).join('')+'</div>')+
     card(t('calculation_settings'),'<div class="plan">'+field('goal',dest)+field('activity',activity)+'</div>',
       '<p class="activityHint" aria-live="polite">'+activityHint()+'</p>'+
       field('bodyfat',known,'%'))+
    '<button class="cta" type="submit">'+t('calculate_results')+icon(8,19)+'</button>';
 }else if(!result){
   main=emptyHero(names[s.tab],t('complete_your_data_and_tap_calculate_results_'))+next(0,names[0]);
 }else{
  const r=result,male=r.sex==='male',z=r.summary;
  const noFat=t('the_tape_estimate_needs_suitable_measurements');
  const noDiet=noFat;
  const out=t('the_fat_chart_and_target_weight_are_available');
  const pct=r.bf==null?'—':round(r.bf)+'%';
  const num=n=>Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g,' ');
  const grams=n=>n+' '+g;
  const range=z?z.low+'–'+z.high+'%':'—';
  const fatMethod=r.inputBF!==null?t('user_input'):'US Navy';
  const source=line(t('source'),fatMethod)+line(bf,pct)+
    (r.bfCirc!==null&&r.inputBF!==null?line('US Navy',round(r.bfCirc)+'%'):'')+
    (r.inputBF===null?h('US Navy')+p(male?t('a_abdomen_neck_h_height'):t('a_waist_hips_neck_h_height'))+
      p(t('measurements_in_inches')+' · '+(male?'86.010 × log₁₀(A) − 70.041 × log₁₀(H) + 36.76':'163.205 × log₁₀(A) − 97.684 × log₁₀(H) − 78.387')):'')+
    p(fat+' = '+mass(r.w)+' × '+pct+' ≈ '+mass(r.fat))+p(lean+' = '+mass(r.w)+' − '+mass(r.fat)+' ≈ '+mass(r.lean));
 const split='<div class="bodySplit"><div class="ring" style="--bf:'+r.bf+'%"><div class="inside">'+pct+'<small>'+t('fat_14')+'</small></div></div><div class="splitLegend">'+line(dot('logo')+lean,mass(r.lean))+line(dot('honey')+t('fat_15'),mass(r.fat))+'</div></div>';
 const nutrients=[[protein,r.protein,r.proteinKcal,'logo'],[lipid,r.fatG,r.fatKcal,'honey'],[carb,r.carbG,r.carbKcal,'aqua']];
 const shares='<div class="bar sm" aria-hidden="true">'+nutrients.map(([,,v,c])=>'<i style="flex:'+v+';background:var(--'+c+')"></i>').join('')+'</div>';
 const macros=trio(nutrients.map(([name,n,,c])=>[dot(c)+name,grams(n)]));
 const calorieDetail=matrix([t('nutrient'),g,cal],nutrients.map(([name,n,v])=>[name,n,num(v)]))+
   (r.calories?p(protein+' · '+f(r.proteinPerLean)+' '+g+'/'+kg+' × '+metricMass(r.lean))+p(lipid+' · '+f(r.fatPerLean)+' '+g+'/'+kg+' × '+metricMass(r.lean)+' (20–35% '+cal+')')+
   p(carb+' · ('+r.calories+' − '+r.proteinKcal+' − '+r.fatKcal+') ÷ 4 ≈ '+grams(r.carbG)):'');

 if(s.tab===5){
   if(z){
    const targetDetail=h(t('target_breakdown'))+
     matrix(['',current,dest],[[lean,mass(r.lean),mass(r.lean)],[fat,mass(r.fat),mass(z.target-r.lean)],[bf,pct,f(z.midpoint)+'%']])+
     line(chart,range)+line(mid,f(z.midpoint)+'%')+
     p(t('at_constant_lean_mass')+' · '+mass(r.lean)+' ÷ (1 − '+f(z.midpoint)+'%) ≈ '+mass(z.target))+
     p(t('an_estimate_based_on_the_app_chart'));
    const change=z.status==='healthy'?t('in_range'):(z.status==='above'?icon(9,16):'↑ ')+mass(z.delta);
    main=hero(goal,weightNumber(z.target),weightUnit,[wt,mass(r.w),z.status==='healthy'?chart:delta,change],targetDetail,10);
   }else main=emptyHero(goal,r.age>=80?out:noFat);
   if(r.bf==null)main+=next(0,names[0]);
   else main+=card(names[3],split,source)+
    (r.calories?card(intake,'<div class="cal">'+num(r.calories)+' <small>'+cal+'</small></div>'+shares+macros,calorieDetail+line(water,volume(r.water))+line(fibre,grams(r.fiber))):empty(intake,noDiet));
 }else if(s.tab===1){
 const {value:index,type:ix,low,high}=r.grant;
 const bound=n=>f(n.toFixed(1));
 const indexLimits=['r > '+bound(high),bound(low)+'–'+bound(high),'r < '+bound(low)];
 const scale=inputScale('wrist',imperial);
 const [minW,maxW]=grantWristRange(r.h/scale,low,high);
 const wristLimits=['< '+bound(minW),bound(minW)+'–'+bound(maxW),'> '+bound(maxW)];
 // Avoid showing a rounded boundary as the result of an out-of-range measurement.
 let precision=2;
 while(precision<7 && ((ix===0&&Number(index.toFixed(precision))<=high)||
                        (ix===2&&Number(index.toFixed(precision))>=low)))precision++;
 const shown=f(index.toFixed(precision));
 const whr=r.waist/r.hips;
 const bands=[[t("hourglass"),t("chest_hips_well_defined_waist"),male?t("range_up_to_0_85_0_90"):t("range_up_to_0_75_0_80")],[t("pear_triangle"),t("hips_noticeably_wider_than_chest_and_shoulders"),male?t("range_up_to_0_90"):t("range_up_to_0_80")],[t("inverted_triangle"),t("chest_and_shoulders_wider_than_hips_waist_narrower_than_hips"),male?t("0_90_up_to_0_95"):t("0_80_up_to_0_85")],[t("rectangle_banana"),t("chest_waist_hips_little_waist_definition"),male?t("range_0_90_0_95"):t("range_0_80_0_85")],[t("apple_round_oval"),t("waist_is_as_wide_as_or_wider_than_the_chest_and_hips"),male?t("0_90_1_0_critical_on_this_chart"):t("range_above_0_85")],[t("diamond_rhombus"),t("narrow_shoulders_chest_wider_abdomen_and_hips"),male?t("range_0_91_0_95_"):t("range_0_81_0_85_")]];
 const matches=male?[whr<=.90,whr<=.90,whr<=.95,whr>=.90&&whr<=.95,whr>.90,whr>=.91]:[whr<=.80,whr<=.80,whr<=.85,whr>=.80&&whr<=.85,whr>.85,whr>=.81];
 const types=t('grant_types');
 const frameDetail='<h4>'+t('body_frame_index')+'</h4>'+
   p(t('grant_formula')+' = '+round(r.h/scale,3)+' ÷ '+round(r.wrist/scale,3)+' ≈ '+shown)+
   types.map((name,i)=>ref(name,indexLimits[i],ix===i,wrist+' '+wristLimits[i]+cm)).join('')+
   p(t('grant_note'));
 main=heading(names[1],metric(shown,t('frame_index'))+
   '<div class="pair"><div><span>'+t('body_frame')+'</span><b>'+types[ix]+'</b></div></div>')+
   '<section class="surface frameDetails">'+h(t('body_frame'))+'<div class="info">'+frameDetail+'</div></section>'+
   card(t('waist_and_hips'),trio([[waist,lengthNumber(r.waist)+cm],[hips,lengthNumber(r.hips)+cm],['WHR',ratio(whr)]]),
   p('WHR = '+waist.toLowerCase()+' ÷ '+hips.toLowerCase()+' = '+lengthNumber(r.waist)+' ÷ '+lengthNumber(r.hips)+' ≈ '+ratio(whr))+
   line(t('difference'),lengthNumber(Math.abs(r.hips-r.waist))+cm))+
   card(t('body_proportions'),line(chest,lengthNumber(r.chest)+cm)+line(hips,lengthNumber(r.hips)+cm)+line(t('whr_matches'),matches.filter(Boolean).length),
   p(t('ranges_overlap_all_whr_matches_are_highlighte'))+
   bands.map(([name,desc,limit],i)=>ref(name,limit,matches[i],desc)).join(''));
 }else if(s.tab===2){
  const q=r.waist/r.h,rows=assessment(r,t),pos=Math.min(100,q*100);
  main=hero(t('waist_to_height'),ratio(q),'WHtR',[waist,lengthNumber(r.waist)+cm,height,stature(r.h)],
    h(details)+p('WHtR = '+waist.toLowerCase()+' ÷ '+height.toLowerCase()+' = '+lengthNumber(r.waist)+' ÷ ' +lengthNumber(r.h)+' ≈ '+ratio(q))+
    p(t('the_card_is_rounded_the_chart_uses_the_unroun')),2)+
    card(t('share_of_height'),'<div class="cal">'+round(q*100)+'<small>%</small></div><div class="bar sm"><i style="flex:'+pos+';background:var(--logo)"></i><i style="flex:'+(100-pos)+';background:var(--hair)"></i></div>'+line(t('chart'),rows.find(x=>x.selected).label),
     rows.map(x=>ref(x.range,x.label,x.selected)).join(''))+
    card(t('measurements_used'),line(waist,lengthNumber(r.waist)+cm)+line(abdomen,lengthNumber(r.abdomen)+cm),
    p(t('whtr_and_whr_use_the_waist_abdominal_circumfe')));
 }else if(s.tab===3){
  if(r.bf===null)main=emptyHero(names[3],noFat)+next(0,names[0]);
  else{
   main=hero(bf,round(r.bf),'%',[lean,mass(r.lean),fat,mass(r.fat)],source,3)+
    card(t('weight_breakdown'),split,line(wt,mass(r.w))+p(t('lean_mass_includes_muscle_bones_water_and_int'))+line(lean,round(100-r.bf)+'%'));
   if(z){
    const {ageIndex,edges}=fatScale(r);
    const categoryNames=[t("unsafely_low_body_fat"),t("minimum_body_fat"),t("athletic_build"),t("fitness"),t("healthy_range"),t("excess_body_fat"),t("obesity")];
    const max=Math.max(edges[6]+7,Math.ceil(r.bf+3));
    main+=card(t('range_for_age'),group([z.low,-(z.high+1-z.low),max-z.high-1],100*r.bf/max,'0%',max+'%')+line(chart,range),
      h((male?t('men_16'):t('women_17'))+' · '+['20–39','40–59','60–79'][ageIndex])+
      categoryNames.map((name,i)=>ref(name,(i===6?edges[i]+'+':edges[i]+'–'+(edges[i+1]-1))+'%',r.bf>=edges[i]&&r.bf<edges[i+1])).join(''));
   }else main+=empty(chart,out);
  }
 }else if(s.tab===4){
  if(!r.calories)main=emptyHero(energy,noDiet)+next(0,names[0]);
  else{
   const maintenance=Math.round(r.tdee/10)*10;
   const diff=r.calories-maintenance;
   const detailsKcal=lines([[t('resting_energy'),num(r.bmr)+kcal],[activity,f(r.factor)],[t('goal_adjustment'),Math.round((r.multiplier-1)*100)+'%']])+
     h('Katch–McArdle')+p('370 + '+f(21.6)+' × '+metricMass(r.lean)+' ≈ '+num(r.bmr)+kcal)+p(num(r.bmr)+' × '+f(r.factor)+' × '+f(r.multiplier)+' ≈ '+num(r.calories)+kcal)+
     p(t('estimates_are_rounded_to_the_nearest_ten_calo'))+
     (r.calories<1200?p(t("calculated_calories_are_very_low_do_not_treat_this_as_a_prescript")):'');
   main=hero(energy,num(r.calories),cal,[t('maintenance'),num(maintenance)+kcal,t('difference_18'),(diff>0?'+':diff<0?'−':'')+num(Math.abs(diff))+kcal],detailsKcal,4)+
    card(t('macronutrients'),'<div style="margin-top:16px">'+shares+'</div>'+macros,calorieDetail)+
    card(t('water_and_fibre'),line(water,volume(r.water))+line(fibre,grams(r.fiber)),
      p(water+' · '+metricMass(r.w)+' × 30 '+t('ml')+'/'+kg+' ≈ '+volume(r.water))+
      p(fibre+' · 14 '+g+' / 1 000 '+cal+' · '+t('minimum')+' 25 '+g));
  }
 }
 if(s.tab<5 && !(s.tab===3 && r.bf==null) && !(s.tab===4 && !r.calories))main+=next(s.tab+1,s.tab===4?t('view_summary_19'):names[s.tab+1]);
 }
 const tag=!s.settings&&s.tab===0?'form':'main';
 a.innerHTML=head+'<'+tag+' class="main'+(s.settings?' settings':'')+'">'+main+'</'+tag+'>'+dock;
 const form=a.querySelector('form');
 if(form){
   form.classList.toggle('attempted',s.attempted);
   for(const field of form.querySelectorAll('input,select')){
     const message=document.createElement('div');
     message.className='fieldError';
     message.id='error-'+field.id;
     message.setAttribute('aria-live','polite');
     form.append(message);
     field.setAttribute('aria-describedby',message.id);
     showFieldError(field);
   }
 }
}
function fieldError(field){
 const {id,validity}=field;
 const names={weight:'current_weight_4',bodyfat:'known_body_fat_12',feet:'height_feet',
   inches:'height_inches',activity:'activity_10',goal:'target'};
 const name=phrase(names[id]||id);
 if(field.tagName==='SELECT')return phrase('missing_option').replace('{name}',name);
 if((id==='inches'||id==='feet')&&validity.customError)return phrase('height_limit');
 const units={weight:phrase(s.units?'lb':'kg_1'),age:phrase('age_unit'),feet:'′',inches:'″',bodyfat:'%'};
 const unit=units[id]||(s.units?'″':phrase('cm').trim());
 const number=value=>s.lang?value:value.replace('.',',');
 const range=phrase('field_range').replace('{name}',name).replace('{min}',number(field.min))
   .replace('{max}',number(field.max)).replace('{unit}',unit);
 if(validity.badInput)return range+' '+phrase('number_only');
 if(validity.stepMismatch)return range+' '+phrase(field.step==='1'?'integer_only':'one_decimal');
 return range;
}
function showFieldError(field,force=false){
 const message=document.getElementById('error-'+field.id);
 const show=!field.validity.valid&&(force||s.attempted||field.value!==''||field.validity.badInput);
 field.classList.toggle('touched',show);
 field.setAttribute('aria-invalid',String(show));
 const text=show?(field.dataset.rejected?field.validationMessage:fieldError(field)):'';
 if(message.textContent!==text)message.textContent=text;
}
// The value attribute (defaultValue) holds the last confirmed display value.
// Only finishEdit writes numeric measurements to the calculation draft.
function resizeNumber(field){
 if(field.id==='weight'||field.closest('.measure')){
   field.previousElementSibling.textContent=field.value||field.placeholder;
 }
}
function heightValue(form){
 const {feet,inches}=form.elements;
 if(feet.value===''||inches.value==='')return '';
 return canonicalValue('height',Number(feet.value)*12+Number(inches.value),true);
}
function validateNumber(field){
 field.setCustomValidity('');
 if(!field.validity.valid)return;
 if(field.id==='feet'||field.id==='inches'){
   const height=heightValue(field.form);
   const [min,max]=fields.height;
   if(height!==''&&(height<min||height>max))field.setCustomValidity(phrase('height_limit'));
 }
}
function positionHint(){
 const tip=a.querySelector('.rangeHint:not(:empty)');
 if(!tip)return;
 const field=document.getElementById(tip.id.slice(6));
 const rect=field.getBoundingClientRect(),form=field.form.getBoundingClientRect();
 if(field.closest('[inert]')){hideHint();return}
 const bottom=a.querySelector('.dock').getBoundingClientRect().top;
 const above=rect.bottom+tip.offsetHeight+12>bottom&&rect.top>tip.offsetHeight+12;
 const center=rect.left+rect.width/2-form.left;
 const left=Math.max(8,Math.min(center-tip.offsetWidth/2,form.width-tip.offsetWidth-8));
 tip.style.left=left+'px';
 tip.style.top=(above?rect.top-tip.offsetHeight-9:rect.bottom+9)-form.top+'px';
 tip.style.setProperty('--arrow',Math.max(12,Math.min(tip.offsetWidth-12,center-left))+'px');
 tip.classList.toggle('above',above);
}
function hideHint(){
 const tip=a.querySelector('.rangeHint');
 if(tip)tip.classList.remove('rangeHint','above');
}
function showHint(field){
 hideHint();
 const message=document.getElementById('error-'+field.id);
 message.classList.add('rangeHint');
 field.classList.add('touched');
 field.setAttribute('aria-invalid','true');
 message.textContent=field.dataset.rejected?field.validationMessage:fieldError(field);
 positionHint();
}
window.addEventListener('resize',positionHint);
a.addEventListener('transitionend',e=>{
 if(e.target.matches('.reveal'))positionHint();
});
function rejectEdit(field){
 const text=fieldError(field);
 field.value=field.defaultValue;
 resizeNumber(field);
 delete field.dataset.pending;
 delete field.dataset.editing;
 // Block the same click from calculating with the restored value.
 field.dataset.rejected='true';
 field.setCustomValidity(text);
 showHint(field);
}
function syncCards(){
 for(const b of a.querySelectorAll('[data-card]')){
  const expanded=s.open.includes(b.dataset.card);
  const panel=document.getElementById(b.getAttribute('aria-controls'));
  b.setAttribute('aria-expanded',String(expanded));
  panel.classList.toggle('on',expanded);
  panel.setAttribute('aria-hidden',String(!expanded));
  panel.inert=!expanded;
 }
 positionHint();
}
function finishEdit(field){
 if(!field.hasAttribute('data-editing'))return;
 validateNumber(field);
 if(!field.validity.valid){rejectEdit(field);return}
 delete field.dataset.pending;
 delete field.dataset.editing;
 if(field.value===field.defaultValue)return;
 field.defaultValue=field.value;
 const id=field.id;
 if(id==='feet'||id==='inches'){
   const {feet,inches}=field.form.elements;
   draft.height=heightValue(field.form);
   if(draft.height==='')draft.heightDraft=[feet.value,inches.value];
   else delete draft.heightDraft;
 }else{
   if(id==='height')delete draft.heightDraft;
   draft[id]=canonicalValue(id,field.value,s.units);
 }
 result=null;
}
// Zero is valid as the inches part of a height, e.g. 6 ft 0 in.
function startsWithZero(field){
 return field.value.startsWith('0')&&!(field.id==='inches'&&/^0(?:\.\d*)?$/.test(field.value));
}
a.addEventListener('beforeinput',e=>{
 const field=e.target;
 if(field.matches('form input')&&field.id!=='inches'&&field.value===''&&e.data==='0')e.preventDefault();
});
a.addEventListener('input',e=>{
 const field=e.target;
 if(!field.matches('input,select'))return;
 hideHint();
 if(field.matches('select')){
   draft[field.id]=field.value;
   if(field.id==='activity')a.querySelector('.activityHint').textContent=activityHint();
   result=null;
   showFieldError(field);
   return;
 }
 // Paste, replacement and virtual keyboards can bypass beforeinput.
 if(startsWithZero(field)){
   field.value=field.dataset.pending??field.defaultValue;
   resizeNumber(field);
   return;
 }
 field.dataset.pending=field.value;
 delete field.dataset.rejected;
 field.dataset.editing='true';
 field.setCustomValidity('');
 field.classList.remove('touched');
 field.setAttribute('aria-invalid','false');
 document.getElementById('error-'+field.id).textContent='';
 resizeNumber(field);
});
a.addEventListener('focusout',e=>{
 if(e.target.matches('form input'))finishEdit(e.target);
});
a.addEventListener('focusin',e=>{
 if(e.target.matches('form [aria-invalid="true"]'))showHint(e.target);
});
let reportingField=null;
a.addEventListener('keydown',e=>{
 if(e.key!=='Enter'||e.isComposing||!e.target.matches('form input'))return;
 e.preventDefault();
 const field=e.target;
 validateNumber(field);
 if(field.validity.valid){
   delete field.dataset.rejected;
   hideHint();
   showFieldError(field);
   finishEdit(field);
   field.blur();
   return;
 }
 reportingField=field;
 try{field.reportValidity()}finally{reportingField=null}
});
a.addEventListener('invalid',e=>{
 e.preventDefault();
 const field=e.target;
 if(field===reportingField){
   rejectEdit(field);
   field.focus();
   field.select();
   return;
 }
 s.attempted=true;
 field.form.classList.add('attempted');
 const panel=field.closest('.reveal');
 if(panel?.inert){
   const id=document.getElementById(panel.getAttribute('aria-labelledby')).dataset.card;
   s.open.push(id);syncCards();
 }
 if(field.dataset.editing)rejectEdit(field);
 else showFieldError(field,true);
 const first=field.form.querySelector('[data-rejected]')||field.form.querySelector('input:invalid,select:invalid');
 if(field===first){field.focus();showHint(field)}
},true);
function switchTab(tab){
 if(tab!==s.tab||s.settings)s.open=[];
 s.tab=tab;s.settings=false;
}
function go(tab){
 switchTab(tab);render();window.scrollTo(0,0);
}
a.addEventListener('submit',event=>{
 event.preventDefault();
 // Keyboard and assistive submission can occur without a preceding blur.
 const field=event.target.querySelector('input[data-editing]');
 if(field){
   finishEdit(field);
   if(!field.validity.valid)return;
 }
 // Do not reconstruct measurements from the rounded display values.
 result=calculate(draft);
 if(!result)return;
 delete draft.heightDraft;
 if(!s.sample)write('data',draft);
 s.attempted=false;s.open=[];go(1);
});
render();
window.addEventListener('languagechange',()=>{
 if(pref.languageOverride!=null)return;
 const lang=preferredLanguage();
 if(s.lang!==lang){s.lang=lang;render()}
});
a.addEventListener('click',e=>{
 const card=e.target.closest('[data-card]');
 if(card){
  const id=card.dataset.card;
  if(s.open.includes(id))s.open=s.open.filter(x=>x!==id);
  else s.open.push(id);
  syncCards();return;
 }
 const b=e.target.closest('[data-act]');if(!b)return;
 const v=b.dataset.act;
 if(v==='preset'||v==='clear')resetData(v==='preset'&&!s.sample);
 else if(v.startsWith('sound'))s.sound=Number(v[5]);
 else if(v==='settings'){s.open=[];s.settings=!s.settings}
 else if(v==='sex'){
   draft.sex=draft.sex==='female'?'male':'female';
   b.setAttribute('aria-pressed',String(draft.sex==='male'));
   b.querySelector('b').textContent=phrase(choices.sex[draft.sex]);
   result=null;
   return;
 }
 else if(v.startsWith('mode'))s.mode=Number(v[4]);
 else if(v.startsWith('lang'))pref.languageOverride=s.lang=Number(v[4]);
 else if(v.startsWith('units'))s.units=Number(v[5]);
 else switchTab(Number(v));
 render();save();
 if(v==='preset'||v==='clear'||v==='settings'||/^\d$/.test(v))window.scrollTo(0,0);
 if(e.detail===0)(a.querySelector('[data-act="'+v+'"]')||a.querySelector('.dock [aria-pressed=true]'))?.focus({preventScroll:true});
});
let touch;
a.addEventListener('touchstart',e=>{
 touch=e.touches.length===1 && !e.target.closest('button,input,select,label,nav')?e.touches[0]:null;
},{passive:true});
a.addEventListener('touchcancel',()=>{touch=null});
a.addEventListener('touchend',e=>{
 if(!touch||s.settings||!result)return;
 const dx=e.changedTouches[0].clientX-touch.clientX,dy=e.changedTouches[0].clientY-touch.clientY;
 touch=null;
 const tab=s.tab+(dx<0?1:-1);
 if(Math.abs(dx)>65&&Math.abs(dx)>1.7*Math.abs(dy)&&tab>=0&&tab<6)go(tab);
},{passive:true});
/* Quiet, locally synthesized sounds: no downloads and no voice. */
let audioContext;
function unlockAudio() {
  try {
    const Audio = window.AudioContext || window.webkitAudioContext;
    if (!Audio) return;
    if (!audioContext) audioContext = new Audio();
    if (audioContext.state === 'suspended') audioContext.resume().catch(() => {});
  } catch (_) { /* Sound must never prevent interaction. */ }
}
async function playInteractionSound() {
  unlockAudio();
  if (!audioContext) return;
  try {
    if (audioContext.state === 'suspended') await audioContext.resume();
    if (audioContext.state !== 'running') return;
    const start = audioContext.currentTime;
    const oscillator = audioContext.createOscillator();
    const volume = audioContext.createGain();
    oscillator.type = 'sine';
    oscillator.frequency.setValueAtTime(1050, start);
    oscillator.frequency.exponentialRampToValueAtTime(650, start + .035);
    volume.gain.setValueAtTime(.0001, start);
    volume.gain.exponentialRampToValueAtTime(.055, start + .005);
    volume.gain.exponentialRampToValueAtTime(.0001, start + .055);
    oscillator.connect(volume); volume.connect(audioContext.destination);
    oscillator.start(start); oscillator.stop(start + .14);
    oscillator.onended = () => { oscillator.disconnect(); volume.disconnect(); };
  } catch (_) {}
}

// One activation event covers mouse, touch and keyboard, including icons inside buttons.
document.addEventListener('click', event => {
  if (s.sound && event.isTrusted && event.target.closest('button:enabled')) playInteractionSound();
}, true);


})();
