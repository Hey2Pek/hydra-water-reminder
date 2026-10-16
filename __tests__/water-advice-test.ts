import { exerciseWaterAdvice } from '../src/core/exercise-water-advice';
import { waterGoalForUpgrade, waterProgress, recordedWaterMl } from '../src/core/water-plan';
const now=1700000000000;
it('gives short guidance, not fixed ml or a target debt',()=>{
 const short=exerciseWaterAdvice({durationMinutes:30,intensity:'moderate'});
 expect(short).toContain('susadıkça');expect(short).not.toMatch(/\d+\s*ml/);
 const long=exerciseWaterAdvice({durationMinutes:90,intensity:'vigorous'});expect(long).toContain('elektrolit');expect(long).toContain('fazla içmeye');
});
it('uses fresh heat and humidity information without numeric compensation',()=>{
 const input={durationMinutes:30,temperature:29,humidity:85,apparentTemperature:34,weatherUpdatedAt:now,now};
 expect(exerciseWaterAdvice(input)).toContain('Sıcakta');
 expect(exerciseWaterAdvice({...input,weatherUpdatedAt:now-4*3600000})).not.toContain('Sıcakta');
});
it('guards target-free and invalid progress',()=>{expect(waterProgress(500,0)).toBe(0);expect(waterProgress(NaN,2000)).toBe(0);expect(waterProgress(700,2000)).toBe(35);});
it('does not mistake a known fluid amount for plain water',()=>{
 expect(recordedWaterMl({intakeVersion:1,consumed:2940,logs:[{amount:700}]})).toBe(700);
 expect(recordedWaterMl({intakeVersion:1,consumed:2940,logs:[]})).toBe(0);
 expect(recordedWaterMl({consumed:700,logs:[]})).toBe(700);
});
it('respects explicit water and zero-goal preferences on upgrade',()=>{
 expect(waterGoalForUpgrade({waterHabitGoalMl:1000,dailyGoal:2000})).toBe(1000);
 expect(waterGoalForUpgrade({manualFluidGoalMl:0,dailyGoal:2000})).toBe(0);
});
