// Wrangler .html dosyalarını metin olarak içe aktarır (varsayılan "Text" kuralı).
declare module '*.html' {
    const content: string;
    export default content;
}
