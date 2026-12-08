// Görüntü keskinliği. Oyunun bütün kodu 1024×768'lik bir dünyada yazıldı ve öyle kalıyor. Ama tuval bu boyutta
// açılırsa tarayıcı onu Retina ekrana ya da büyük pencereye sığdırırken yumuşatarak büyütür ve görüntü bulanık olur.
// Bu yüzden tuvali ekranın gerçek piksel sayısına yakın açıyoruz (ör. Retina'da 2048×1536). Her sahnenin
// kamerası da aynı oranda yakınlaşır, böylece sahneler kendini hâlâ 1024×768 sanır.

import { GameObjects, Plugins, Scene, Scenes } from 'phaser';

export const WIDTH = 1024;
export const HEIGHT = 768;
/** Ekranın kenarına yaslanan düğme ve kutuların kenardan uzaklığı: yanlarda MARGIN, altta MARGIN_BOTTOM. */
export const MARGIN = 20;
export const MARGIN_BOTTOM = 16;

const fit = Math.min(window.innerWidth / WIDTH, window.innerHeight / HEIGHT);
/**
 * Tuvalin 1024×768'e oranı. Açılışta pencerenin ve ekranın piksel yoğunluğuna göre bir kez seçilir. Tam sayı
 * tutuyoruz, çünkü Avatar gibi piksel çizimler ancak tam sayı oranda eşit karelerle büyür. 2 üst sınır: büyük
 * ekranda 3 kat (3072×2304) biraz daha keskin ama GPU'yu çok yoruyor ve dizüstü bilgisayarı ısıtıyor (ölçüm: Ana
 * ekranda 60 kare/sn'de Mac GPU kullanımı 3 katta %55-62, 2 katta %45).
 */
export const RESOLUTION = Math.min(2, Math.max(1, Math.ceil(window.devicePixelRatio * fit)));

/**
 * Ana kamerayı 1024×768'lik dünyayı tuvalin tamamında gösterecek şekilde ayarlar. Bir sahne kamerasını
 * küçültürse (ör. Mini Oyun yarış şeridinin altına sığarken) kendi ölçeğini bununla çarpar.
 */
export function fitCamera(scene: Scene) {
    scene.cameras.main.setZoom(RESOLUTION).centerOn(WIDTH / 2, HEIGHT / 2);
}

/**
 * Bütün sahnelere kurulan eklenti: kamera her sahne açılışında yeniden oluştuğu için create()'ten önce ayarlanır;
 * sahneye eklenen her yazı da tuvalin çözünürlüğünde çizilir, yoksa büyütülünce yine bulanık kalır.
 */
export class Sharpness extends Plugins.ScenePlugin {
    boot() {
        const events = this.systems!.events;
        events.on(Scenes.Events.READY, () => fitCamera(this.scene!));
        events.on(Scenes.Events.ADDED_TO_SCENE, (object: GameObjects.GameObject) => {
            if (object instanceof GameObjects.Text) object.setResolution(RESOLUTION);
        });
    }
}
