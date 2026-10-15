import { referenceFluidGoal, resolveFluidGoal, planProgress, isValidFluidPlan } from '../src/core/fluid-plan';
import { beverageNutrition, summarizeDrinkNutrition } from '../src/core/beverage-nutrition';
import { weatherAdvice } from '../src/core/weather/weather-advice';
import { validatePhysicalProfile } from '../src/core/profile-validation';
import type { BeverageLog } from '../src/store/useAppStore';

test.each([[24,'male',2000],[24,'female',1600],[24,'other',1800],[8,'male',1300],
  [12,'male',1700],[12,'female',1500],[14,'male',2000],[3,'male',0]])('reference age %s / %s gives an adjustable %s plan', (age,gender,goal) => {
  expect(referenceFluidGoal({ age: age as number, gender: gender as string })).toBe(goal);
});
it('handles adult life stages and does not automatically prescribe for younger pregnancy', () => {
  expect(referenceFluidGoal({ age:24,gender:'female',lifeStage:'pregnant' })).toBe(1850);
  expect(referenceFluidGoal({ age:24,gender:'female',lifeStage:'breastfeeding' })).toBe(2150);
  expect(referenceFluidGoal({ age:16,gender:'female',lifeStage:'pregnant' })).toBe(0);
});
it('respects an individual plan, including tracking-only, independently of demographic reference', () => {
  const profile={ age:24,gender:'male' };
  expect(resolveFluidGoal(profile,1200)).toBe(1200);
  expect(resolveFluidGoal(profile,0)).toBe(0);
  expect(resolveFluidGoal(profile,null)).toBe(2000);
  expect(planProgress(2000,0)).toBe(0);
  expect(isValidFluidPlan(NaN)).toBe(false);
});
it('allows optional size fields without accepting malformed nonempty values', () => {
  expect(validatePhysicalProfile({age:'24',gender:'male',weight:'',height:''})).toMatchObject({valid:true,values:{weight:null,height:null}});
  expect(validatePhysicalProfile({age:'24',gender:'male',weight:'80abc',height:''}).valid).toBe(false);
});
const log=(id:string, amount:number):BeverageLog => ({ id,beverageId:id,beverageName:id,emoji:'',quantity:1,
  amountMl:amount,waterCompensation:0,timestamp:0,nutritionVersion:1,...beverageNutrition(id,amount) });
it('flags sugar independently of fluid contribution in the 600 ml coffee plus 1 litre cola case', () => {
  const summary=summarizeDrinkNutrition([log('filter_coffee',600),log('cola',1000)],{age:24});
  expect(summary.freeSugarG).toBe(106);
  expect(summary.hasSugaryDrinks).toBe(true);
  expect(summary.highRecordedSugar).toBe(true);
  expect(summary.caffeineMg).toBeGreaterThan(400);
  expect(summary.highCaffeine).toBe(true);
});
it('does not treat diet cola as sugary or plain milk lactose as free sugar', () => {
  const summary=summarizeDrinkNutrition([log('cola_zero',330),log('milk',200)],{age:24});
  expect(summary.freeSugarG).toBe(0);
  expect(summary.hasSugaryDrinks).toBe(false);
  expect(summary.caffeineMg).toBeGreaterThan(0);
});
it('keeps unknown sugar and old nutritional contents explicitly unknown', () => {
  const old={...log('cola',330),nutritionVersion:undefined};
  const summary=summarizeDrinkNutrition([old,log('coffee_sweetened',240)],{age:24});
  expect(summary.unknownSugar).toBe(2);
  expect(summary.unknownCaffeine).toBe(1);
  expect(summary.freeSugarG).toBe(0); // known subtotal, accompanied by unknown counts.
});
it('uses no adult caffeine safety classification for children and a distinct adult pregnancy reference', () => {
  expect(summarizeDrinkNutrition([log('filter_coffee',600)],{age:12}).caffeineReferenceMg).toBeNull();
  expect(summarizeDrinkNutrition([log('filter_coffee',600)],{age:24,lifeStage:'pregnant'}).caffeineReferenceMg).toBe(200);
});
const now=Date.now();
test.each([[35,40,38,'hot'],[28,85,30,'hot-humid'],[28,40,28,'warm'],[16,59,15,'neutral']])('weather %s / %s / %s produces awareness=%s without a water equation', (temp,humidity,apparent,result) => {
  expect(weatherAdvice(temp as number,humidity as number,apparent as number,now,now)).toBe(result);
});
it('does not present stale, missing or invalid weather as current advice', () => {
  expect(weatherAdvice(35,60,38,now-4*3600000,now)).toBe('stale');
  expect(weatherAdvice(35,60,38,null,now)).toBe('stale');
  expect(weatherAdvice(null,null,null,null,now)).toBe('unavailable');
  expect(weatherAdvice(35,101,38,now,now)).toBe('unavailable');
});
