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
const contour='<svg class="mesh" viewBox="0 0 360 220" preserveAspectRatio="none" fill="none" aria-hidden="true">'+Array.from({length:35},(_,i)=>{
 const x=182+5.8*i;
 return '<path d="M'+x+' -30 C'+(x+54)+' '+(70-i*3)+' '+(x-42)+' '+(105-i*2)+' '+(x+60)+' '+(109-i*.6)+' S'+(396+i*3)+' '+(143+i*5)+' '+(369+i*2)+' 250" stroke="var(--lime)" stroke-width=".85" opacity="'+(.16+Math.sin(i*.105)*.33)+'"/>';
}).join('')+'</svg>';

const a=root.querySelector('.ft-app');
const ui={radius:30,accent:'#01a669',compact:false,lines:true};
const demoPage=new URLSearchParams(location.search).get('demo');
const demoTabs=new Map([['1',5],['shape',1],['assessment',2],['composition',3]]);
const demo=demoTabs.has(demoPage);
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
const s={attempted:false,tab:demoTabs.get(demoPage)??0,lang:pref.languageOverride??preferredLanguage(),mode:theme,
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
 const previous=a.dataset.tab;
 const from=a.querySelector('.dockMark')?.getBoundingClientRect().left;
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

 const tabIcon=icon(s.tab,25);
 const badge=s.tab===0?btn('preset',tabIcon,'tabIcon preset',s.sample?t('clear_data'):t('use_sample_data')):
   '<span class="tabIcon">'+tabIcon+'</span>';
 const title=s.settings?'':badge+'<h1 class="pageTitle">'+names[s.tab]+'</h1>';
 const head='<header class="top row">'+title+btn('settings',icon(s.settings?11:6,23),'util',s.settings?t('close_3'):t('settings'))+'</header>';
 const dock='<nav class="dock" aria-label="'+t('screens')+'">'+tab.map((label,i)=>{
   const active=s.tab===i&&!s.settings;
   return '<button type="button" class="cursor-interaction" data-act="'+i+'" aria-label="'+names[i]+'" aria-pressed="'+active+'"><span>'+
     (active?'<i class="dockMark" aria-hidden="true"></i>':'')+icon(i,21)+'</span>'+label+'</button>';
 }).join('')+'</nav>';
 function pair(a,b,c,d){return '<div class="pair"><div><span>'+a+'</span><b>'+b+'</b></div><div><span>'+c+'</span><b>'+d+'</b></div></div>'}

 a.style.setProperty('--line-tone',ui.lines?'1':'0');
 const cm=imperial?' '+t('inch'):t('cm'),kcal=' '+cal;
 const wt=t('current_weight_4'),goal=t('normal_weight'),delta=t('to_target');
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
 let seq=0;
 function disclosure(label,count=1){
   const key=s.tab+'-'+seq++,open=s.open.includes(key);
   const ids=Array.from({length:count},(_,i)=>'ct-detail-'+key+(count>1?'-'+i:''));
   const mark='<span>'+label+'</span>';
   const toggle='<button type="button" class="switch cursor-interaction" data-card="'+key+'" aria-expanded="'+open+'" id="ct-btn-'+key+'" aria-controls="'+ids.join(' ')+'">'+mark+'<span class="indicator">'+icon(7,19)+'</span></button>';
   const panel=(body,i=0)=>'<div class="reveal'+(open?' on':'')+'" id="'+ids[i]+'" aria-labelledby="ct-btn-'+key+'" aria-hidden="'+(!open)+'"'+(open?'':' inert')+'><div>'+body+'</div></div>';
   return {toggle,panel};
 }
 function card(label,brief,body,cls=''){
   const {toggle,panel}=disclosure(label);
   return '<section class="surface'+(cls?' '+cls:'')+'"><div class="short">'+toggle+brief+'</div>'+panel('<div class="info">'+body+'</div>')+'</section>';
 }
 function rangeTable(cls,title,rows,notice=''){
   const current=rows.findIndex(row=>row.selected);
   const compactSize=3;
   // Center the selected row unless the window reaches either end of the scale.
   const start=Math.max(0,Math.min(current-1,rows.length-compactSize));
   const inWindow=i=>i>=start&&i<start+compactSize;
   // Outside the window the whole row folds away. Inside it only the description folds.
   const panels=rows.filter((row,i)=>!inWindow(i)||row.description).length;
   const {toggle,panel}=disclosure(title,panels);
   let panelIndex=0;
   const table=rows.map(({label,range,selected,description},i)=>{
     const brief=inWindow(i);
     let detail=description?'<small>'+description+'</small>':'';
     if(brief&&detail)detail=panel(detail,panelIndex++);
     const row='<div class="reference'+(selected?' match':'')+'" aria-current="'+selected+'">'+
       line(label,range)+detail+'</div>';
     return brief?row:panel(row,panelIndex++);
   }).join('');
   return '<section class="surface rangeTable '+cls+'">'+toggle+'<div class="info">'+notice+table+'</div></section>';
 }
 const field=(id,label,unit='')=>{
   const raw=draft[id]??'';
   if(choices[id]){
     const example=id==='goal'?t('maintain_weight'):t('light_1_375');
     return '<label class="line picker"><span>'+label+'</span><select id="'+id+'" required><option disabled hidden value="" '+(!raw?'selected':'')+'>'+example+'</option>'+
       Object.entries(choices[id]).map(([v,name])=>'<option value="'+v+'" '+(String(raw)===v?'selected':'')+'>'+t(name)+'</option>').join('')+'</select></label>';
   }
   const {min,max,step}=limits(id,imperial);
   const value=raw===''?'':inputNumber(id,raw,imperial);
   const hint=id==='bodyfat'?t('hint_bodyfat'):f(inputNumber(id,fields[id][2],imperial));
   const input='<input id="'+id+'" type="number" '+(id==='weight'?'aria-labelledby="weightCaption" ':'')+' inputmode="'+(step===1?'numeric':'decimal')+'" min="'+min+'" max="'+max+'" step="'+step+'" placeholder="'+hint+'" value="'+value+'" '+(id==='bodyfat'?'':'required')+'>';
   if(id==='weight')return '<label class="big weightInput"><span class="weightLine">'+
     '<span aria-hidden="true">'+(value===''?hint:f(value))+'</span>'+input+'</span>'+
     '<small>'+weightUnit+'</small></label>';
   if(id==='age'||id==='height')return '<label><span>'+label+(unit?' · '+unit.trim():'')+'</span>'+input+'</label>';
   if(id==='bodyfat')return '<label class="line full fatEdit"><span>'+label+',&nbsp;%</span>'+input+'</label>';
   return '<label class="measure"><span class="caption">'+label+'</span><b>'+
      '<span class="digits"><span aria-hidden="true">'+(value===''?hint:f(value))+'</span>'+input+'</span>'+
      '<span class="suffix">'+unit+'</span></b></label>';
 };
 const grid=body=>'<div class="trio measures">'+body+'</div>';
 const empty=(name,txt)=>'<section class="surface empty">'+h(name)+p(txt)+'</section>';
 const heading=(caption,value,unit,below='')=>'<section class="hero"><div class="lead">'+contour+
   '<div class="row entryTitle"><span class="leadCaption">'+caption+'</span></div>'+
   '<div class="big">'+value+(unit?'<small>'+unit+'</small>':'')+'</div>'+below+'</div></section>';
 const hero=(caption,value,unit,values)=>heading(caption,value,unit,pair(...values));
 const emptyHero=txt=>{
   const caption=['',t('frame_index'),t('whtr_index'),t('fat_caption'),energy,goal][s.tab];
   const unit=['','','','%',cal,weightUnit][s.tab];
   return heading(caption,'—',unit)+'<section class="surface message">'+p(txt)+'</section>';
 };
 const indexHeading=(value,caption,label,status)=>heading(caption,value,'',
   '<div class="pair"><div><span>'+label+'</span><b>'+status+'</b></div></div>');
 function indexInfo(className,title,brief,more){
   const {toggle,panel}=disclosure(title);
   return '<section class="surface indexIntro '+className+'">'+toggle+'<div class="info">'+
     p(brief)+panel(more)+'</div></section>';
 }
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
     '<div class="version">FitFatTest · FFS 1.38</div></section>';
 }else if(s.tab===0){
   const male=draft.sex==='male';
   const sexControl='<button type="button" id="sex" class="sexToggle" aria-pressed="'+male+'" data-act="sex">'+
     '<span>'+t('sex_13')+'<i aria-hidden="true"></i></span><b>'+t(choices.sex[draft.sex])+'</b></button>';
   const [feet,inches]=draft.heightDraft??heightParts(draft.height);
   const [sampleFeet,sampleInches]=heightParts(fields.height[2]);
   const heightField=imperial?
     '<div class="stature"><span>'+height+' · ′ / ″</span><div>'+
     '<input id="feet" type="number" aria-label="'+height+' ('+t('ft')+')" min="3" max="8" step="1" placeholder="'+sampleFeet+'" inputmode="numeric" value="'+feet+'" required>'+
     '<input id="inches" type="number" aria-label="'+height+' ('+t('inch')+')" min="0" max="11" step="1" placeholder="'+f(sampleInches)+'" inputmode="numeric" value="'+inches+'" required></div></div>':
     field('height',height,cm);
   main='<section class="hero entry"><div class="lead">'+contour+'<div class="row between entryTitle">'+
     '<label for="weight" class="leadCaption weightCaption" id="weightCaption">'+wt+'</label>'+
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
   main=emptyHero(t('complete_your_data_and_tap_calculate_results_'))+next(0,names[0]);
 }else{
  const r=result,male=r.sex==='male',z=r.summary;
  const noFat=t('the_tape_estimate_needs_suitable_measurements');
  const noDiet=noFat;
  const out=t('the_fat_chart_and_target_weight_are_available');
  const pct=r.displayedFat===null?'—':f(r.displayedFat)+'%';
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
   let targetDetail='';
   if(z){
    targetDetail=h(t('target_breakdown'))+
     matrix(['',current,dest],[[lean,mass(r.lean),mass(r.lean)],[fat,mass(r.fat),mass(z.target-r.lean)],[bf,pct,f(z.midpoint)+'%']])+
     line(chart,range)+line(mid,f(z.midpoint)+'%')+
     p(t('at_constant_lean_mass')+' · '+mass(r.lean)+' ÷ (1 − '+f(z.midpoint)+'%) ≈ '+mass(z.target))+
     p(t('an_estimate_based_on_the_app_chart'));
    const change=z.status==='healthy'?t('in_range'):(z.status==='above'?icon(9,16):'↑ ')+mass(z.delta);
    main=hero(goal,weightNumber(z.target),weightUnit,[wt,mass(r.w),z.status==='healthy'?chart:delta,change]);
   }else main=emptyHero(r.age>=80?out:noFat);
   if(r.bf==null)main+=next(0,names[0]);
   else main+=card(names[3],split,source+targetDetail)+
    (r.calories?card(intake,'<div class="cal">'+num(r.calories)+' <small>'+cal+'</small></div>'+shares+macros,calorieDetail+line(water,volume(r.water))+line(fibre,grams(r.fiber))):empty(intake,noDiet));
 }else if(s.tab===1){
 const {value:index,type:ix,low,high}=r.grant;
 const bound=n=>f(n.toFixed(1));
 const indexLimits=[bound(high)+' '+t('grant_and_above'),bound(low)+'–'+bound(high),t('grant_less')+' '+bound(low)];
 // Avoid showing a rounded boundary as the result of an out-of-range measurement.
 let precision=2;
 while(precision<7 && ((ix===0&&Number(index.toFixed(precision))<=high)||
                        (ix===2&&Number(index.toFixed(precision))>=low)))precision++;
 const shown=f(index.toFixed(precision));
 const types=t('grant_types'),descriptions=t('grant_descriptions');
 const {toggle,panel}=disclosure(t('grant_table'),types.length);
 const rows=types.map((name,i)=>
   '<div class="reference'+(ix===i?' match':'')+'" aria-current="'+(ix===i)+'">'+
   line(name,indexLimits[i])+
   panel('<small>'+descriptions[i]+'</small>',i)+'</div>'
 ).join('');
 main=indexHeading(shown,t('frame_index'),t('body_frame'),types[ix])+
   '<section class="surface rangeTable frameDetails">'+toggle+'<div class="info">'+rows+'</div></section>'+
   indexInfo('grantIntro',t('frame_index'),t('grant_intro'),p(t('grant_purpose'))+p(t('grant_weight_note')));
 }else if(s.tab===2){
  const q=r.waist/r.h,rows=assessment(r,t);
  main=indexHeading(f(q.toFixed(2)),t('whtr_index'),t('body_status'),rows.find(row=>row.selected).label)+
    rangeTable('assessmentTable',t('whtr_table'),rows)+
    indexInfo('whtrIntro',t('whtr_index'),t('whtr_intro'),
      '<h4>'+t('whtr_heading')+'</h4><ul>'+
      t('whtr_points').map(point=>'<li>'+point+'</li>').join('')+'</ul>');
 }else if(s.tab===3){
  if(r.bf===null)main=emptyHero(noFat)+next(0,names[0]);
  else{
   main=hero(t('fat_caption'),f(r.displayedFat),'%',[lean,mass(r.lean),fat,mass(r.fat)]);
   if(r.fatScale){
    const rows=r.fatScale.rows.map(({key,range,selected})=>({
      label:t(key),range,selected,description:t(key+'_description')
    }));
    const notice=r.fatScale.belowMinimum?'<p class="belowMinimum">'+t('fat_below_minimum')+'</p>':'';
    main+=rangeTable('fatTable',t('fat_table'),rows,notice);
   }else main+=empty(t('fat_table'),out);
   main+=card(t('body_analysis'),
     split+'<div class="currentWeight">'+line(wt,mass(r.w))+'</div>',
     p(t('lean_description'))+p(t('fat_description'))+p('<strong>'+t('healthy_fat_reminder')+'</strong>'),
     'bodyAnalysis');
  }
 }else if(s.tab===4){
  if(!r.calories)main=emptyHero(noDiet)+next(0,names[0]);
  else{
   const maintenance=Math.round(r.tdee/10)*10;
   const diff=r.calories-maintenance;
   const detailsKcal=lines([
     [t('maintenance'),num(maintenance)+kcal],
     [t('difference_18'),(diff>0?'+':diff<0?'−':'')+num(Math.abs(diff))+kcal],
     [t('resting_energy'),num(r.bmr)+kcal],[activity,f(r.factor)],[t('goal_adjustment'),Math.round((r.multiplier-1)*100)+'%']
   ])+
     h('Katch–McArdle')+p('370 + '+f(21.6)+' × '+metricMass(r.lean)+' ≈ '+num(r.bmr)+kcal)+p(num(r.bmr)+' × '+f(r.factor)+' × '+f(r.multiplier)+' ≈ '+num(r.calories)+kcal)+
     p(t('estimates_are_rounded_to_the_nearest_ten_calo'))+
     (r.calories<1200?p(t("calculated_calories_are_very_low_do_not_treat_this_as_a_prescript")):'');
   const plan=[dest,t(choices.goal[r.goal]),t('daily_activity'),t(choices.activity[r.factor])];
   main=hero(energy,num(r.calories),cal,plan)+
    card(t('macronutrients'),'<div style="margin-top:16px">'+shares+'</div>'+macros,calorieDetail+detailsKcal)+
    card(t('water_and_fibre'),line(water,volume(r.water))+line(fibre,grams(r.fiber)),
      p(water+' · '+metricMass(r.w)+' × 30 '+t('ml')+'/'+kg+' ≈ '+volume(r.water))+
      p(fibre+' · 14 '+g+' / 1 000 '+cal+' · '+t('minimum')+' 25 '+g));
  }
 }
 if(s.tab<5 && !(s.tab===3 && r.bf==null) && !(s.tab===4 && !r.calories))main+=next(s.tab+1,s.tab===4?t('view_summary_19'):names[s.tab+1]);
 }
 const tag=!s.settings&&s.tab===0?'form':'main';
 a.innerHTML=head+'<'+tag+' class="main'+(s.settings?' settings':'')+'">'+main+'</'+tag+'>'+dock;
 if(previous!==undefined&&previous!==a.dataset.tab)animateTab(previous,from);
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
  b.setAttribute('aria-expanded',String(expanded));
  for(const id of b.getAttribute('aria-controls').split(' ')){
   const panel=document.getElementById(id);
   panel.classList.toggle('on',expanded);
   panel.setAttribute('aria-hidden',String(!expanded));
   panel.inert=!expanded;
  }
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
const reduceMotion=matchMedia('(prefers-reduced-motion: reduce)');
function motion(node,frames,duration,delay=0){
 if(!node?.animate||reduceMotion.matches)return;
 node.animate(frames,{duration,delay,easing:'cubic-bezier(.2,.78,.26,1)',fill:'backwards'});
}
function animateTab(previous,from){
 if(reduceMotion.matches)return;
 const dx=Math.sign(s.tab-Number(previous))||0;
 const shift=dx*Math.min(76,a.clientWidth*.14);
 motion(a.querySelector('.pageTitle'),[
   {opacity:0,transform:'translateX('+shift/2+'px)'},{opacity:1,transform:'none'}
 ],265);
 motion(a.querySelector('.tabIcon svg'),[
   {transform:'rotate('+(-dx*18)+'deg) scale(.72)'},{transform:'scale(1.09)',offset:.7},{transform:'none'}
 ],340);
 const cards=a.querySelectorAll('.main > section');
 cards.forEach((card,i)=>motion(card,[
   {opacity:0,transform:'translate('+shift+'px,'+(i?10:0)+'px) scale(.985)'},
   {opacity:1,transform:'none'}
 ],340,i*80));
 motion(a.querySelector('.main > .cta'),[
   {transform:'scale(.92)'},{transform:'scale(1.012)',offset:.72},{transform:'none'}
 ],310);
 const mark=a.querySelector('.dockMark');
 if(!mark||from==null)return;
 const distance=from-mark.getBoundingClientRect().left;
 motion(mark,[
   {transform:'translateX('+distance+'px)'},
   {transform:'translateX('+distance*.5+'px) scale(1.48,.83)',offset:.33},
   {transform:'translateX('+dx*3+'px) scale(.93,1.06)',offset:.78},
   {transform:'none'}
 ],390);
 motion(mark.nextElementSibling,[{transform:'scale(.85)'},{transform:'translateY(-3px) scale(1.13)'},{transform:'none'}],375);
}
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
  syncCards();
  motion(card.querySelector('.indicator'),[{transform:'scale(.86)'},{transform:'scale(1.12)'},{transform:'none'}],320);
  return;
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
 if(touch)touch.page.style.removeProperty('transform');
 touch=null;
 if(e.touches.length!==1||s.settings||!result||e.target.closest('input,select,nav,.top,button:not(.switch)'))return;
 const {clientX:x,clientY:y}=e.touches[0];
 touch={x,y,page:a.querySelector('.main'),shift:0};
},{passive:true});
a.addEventListener('touchmove',e=>{
 if(!touch||!e.touches.length)return;
 const dx=e.touches[0].clientX-touch.x,dy=e.touches[0].clientY-touch.y;
 if(!touch.shift&&Math.abs(dy)>10&&Math.abs(dy)>Math.abs(dx)){touch=null;return}
 if(!touch.shift&&(Math.abs(dx)<10||Math.abs(dx)<1.7*Math.abs(dy)))return;
 // Claim only horizontal swipes so the browser won't consume the next tap to stop a fling.
 if(e.cancelable)e.preventDefault();
 if(reduceMotion.matches)return;
 const edge=(s.tab===0&&dx>0)||(s.tab===5&&dx<0);
 touch.shift=Math.tanh(dx/150)*(edge?16:66);
 touch.page.style.transform='translateX('+touch.shift+'px)';
},{passive:false});
function endSwipe(e){
 if(!touch)return;
 const {page,x,y,shift}=touch;
 touch=null;
 page.style.removeProperty('transform');
 const dx=e.changedTouches[0].clientX-x,dy=e.changedTouches[0].clientY-y;
 const tab=s.tab+(dx<0?1:-1);
 if(e.type==='touchend'&&page.isConnected&&Math.abs(dx)>65&&Math.abs(dx)>1.7*Math.abs(dy)&&tab>=0&&tab<6)go(tab);
 else if(shift)motion(page,[{transform:'translateX('+shift+'px)'},{transform:'none'}],230);
}
a.addEventListener('touchcancel',endSwipe,{passive:true});
a.addEventListener('touchend',endSwipe,{passive:true});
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
