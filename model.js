'use strict';
const PRESET={age:44,sex:'male',height:185,weight:109,chest:117,hips:112,abdomen:108,waist:103,neck:42,wrist:20,activity:'1.375',goal:'lose',bodyfat:''};
// min, max, placeholder, step
const fields={
  age:[20,100,35,1],
  height:[100,250,165,1],
  weight:[25,350,65.5,0.1],
  chest:[45,250,94,1],
  hips:[45,250,100,1],
  abdomen:[35,250,85,1],
  waist:[35,220,78,1],
  neck:[20,80,33,1],
  wrist:[10,35,16.2,0.1],
  bodyfat:[2,70,28,1]
};
const choices={
 sex:{male:'male_2',female:'female_2'},
 activity:{'1.2':'sedentary_1_20','1.375':'light_1_375','1.55':'moderate_1_55','1.725':'high_1_725','1.9':'very_high_1_90'},
 goal:{maintain:'maintain_weight',lose:'lose_weight',gain:'gain_weight'}
};
// Calculations and persisted measurements always use kg and cm.
// Keep full precision when displaying or switching systems.
const KG_PER_LB=0.45359237, CM_PER_IN=2.54, ML_PER_IMP_OZ=28.4130625;
function inputScale(id,imperial){
  if(!imperial || id==='bodyfat' || id==='age') return 1;
  return id==='weight'?KG_PER_LB:CM_PER_IN;
}
// Input precision is independent of stored precision (including legacy data).
function inputNumber(id,value,imperial){
  const scaled=value/inputScale(id,imperial);
  return fields[id][3]===1?Math.round(scaled):Number(scaled.toFixed(1));
}
function heightParts(cm){
  if(cm==null||cm==='')return ['',''];
  const inches=inputNumber('height',cm,true);
  return [Math.floor(inches/12),inches%12];
}
function limits(id,imperial){
  const [min,max,,step]=fields[id];
  return {min:inputNumber(id,min,imperial),max:inputNumber(id,max,imperial),step};
}
function canonicalValue(id,value,imperial){
  if(value==='')return '';
  const [min,max]=fields[id];
  const bounds=limits(id,imperial);
  // At a rounded display boundary retain the exact metric limit.
  if(+value===bounds.min)return min;
  if(+value===bounds.max)return max;
  return Number((value*inputScale(id,imperial)).toFixed(9));
}
function valid(d){
 return d && Object.entries(choices).every(([key,options])=>Object.hasOwn(options,d[key]))
 && Object.entries(fields).every(([k,[min,max]])=>{
   if(k==='bodyfat' && (d[k]===''||d[k]==null))return true;
   const x=Number(d[k]);
   if(k==='age'&&!Number.isInteger(x))return false;
   // Prior releases stored fat percentages to tenths.
   if(k==='bodyfat'&&Math.abs(x*10-Math.round(x*10))>=1e-7)return false;
   return x>=min && x<=max;
 });
}
function navyBF(sex,h,neck,hips,abdomen,waist){
  // US Navy circumference formula; convert all measurements from cm to inches.
  const inch=x=>x/2.54, log10=Math.log10;
  const height=inch(h), abdomenIn=inch(abdomen), hipsIn=inch(hips), n=inch(neck);
  if(sex==='male'){
    if(!abdomen||!neck||abdomen<=neck)return null;
    return 86.010*log10(abdomenIn-n)-70.041*log10(height)+36.76;
  }
  if(!waist||!neck||!hips||waist+hips<=neck)return null;
  return 163.205*log10(inch(waist)+hipsIn-n)-97.684*log10(height)-78.387;
}
// Grant (1980), adult cutoffs. Bounds are inclusive, with no age correction.
// https://www.uv.mx/nutri-xal/files/2019/11/Manual-Nutricion-y-Dietetica-en-el-Adulto.pdf#page=14
const grantScales={male:[9.6,10.4],female:[10.1,11]};
function grantIndex(height,wrist,sex){
  const [low,high]=grantScales[sex];
  // Compare before display rounding, using canonicalValue's nine decimal places.
  const h=Math.round(height*1e9)*10, w=Math.round(wrist*1e9);
  const type=h>w*Math.round(high*10)?0:h<w*Math.round(low*10)?2:1;
  return {value:height/wrist,type,low,high};
}
// First and last selectable wrist measurements within the medium interval.
function grantWristRange(height,low,high){
  return [Math.ceil(height*10/high-1e-9)/10,Math.floor(height*10/low+1e-9)/10];
}
function calculate(d){
 if(!valid(d))return null;
 const {sex,goal}=d;
 const {age,height:h,weight:w,waist,hips,wrist,chest,abdomen,neck,bodyfat}=Object.fromEntries(Object.keys(fields).map(k=>[k,Number(d[k])]));
 const factor=Number(d.activity),inputBF=bodyfat||null;
 let bfCirc=age>=20?navyBF(sex,h,neck,hips,abdomen,waist):null;
 if(!Number.isFinite(bfCirc)||bfCirc<2||bfCirc>70)bfCirc=null;
 const bf=inputBF??bfCirc,fat=bf===null?null:w*bf/100,lean=fat===null?null:w-fat;
 const bmr=age>=18 && lean!==null?370+21.6*lean:null;
 const tdee=bmr===null?null:bmr*factor;
 const multiplier={lose:.85,maintain:1,gain:1.08}[goal];
 const calories=tdee===null?null:Math.round(tdee*multiplier/10)*10;
let protein=null,fatG=null,carbG=null,proteinKcal=null,fatKcal=null,carbKcal=null,fiber=null,proteinPerLean=null,fatPerLean=null,fatAdjusted=false;
if(calories!==null&&lean!==null&&lean>0){
  proteinPerLean=(goal==='maintain'?1.6:1.8);
  fatPerLean=goal==='lose'?0.8:goal==='gain'?1.0:0.9;
  protein=Math.round(lean*proteinPerLean);
  const leanFat=Math.round(lean*fatPerLean);
  // Protect against unusually low or high fat shares when activity/energy changes.
  const fatMin=Math.ceil(calories*0.20/9);
  const fatMax=Math.floor(calories*0.35/9);
  fatG=Math.min(fatMax,Math.max(fatMin,leanFat));
  fatAdjusted=fatG!==leanFat;
  proteinKcal=protein*4;
  fatKcal=fatG*9;
  carbG=Math.max(0,Math.round((calories-proteinKcal-fatKcal)/4));
  carbKcal=carbG*4;
  fiber=age>=18?Math.max(25,Math.round(calories/1000*14)):null;
}
 const r={age,sex,h,w,waist,hips,wrist,chest,abdomen,neck,goal,factor,bfCirc,inputBF,bf,fat,lean,bmr,tdee,calories,multiplier,protein,fatG,carbG,proteinKcal,fatKcal,carbKcal,fiber,proteinPerLean,fatPerLean,fatAdjusted,water:Math.round(w*30/100)/10};
 r.grant=grantIndex(h,wrist,sex);
 // Round once for the label, chart and status. Mass calculations above use the raw estimate.
 r.displayedFat=bf===null?null:Math.round(bf*10)/10;
 r.fatScale=fatScale(r);
 r.summary=weightSummary(r);
 return r;
}
// The two sets of ranges in the supplied chart overlap. Keep them independent.
// Each age group gives the start of the healthy, overweight and obesity bands.
function fatScale({age,sex,displayedFat:percent}) {
  if (age<20 || age>=80 || percent===null) return null;
  const female=sex==='female';
  const thresholds=female ? [[21,33,39],[23,34,40],[24,36,42]] : [[8,20,25],[11,22,28],[13,25,30]];
  const [low,upper,obesity]=thresholds[age<40?0:age<60?1:2];
  const [minimum,athletes,fitness,average,aceObesity]=female?[10,14,21,25,32]:[2,6,14,18,25];
  const band=(key,from,to)=>({key,range:from+'–'+(to-1)+'%'});
  const rows=[
    band('fat_minimum',minimum,athletes),
    band('fat_athletes',athletes,fitness),
    band('fat_fitness',fitness,average),
    band('fat_healthy',low,upper),
    band('fat_average',average,aceObesity),
    band('fat_overweight',upper,obesity),
    {key:'fat_obesity',range:(female?aceObesity+'–':'')+obesity+'%+'}
  ];
  // The age-specific row takes priority. Below that range use the ACE bands.
  const active=percent>=obesity?'fat_obesity':percent>=upper?'fat_overweight':
    percent>=low?'fat_healthy':percent>=fitness?'fat_fitness':
    percent>=athletes?'fat_athletes':percent>=minimum?'fat_minimum':'fat_below_minimum';
  if(active==='fat_below_minimum')rows.unshift({key:active,range:null});
  for(const row of rows)row.selected=row.key===active;
  const status=percent<low?'below':percent>=upper?'above':'healthy';
  return {low,high:upper-1,status,rows};
}

