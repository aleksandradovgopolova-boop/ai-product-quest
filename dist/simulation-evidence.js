// Canonical deterministic training evidence. No traffic, deployments or user
// analytics are created by these exercises.
import {runProductionSuite} from './production-lab.js';
import {runLaunchSuite} from './launch-lab.js';
const labs=Object.freeze({
 production:Object.freeze({variants:Object.freeze(['unsafe','safe']),run:runProductionSuite}),
 launch:Object.freeze({variants:Object.freeze(['baseline','candidate']),run:runLaunchSuite})
});
export const isSimulation=id=>Object.hasOwn(labs,id);
export const simulationVariants=id=>isSimulation(id)?labs[id].variants:[];
export function runSimulation(id,variant){
 const lab=isSimulation(id)?labs[id]:null;
 return lab?.variants.includes(variant)?lab.run(variant):[];
}
export function simulationReady(id,runs){
 if(!isSimulation(id))return false;
 return simulationVariants(id).every(v=>{
  const expected=runSimulation(id,v),actual=runs?.[v];
  return expected.length>0&&Array.isArray(actual)&&JSON.stringify(actual)===JSON.stringify(expected);
 });
}
