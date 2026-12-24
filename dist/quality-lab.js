// Deterministic local race simulation: no network calls, no arbitrary code.
export const raceScenarios=[
 {id:'normal',ru:'Один адрес',en:'Single address',events:[['request','A'],['response','A',350]],expected:{address:'A',rate:350,canPay:true}},
 {id:'late',ru:'Смена адреса, старый ответ пришёл позже',en:'Address change, old response arrives late',events:[['request','A'],['request','B'],['response','B',500],['response','A',350]],expected:{address:'B',rate:500,canPay:true}},
 {id:'unavailable',ru:'Новый адрес недоступен',en:'New address unavailable',events:[['request','A'],['request','B'],['response','B',null],['response','A',350]],expected:{address:'B',rate:null,canPay:false}},
];
export function simulateRace(scenario,version){
 if(!raceScenarios.includes(scenario)||!['old','fixed'].includes(version))return null;
 let address=null,rate=null;
 const trace=[];
 for(const [kind,id,value] of scenario.events){
  let ignored=false;
  if(kind==='request'){address=id;rate=null}
  else if(version==='fixed'&&id!==address){ignored=true}
  else{rate=value}
  trace.push({kind,id,value,ignored,address,rate,canPay:Number.isFinite(rate)&&rate>=0});
 }
 const actual={address,rate,canPay:Number.isFinite(rate)&&rate>=0};
 return {id:scenario.id,actual,expected:scenario.expected,trace,pass:Object.keys(actual).every(k=>actual[k]===scenario.expected[k])};
}
export function runRaceSuite(version){return raceScenarios.map(s=>simulateRace(s,version)).filter(Boolean)}
export function qualityLabReady(runs){return ['old','fixed'].every(v=>Array.isArray(runs?.[v])&&runs[v].length===raceScenarios.length)}
