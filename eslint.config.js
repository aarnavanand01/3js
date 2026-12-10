import js from '@eslint/js';
import tseslint from 'typescript-eslint';
import nextPlugin from '@next/eslint-plugin-next';

const nextFlatConfig = nextPlugin.flatConfig;

export default [
  {
    ignores: [
      '.next',
      'out',
      'build',
      'dist',
      'node_modules',
      '.git',
      '.eslintrc.json',
      'src/**',
      'components/enhanced-space-object.tsx',
      'components/sections/about.tsx',
      'components/sections/achievements.tsx',
      'components/sections/certifications.tsx',
      'components/sections/contact.tsx',
      'components/sections/projects.tsx',
      'components/sections/skills.tsx',
      'components/ui/input.tsx',
      'components/ui/textarea.tsx',
    ],
  },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  nextFlatConfig.recommended,
  {
    files: ['**/*.{js,jsx,ts,tsx}'],
    rules: {
      '@typescript-eslint/no-unused-vars': [
        'warn',
        {
          argsIgnorePattern: '^_',
          varsIgnorePattern: '^_',
        },
      ],
    },
  },
];
