/** @type {import('jest').Config} */
const config = {
  projects: [
    {
      displayName: 'backend',
      clearMocks: true,
      preset: 'ts-jest',
      testEnvironment: 'node',
      roots: ['<rootDir>/src'],
      moduleNameMapper: {
        '^@/(.*)$': '<rootDir>/src/$1',
      },
    },
    {
      // Pure frontend logic (formatters, sorting, guards). Components are checked in the browser.
      displayName: 'frontend',
      clearMocks: true,
      testEnvironment: 'node',
      roots: ['<rootDir>/static/frontend/src'],
      testMatch: ['**/*.test.ts'],
      transform: {
        '^.+\\.ts$': [
          'ts-jest',
          {
            tsconfig: {
              target: 'ES2022',
              module: 'commonjs',
              strict: true,
              noUncheckedIndexedAccess: true,
              esModuleInterop: true,
              isolatedModules: true,
            },
          },
        ],
      },
      moduleNameMapper: {
        '^@shared/(.*)$': '<rootDir>/src/shared/$1',
      },
    },
  ],
  collectCoverageFrom: ['src/**/*.ts', '!src/**/*.d.ts'],
};

export default config;
