// Oyunun sürümü: derlenen commit'in kısa hash'i. Ölçüm kayıtlarına eklenir; böylece bir denge değişikliğinin
// öncesi ve sonrası karşılaştırılabilir. git yoksa 'dev'.
import { execSync } from 'node:child_process';

export function appVersion () {
    try {
        return execSync('git rev-parse --short HEAD', { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim() || 'dev';
    } catch {
        return 'dev';
    }
}
