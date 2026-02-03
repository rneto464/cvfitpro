export const CREDIT_COSTS = {
  BASE_OPTIMIZATION: 3,
  ADDITIONAL_LANGUAGE: 1,
  COVER_LETTER: 2,
} as const;

export const MAX_LANGUAGES_PER_PACKAGE: Record<string, number> = {
  test: 1,
  basic: 2,
  popular: 3,
  pro: 5,
};

export const COVER_LETTER_INCLUDED: Record<string, boolean> = {
  test: false,
  basic: false,
  popular: true,
  pro: true,
};
