import { HydrationEngine } from '../src/core/ai/hydrationEngine';
import { calculateHourlyWeatherAdjustment } from '../src/core/ai/weatherExposureEngine';

const at = (clock: string) => new Date('2026-10-14T' + clock + ':00');
const plan = (clock: string, consumed = 0, goal = 2700) =>
  HydrationEngine.generateTimeSlots(goal, '07:00', '23:00', consumed, at(clock));

describe('flexible drinking plan: never catch up on missing logs', () => {
  it('does not put the entire unlogged daily target into the final slot', () => {
    const original = plan('06:00');
    const late = plan('21:55');
    const final = late.find(slot => slot.label === '22:00')!;
    expect(final.amount).toBe(original.find(slot => slot.label === '22:00')!.amount);
    expect(final.amount).toBeLessThan(100);
    expect(final.amount).not.toBe(2700);
  });
  test.each(['07:15', '12:45', '20:30', '21:55'])('never increases future portions at %s to cover missed logs', (clock) => {
    const original = plan('06:00');
    const current = plan(clock);
    current.forEach((slot, index) => expect(slot.amount).toBeLessThanOrEqual(original[index].amount));
  });
  it('reduces future portions when earlier logged intake leaves less than the plan', () => {
    const slots = plan('12:45', 2600);
    const future = slots.filter(slot => slot.hour * 60 + slot.minute >= 12 * 60 + 45);
    expect(future.reduce((sum, slot) => sum + slot.amount, 0)).toBeLessThanOrEqual(100);
    expect(future.every(slot => slot.amount >= 0)).toBe(true);
  });
  it('sets future suggestions to zero after reaching the target', () => {
    expect(plan('12:45', 2800).filter(slot => slot.hour >= 13).every(slot => slot.amount === 0)).toBe(true);
  });
  test.each([1, 10, 50, 1700, 2700, 3500])('allocates a fresh %s ml plan without negative rounding leftovers', (goal) => {
    const slots = plan('06:00', 0, goal);
    expect(slots.reduce((sum, slot) => sum + slot.amount, 0)).toBe(goal);
    expect(slots.every(slot => Number.isFinite(slot.amount) && slot.amount >= 0)).toBe(true);
  });
  test.each([0, -1, NaN, Infinity])('does not generate a plan for invalid goal %s', (goal) => {
    expect(plan('06:00', 0, goal)).toEqual([]);
  });
  it('does not cut long waking windows off after 16 hours', () => {
    const slots = HydrationEngine.generateTimeSlots(2700, '04:00', '23:00', 0, at('03:00'));
    expect(slots).toHaveLength(19);
    expect(slots[18].label).toBe('22:00');
  });
  it('keeps an upcoming overnight plan visible before the waking window', () => {
    const slots = HydrationEngine.generateTimeSlots(2700, '22:00', '06:00', 0, at('20:00'));
    expect(slots.map(slot => slot.label)).toEqual(['22:00', '23:00', '00:00', '01:00', '02:00', '03:00', '04:00', '05:00']);
    expect(slots.reduce((sum, slot) => sum + slot.amount, 0)).toBeGreaterThan(0);
    expect(slots.reduce((sum, slot) => sum + slot.amount, 0)).toBeLessThan(2700);
  });
  it('does not compress a daily target into a one-hour waking window', () => {
    const slots = HydrationEngine.generateTimeSlots(2700, '22:00', '23:00', 0, at('21:00'));
    expect(slots).toHaveLength(1);
    expect(slots[0].amount).toBeGreaterThan(0);
    expect(slots[0].amount).toBeLessThan(300);
  });
  it('does not concentrate the overnight target into its remaining hours', () => {
    const original = HydrationEngine.generateTimeSlots(2700, '22:00', '06:00', 0, at('20:00'));
    const overnight = HydrationEngine.generateTimeSlots(2700, '22:00', '06:00', 0, at('01:30'));
    overnight.forEach((slot, index) => expect(slot.amount).toBeLessThanOrEqual(original[index].amount));
  });
  it('normalizes an invalid consumption count without emitting NaN', () => {
    expect(plan('12:45', NaN).every(slot => Number.isFinite(slot.amount))).toBe(true);
  });
});

describe('weather adjustment input invariants, not clinical validation', () => {
  it('does not separately multiply high humidity when apparent temperature is fixed', () => {
    expect(calculateHourlyWeatherAdjustment(35, 85)).toBe(calculateHourlyWeatherAdjustment(35, 45));
  });
  it('does not turn apparent temperature into a measured fluid debt', () => {
    const values = [24, 30, 35, 40].map(temp => calculateHourlyWeatherAdjustment(temp, 45));
    expect(values).toEqual([0, 0, 0, 0]);
  });
  test.each([-1, 101, Infinity, NaN])('ignores invalid humidity %s', (humidity) => {
    expect(calculateHourlyWeatherAdjustment(35, humidity)).toBe(0);
  });
  test.each([-1, 0, Infinity, NaN])('ignores invalid duration %s', (duration) => {
    expect(calculateHourlyWeatherAdjustment(35, 45, duration)).toBe(0);
  });
  it('does not prescribe fluid from a fractional travel observation', () => {
    expect(calculateHourlyWeatherAdjustment(40, 45, 0.5)).toBe(0);
  });
});
