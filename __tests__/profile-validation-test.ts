import { validatePhysicalProfile } from '../src/core/profile-validation';
import { english } from '../src/i18n/translations';

const input = { age: '24', weight: '83', height: '175', gender: 'male' as const };

describe('shared physical profile validation', () => {
  test.each(['83.5', '83,5', ' 83.5 '])('accepts complete decimal weight %s', (weight) => {
    expect(validatePhysicalProfile({ ...input, weight })).toMatchObject({
      valid: true, values: { age: 24, weight: 83.5, height: 175, gender: 'male' },
    });
  });
  test.each(['0', '-1', '1..2', '1,2,3', '83kg', 'Infinity', 'NaN', '501'])(
    'does not silently truncate or accept invalid weight %s', (weight) => {
      expect(validatePhysicalProfile({ ...input, weight })).toMatchObject({
        valid: false, errors: { weight: expect.any(String) },
      });
    }
  );
  test.each(['0', '24.5', '999', ''])('rejects invalid age %s', (age) => {
    expect(validatePhysicalProfile({ ...input, age }).valid).toBe(false);
  });
  test.each(['0', '175.5', '999'])('rejects invalid height %s', (height) => {
    expect(validatePhysicalProfile({ ...input, height }).valid).toBe(false);
  });
  it('requires an explicit gender choice', () => {
    expect(validatePhysicalProfile({ ...input, gender: null }).valid).toBe(false);
  });
  it('does not introduce an adult-only eligibility gate', () => {
    expect(validatePhysicalProfile({ ...input, age: '12', weight: '25', height: '130' }).valid).toBe(true);
  });
  it('has English messages for every validation error', () => {
    const result = validatePhysicalProfile({ age: '', weight: '', height: '', gender: null });
    for (const error of Object.values(result.errors)) expect(english[error!]).toBeDefined();
  });
});
