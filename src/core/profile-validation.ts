import type { Gender } from '../store/useAppStore';

export interface PhysicalProfileInput {
  age: string;
  weight: string;
  height: string;
  gender: Gender | null;
}

export type ProfileField = keyof PhysicalProfileInput;
export type ProfileErrors = Partial<Record<ProfileField, string>>;

export type PhysicalProfileValidation = {
  valid: false;
  errors: ProfileErrors;
} | {
  valid: true;
  errors: ProfileErrors;
  values: { age: number; weight: number | null; height: number | null; gender: Gender };
};

// Broad input sanity limits, NOT medical suitability or age eligibility rules.
// A well-formed profile does not validate the water estimate for that person.
const parsePositiveNumber = (raw: string, integer = false): number | null => {
  const normalized = raw.trim().replace(',', '.');
  if (!(integer ? /^\d+$/ : /^\d+(?:\.\d+)?$/).test(normalized)) return null;
  const value = Number(normalized);
  return Number.isFinite(value) && value > 0 ? value : null;
};

export function validatePhysicalProfile(input: PhysicalProfileInput): PhysicalProfileValidation {
  const age = parsePositiveNumber(input.age, true);
  const weight = parsePositiveNumber(input.weight);
  const height = parsePositiveNumber(input.height, true);
  const errors: ProfileErrors = {};
  if (age === null || age > 130) errors.age = 'Yaş için 1–130 arasında tam sayı girin.';
  if (input.weight.trim() && (weight === null || weight > 500)) errors.weight = 'Kilo için 0’dan büyük, en fazla 500 kg geçerli bir sayı girin.';
  if (input.height.trim() && (height === null || height > 300)) errors.height = 'Boy için 1–300 cm arasında tam sayı girin.';
  if (!['male', 'female', 'other'].includes(input.gender ?? '')) {
    errors.gender = 'Bir cinsiyet seçeneği seçin.';
  }
  if (Object.keys(errors).length > 0) return { valid: false, errors };
  return {
    valid: true,
    errors: {},
    values: { age: age!, weight, height, gender: input.gender! },
  };
}