function weightSummary(r) {
  if (!r.fatScale || !Number.isFinite(r.lean)) return null;
  const {low,high,status}=r.fatScale;
  const midpoint=(low+high)/2;
  const target=r.lean/(1-midpoint/100);
  return {low,high,midpoint,target,status,delta:Math.abs(r.w-target)};
}
function assessment(r,t){
 const whtr=r.waist/r.h;
  const ranges=[t("below_0_35"),t("range_0_35_0_41"),t("range_0_42_0_46"),t("range_0_47_0_49"),t("range_0_50_0_53"),t("range_0_54_0_57"),t("range_0_58_0_62"),t("0_63_and_above")];
  const female=[t("marked_thinness"),t("slim_figure"),t("healthy_range"),t("healthy_range"),t("overweight"),t("significant_excess_weight"),t("abdominal_obesity"),t("critical_obesity")];
  const male=[t("marked_thinness"),t("slim_figure"),t("healthy_range"),t("healthy_range"),t("healthy_range_boundary"),t("overweight"),t("significant_excess_weight"),t("abdominal_obesity")];
  const teen=[t("marked_thinness"),t("possible_underweight"),t("healthy_range_ideal"),t("overweight_caution"),t("childhood_obesity"),t("severe_obesity"),t("critical_obesity"),t("critical_obesity")];
  const isTeen=Number(r.age)<18;
  const labels=isTeen?teen:r.sex==='female'?female:male;

  const ix=whtr<.35?0:whtr<.42?1:whtr<.47?2:whtr<.50?3:whtr<.54?4:whtr<.58?5:whtr<.63?6:7;
  const rows=[];
  if(!isTeen){
    const adultRows=[
      {range:t("below_0_35"),label:labels[0],min:-Infinity,max:.35},
      {range:t("range_0_35_0_41"),label:labels[1],min:.35,max:.42},
      ...(r.sex==='female' ? [
        {range:t("range_0_42_0_49"),label:t("healthy_range"),min:.42,max:.50},
        {range:t("range_0_50_0_53"),label:t("overweight"),min:.50,max:.54}
      ] : [
        {range:t("range_0_42_0_53"),label:t("healthy_range"),min:.42,max:.54}
      ]),
      {range:t("range_0_54_0_57"),label:labels[5],min:.54,max:.58},
      {range:t("range_0_58_0_62"),label:labels[6],min:.58,max:.63},
      {range:t("0_63_and_above"),label:labels[7],min:.63,max:Infinity}
    ];
    for(const row of adultRows) rows.push({range:row.range,label:row.label,selected:whtr>=row.min&&whtr<row.max});
  }else{
    for(let i=0;i<ranges.length;i++)rows.push({range:ranges[i],label:labels[i],selected:i===ix});
  }
 return rows;
}
