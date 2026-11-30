import { useAppStore, getLogicalDate, flushAppStore } from '../src/store/useAppStore';
import { zustandStorage } from '../src/db/storage';
import { recordedWaterMl } from '../src/core/water-plan';
jest.mock('../src/db/storage', () => {
  const values = new Map<string,string>();
  return { storageHealth: { flush: jest.fn(async () => {}) }, zustandStorage: { getItem: jest.fn(async (key:string) => values.get(key) ?? null),
    setItem: jest.fn(async (key:string,value:string) => { values.set(key,value); }), removeItem: jest.fn(async (key:string) => { values.delete(key); }) } };
});
const drink = { id:'coffee-old', beverageId:'filter_coffee', beverageName:'Filtre Kahve', emoji:'☕', quantity:1, amountMl:2240, waterCompensation:0, timestamp:1 };
const workout = { exerciseId:'running',exerciseName:'Koşu',emoji:'🏃',durationMinutes:30,intensity:'vigorous' as const,waterCompensation:999 };
const previousDate = () => { const d=new Date(getLogicalDate()+'T12:00:00');d.setDate(d.getDate()-1);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0'); };
beforeEach(async()=>{await useAppStore.persist.rehydrate();useAppStore.getState().resetAll();});
function adultProfile() { useAppStore.getState().updateProfile({age:24,gender:'male',weight:83,height:183,activityLevel:'moderate'}); }
it('adds only an explicitly accepted exercise increment and never creates consumed water',()=>{
  adultProfile();useAppStore.getState().addWater(250);
  useAppStore.getState().addExercise(workout);
  expect(useAppStore.getState().dailyGoal).toBe(2700);
  useAppStore.getState().addExercise({...workout,waterGoalAdditionMl:200});
  expect(useAppStore.getState()).toMatchObject({baseGoal:2700,waterGoalMl:2700,dailyGoal:2900,consumed:250});
  expect(useAppStore.getState().todayExerciseLogs[1]).toMatchObject({waterGoalAdditionMl:200,waterGoalAdditionVersion:1,waterCompensation:0});
});
it('rolls back the exact accepted addition when deleting and recalculates goal completion',()=>{
  adultProfile();useAppStore.getState().addWater(2700);
  expect(useAppStore.getState().todayGoalMet).toBe(true);
  useAppStore.getState().addExercise({...workout,waterGoalAdditionMl:200});
  expect(useAppStore.getState().todayGoalMet).toBe(false);
  const id=useAppStore.getState().todayExerciseLogs[0].id;
  useAppStore.getState().removeExercise(id);useAppStore.getState().removeExercise(id);
  expect(useAppStore.getState()).toMatchObject({dailyGoal:2700,consumed:2700,todayGoalMet:true});
});
it('bounds supplied additions and rejects additions for a child or invalid distance',()=>{
  adultProfile();useAppStore.getState().addExercise({...workout,waterGoalAdditionMl:99999});
  expect(useAppStore.getState().dailyGoal).toBe(2900);
  useAppStore.getState().addExercise({...workout,distance:999,waterGoalAdditionMl:200});
  expect(useAppStore.getState().dailyGoal).toBe(2900);
  useAppStore.getState().updateProfile({age:12});useAppStore.getState().setWaterGoal(1500);
  useAppStore.getState().addExercise({...workout,waterGoalAdditionMl:200});
  expect(useAppStore.getState().dailyGoal).toBe(1500);
});
it('keeps base changes and weather refreshes separate from accepted exercise increments',()=>{
  adultProfile();useAppStore.getState().addExercise({...workout,waterGoalAdditionMl:200});
  useAppStore.getState().updateProfile({weight:90});
  expect(useAppStore.getState()).toMatchObject({baseGoal:2900,dailyGoal:3100});
  useAppStore.getState().setWaterGoal(2000);
  useAppStore.getState().setWeather(35,85);
  useAppStore.getState().recalculateDailyGoal();
  useAppStore.getState().disableLocationAdaptation();
  expect(useAppStore.getState()).toMatchObject({baseGoal:2000,dailyGoal:2200});
  useAppStore.getState().useCalculatedWaterGoal();
  expect(useAppStore.getState().dailyGoal).toBe(3100);
  useAppStore.getState().setWaterGoal(0);useAppStore.getState().setWaterGoal(2000);
  expect(useAppStore.getState().dailyGoal).toBe(2000);
});
it('caps accepted exercise additions over multiple workouts without changing the base',()=>{
  adultProfile();for(let i=0;i<10;i++)useAppStore.getState().addExercise({...workout,waterGoalAdditionMl:200});
  expect(useAppStore.getState()).toMatchObject({baseGoal:2700,dailyGoal:3700});
});
it('persists accepted additions once and removes them at day rollover while retaining archive goals',async()=>{
  adultProfile();useAppStore.getState().addExercise({...workout,waterGoalAdditionMl:200});
  await flushAppStore();const saved=await zustandStorage.getItem('hydra-app-storage');
  useAppStore.setState({dailyGoal:0,todayExerciseLogs:[]});
  await zustandStorage.setItem('hydra-app-storage',String(saved));await useAppStore.persist.rehydrate();
  expect(useAppStore.getState().dailyGoal).toBe(2900);
  useAppStore.getState().recalculateDailyGoal();expect(useAppStore.getState().dailyGoal).toBe(2900);
  useAppStore.setState({lastResetDate:previousDate()});useAppStore.getState().checkAndResetDay();
  expect(useAppStore.getState()).toMatchObject({dailyGoal:2700,todayExerciseLogs:[]});
  expect(useAppStore.getState().history.at(-1)?.goal).toBe(2900);
});
it('does not retroactively credit old-version exercise compensation or opt-in-shaped fields',async()=>{
  adultProfile();await seed(4,{todayExerciseLogs:[{...workout,id:'old',timestamp:1,waterGoalAdditionMl:500,waterGoalAdditionVersion:1}]});
  expect(useAppStore.getState().dailyGoal).toBe(2700);
});
it('recalculates the adult starting water goal when the profile changes',()=>{
  useAppStore.getState().updateProfile({age:24,gender:'male',weight:83,height:183,activityLevel:'moderate'});
  expect(useAppStore.getState()).toMatchObject({waterGoalMode:'calculated',waterGoalMl:2700,dailyGoal:2700});
  useAppStore.getState().updateProfile({weight:90});
  expect(useAppStore.getState().dailyGoal).toBe(2900);
  useAppStore.getState().setWaterGoal(1500);
  useAppStore.getState().updateProfile({weight:95});
  expect(useAppStore.getState().dailyGoal).toBe(1500);
  useAppStore.getState().useCalculatedWaterGoal();
  expect(useAppStore.getState().dailyGoal).toBe(3050);
});
it('does not extrapolate the adult calculation to a child',()=>{
  useAppStore.getState().updateProfile({age:12,gender:'male',weight:45});
  expect(useAppStore.getState().dailyGoal).toBe(0);
  useAppStore.getState().setWaterGoal(1000);
  expect(useAppStore.getState().dailyGoal).toBe(1000);
});
it('tracks water only and ignores the retired beverage-entry action',()=>{
  useAppStore.getState().addWater(700);
  useAppStore.getState().addBeverage(drink);
  expect(useAppStore.getState()).toMatchObject({consumed:700,dailyGoal:2000,trackingMode:'water',todayBeverageLogs:[]});
});
test.each([NaN,Infinity,-1,0,5001])('rejects invalid water amount %s',amount=>{
  useAppStore.getState().addWater(amount);expect(useAppStore.getState().consumed).toBe(0);
});
it('removes a water entry once and corrects completion',()=>{
  useAppStore.getState().setWaterGoal(1000);
  useAppStore.getState().addWater(1000);
  expect(useAppStore.getState().todayGoalMet).toBe(true);
  const id=useAppStore.getState().todayLogs[0].id;
  useAppStore.getState().removeWater(id);useAppStore.getState().removeWater(id);
  expect(useAppStore.getState()).toMatchObject({consumed:0,todayGoalMet:false,currentStreak:0,longestStreak:0});
});
it('keeps a chosen water goal when profile, exercise or weather changes',()=>{
  useAppStore.getState().setWaterGoal(1500);
  useAppStore.getState().updateProfile({age:50,gender:'female',weight:95,city:'Bursa',wakeUpTime:'08:00'});
  useAppStore.getState().addExercise({exerciseId:'running',exerciseName:'Koşu',emoji:'🏃',durationMinutes:60,waterCompensation:999});
  useAppStore.getState().applyLocationWeather({location:{latitude:40,longitude:29,accuracy:20,observedAt:Date.now()},temperature:35,humidity:85,apparentTemperature:42});
  expect(useAppStore.getState().dailyGoal).toBe(1500);
  expect(useAppStore.getState().todayExerciseLogs[0].waterCompensation).toBe(0);
});
test.each([NaN,Infinity,-1,100,10001,1500.5])('rejects invalid water goal %s',goal=>{
  useAppStore.getState().setWaterGoal(goal);expect(useAppStore.getState().waterGoalMl).toBe(2000);
});
it('supports target-free water tracking without achievement',()=>{
  useAppStore.getState().setWaterGoal(0);useAppStore.getState().addWater(250);
  expect(useAppStore.getState()).toMatchObject({dailyGoal:0,waterGoalMl:0,consumed:250,todayGoalMet:false});
});
async function seed(version:number,patch:Record<string,unknown>) {
  await zustandStorage.setItem('hydra-app-storage',JSON.stringify({version,state:{...useAppStore.getState(),lastResetDate:getLogicalDate(),...patch}}));
  await useAppStore.persist.rehydrate();
}
it('restores automatic goals for legacy profiles without crediting their old drinks',async()=>{
  await seed(2,{userProfile:{...useAppStore.getState().userProfile,age:24,gender:'male',weight:83,activityLevel:'moderate'},
    manualFluidGoalMl:null,waterHabitGoalMl:null,consumed:2940,todayLogs:[{id:'water',amount:700,timestamp:1}],todayBeverageLogs:[drink]});
  expect(useAppStore.getState()).toMatchObject({waterGoalMode:'calculated',dailyGoal:2700,waterGoalMl:2700,consumed:700});
});
it('preserves explicitly chosen v3 goals during the v4 upgrade',async()=>{
  await seed(3,{waterGoalMl:1500,dailyGoal:1500,baseGoal:1500,consumed:250});
  expect(useAppStore.getState()).toMatchObject({waterGoalMode:'manual',dailyGoal:1500,consumed:250});
});
test.each([1,2])('migrates v%s fluid totals to known water without deleting raw history',async version=>{
  const history=[{date:previousDate(),consumed:2500,goal:2000,baseGoal:2000,intakeVersion:1,logs:[{id:'old-water',amount:300,timestamp:1}],beverageLogs:[drink],exerciseLogs:[]}];
  await seed(version,{consumed:2940,todayLogs:[{id:'water',amount:700,timestamp:1}],todayBeverageLogs:[drink],history,
    todayGoalMet:true,currentStreak:5,longestStreak:8,lastGoalMetDate:getLogicalDate(),waterHabitGoalMl:null});
  const state=useAppStore.getState();
  expect(state.consumed).toBe(700);expect(state.todayGoalMet).toBe(false);expect(state.currentStreak).toBe(0);
  expect(state.todayBeverageLogs).toEqual([drink]);expect(state.history).toEqual(history);
  expect(recordedWaterMl(state.history[0])).toBe(300);
  expect(state.legacyFluidDay?.consumed).toBe(2940);expect(state.legacyFluidStats?.longestStreak).toBe(8);
});
it('does not invent water for a legacy fluid total with no water logs',async()=>{
  await seed(2,{consumed:2000,todayLogs:[],todayBeverageLogs:[drink]});expect(useAppStore.getState().consumed).toBe(0);
});
it('retains known pre-fluid water consumption even if old log detail is missing',async()=>{
  await seed(0,{consumed:700,todayLogs:[],todayBeverageLogs:[drink]});expect(useAppStore.getState().consumed).toBe(700);
});
it('promotes an explicitly chosen plain-water habit to the main water goal',async()=>{
  await seed(2,{waterHabitGoalMl:1000,manualFluidGoalMl:2200,dailyGoal:2200});expect(useAppStore.getState().waterGoalMl).toBe(1000);
});
it('keeps target-free mode selected on upgrade',async()=>{
  await seed(2,{waterHabitGoalMl:null,manualFluidGoalMl:0,dailyGoal:0});expect(useAppStore.getState().dailyGoal).toBe(0);
});
it('persists v5 without crediting drinks again on rehydration',async()=>{
  useAppStore.getState().addWater(700);await flushAppStore();
  const saved=JSON.parse(String(await zustandStorage.getItem('hydra-app-storage')));expect(saved.version).toBe(5);
  useAppStore.setState({consumed:0});await zustandStorage.setItem('hydra-app-storage',JSON.stringify(saved));await useAppStore.persist.rehydrate();
  expect(useAppStore.getState().consumed).toBe(700);
});
const appleAttribution = { markURL: 'https://weatherkit.apple.com/assets/branding/en/Apple_Weather_mark_Dark.svg',
  legalPageURL: 'https://weatherkit.apple.com/legal-attribution.html' };
it('clears legacy weather cache on rehydration while keeping water, location choice and streaks', async () => {
  adultProfile(); useAppStore.getState().addWater(700);
  useAppStore.setState({ weatherTemp: 35, weatherHumidity: 85, weatherUpdatedAt: Date.now(),
    locationMode: 'manual', longestStreak: 8 });
  await flushAppStore(); await useAppStore.persist.rehydrate();
  expect(useAppStore.getState()).toMatchObject({ consumed: 700, locationMode: 'manual', longestStreak: 8,
    weatherTemp: null, weatherHumidity: null, weatherUpdatedAt: null, weatherAttribution: null });
});
it('retains valid Apple weather with attribution and clears it on reset or city change', async () => {
  useAppStore.getState().applyLocationWeather({ location: { latitude: 40.1956, longitude: 29.0623, accuracy: null, observedAt: Date.now() },
    city: 'Bursa', temperature: 35, humidity: 85, apparentTemperature: 42, attribution: appleAttribution });
  await flushAppStore(); await useAppStore.persist.rehydrate();
  expect(useAppStore.getState()).toMatchObject({ weatherTemp: 35, weatherProvider: 'apple-weather',
    weatherAttribution: appleAttribution, lastLocation: { latitude: 40.196, longitude: 29.062 } });
  useAppStore.getState().updateProfile({ city: 'London' });
  expect(useAppStore.getState()).toMatchObject({ weatherTemp: null, weatherAttribution: null, lastLocation: null });
  useAppStore.getState().resetAll();
  expect(useAppStore.getState()).toMatchObject({ weatherProvider: null, weatherAttribution: null });
});
it('archives the old day before changing target and retains legacy context',()=>{
  useAppStore.setState({lastResetDate:previousDate(),consumed:700,todayLogs:[{id:'w',amount:700,timestamp:1}],todayBeverageLogs:[drink],
    legacyFluidDay:{date:previousDate(),consumed:2940,goal:2000,baseGoal:2000}});
  useAppStore.getState().setWaterGoal(1500);
  const state=useAppStore.getState();expect(state.history[0]).toMatchObject({trackingMode:'water',consumed:700,goal:2000,legacyFluid:{consumed:2940}});
  expect(state.history[0].beverageLogs).toEqual([drink]);expect(state.consumed).toBe(0);expect(state.dailyGoal).toBe(1500);
});
it('does not truncate a long water streak at the archive boundary',()=>{
  useAppStore.setState({lastResetDate:previousDate(),consumed:2000,dailyGoal:2000,todayGoalMet:true,currentStreak:100,longestStreak:100});
  useAppStore.getState().checkAndResetDay();expect(useAppStore.getState().currentStreak).toBe(100);
});
it('rolls back only today’s record, preserving a lifetime streak outside the archive',()=>{
  useAppStore.setState({longestStreak:80,longestStreakBeforeToday:80,currentStreak:80,lastGoalMetDate:previousDate()});
  useAppStore.getState().addWater(2000);
  expect(useAppStore.getState().longestStreak).toBe(81);
  const id=useAppStore.getState().todayLogs[0].id;
  useAppStore.getState().removeWater(id);
  expect(useAppStore.getState().longestStreak).toBe(80);
  useAppStore.getState().addWater(2000);
  expect(useAppStore.getState().longestStreak).toBe(81);
  useAppStore.getState().setWaterGoal(3000);
  expect(useAppStore.getState().longestStreak).toBe(80);
});
it('preserves legacy lifetime records when the pre-today checkpoint was not stored',async()=>{
  await seed(3,{longestStreak:80,longestStreakBeforeToday:undefined});
  useAppStore.getState().addWater(2000);
  useAppStore.getState().removeWater(useAppStore.getState().todayLogs[0].id);
  expect(useAppStore.getState().longestStreak).toBe(80);
});
