/// <reference types="vite/client" />

interface ImportMetaEnv {
    // Ölçüm ve Geri Bildirim Worker'ının adresi (worker/). Yalnızca yayın derlemesinde kullanılır: .env.production
    readonly VITE_OLCUM_URL?: string;
}

// Oyunun sürümü: derlemedeki commit'in kısa hash'i (vite/version.mjs).
declare const __APP_VERSION__: string;
