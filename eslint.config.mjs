// Biçimi Prettier denetler; buradaki kurallar CODING_STANDARDS'ın araçla yakalanabilen [kesin] kurallarıdır.
// Kapanış parantezi yorumu (Yorumlar 4) ESLint'te değil, `npm run lint`'teki grep adımında.
import { defineConfig, globalIgnores } from 'eslint/config';
import tseslint from 'typescript-eslint';
import sonarjs from 'eslint-plugin-sonarjs';
import { importX } from 'eslint-plugin-import-x';

export default defineConfig(
    globalIgnores(['dist/', 'worker/worker-configuration.d.ts', 'worker/.wrangler/']),
    {
        files: ['**/*.{ts,mjs,js}'],
        languageOptions: { parser: tseslint.parser },
        plugins: { '@typescript-eslint': tseslint.plugin, sonarjs, 'import': importX },
        linterOptions: { reportUnusedDisableDirectives: 'error' },
        rules: {
            // İsimler 5. Mevcut ihlaller issue 27'de giderilene kadar uyarı.
            '@typescript-eslint/no-magic-numbers': [
                'warn',
                {
                    ignore: [0, 1, -1, 2],
                    ignoreEnums: true,
                    ignoreNumericLiteralTypes: true,
                    ignoreReadonlyClassProperties: true,
                    ignoreTypeIndexes: true
                }
            ],
            // Yorumlar 5.
            'sonarjs/no-commented-code': 'error',
            // `node --test` uzantısız göreli import'u çözemez; saf modüller ancak `.ts` ile yüklenir. Hangi modülün saf
            // olduğu dosya adından anlaşılmadığı için kural her yerde geçerli.
            'import/extensions': ['error', 'always', { ignorePackages: true }],
            // Fonksiyonlar 6. Yaklaşık: Phaser'ın `setVisible(false)` gibi API çağrılarını da yakalar.
            'no-restricted-syntax': [
                'warn',
                {
                    selector: ':matches(CallExpression, NewExpression) > Literal.arguments[raw=/^(true|false)$/]',
                    message: 'Bayrak argüman: true/false geçirmek yerine iki ayrı fonksiyon yaz (CODING_STANDARDS).'
                }
            ]
        }
    },
    {
        // Testlerdeki sayılar beklenen değerlerdir; ad vermek testi okuyanı tanıma götürmekten başka bir şey yapmaz.
        files: ['tests/**'],
        rules: { '@typescript-eslint/no-magic-numbers': 'off' }
    }
);
