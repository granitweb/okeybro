/* ==========================================================================
   ОКей,Бро — товары.
   СЕЙЧАС ЗДЕСЬ ДЕМО (source: 'demo'): названия, цены, размеры и цвета — примеры для показа дизайна,
   по одному-два товара на каждую категорию из ТЗ (иначе пустые категории не видны в фильтрах).
   Потом этот файл будет целиком перезаписывать tools/tg_sync.py из Telegram-канала магазина
   (как каталог авто на сайте «КОМФОРТ»). Пока синхронизации нет — товары можно править здесь вручную.

   Поля товара:
     id        — число, у товаров из канала — номер поста
     title     — название
     category  — id категории из data/content.js (sections → categories). Раздел (одежда / аксессуары / чемоданы) сайт определяет сам
     price     — число без пробелов; 0 — «Цена в магазине»;  oldPrice — старая цена (зачёркнутая) или 0
     badge     — 'Новинка', 'Хит' или ''. Товар из канала считается новинкой и без badge первые newDays дней
     colors    — названия цветов из content.js (colors); первый — цвет рисунка, пока нет фото
     sizes     — размеры; у аксессуаров можно []
     description — текст для окна товара
     photos    — ['assets/products/<id>/01.webp', …]; thumb — обложка для карточки; пусто — рисунок по icon
     icon      — рисунок вместо фото (список — в content.js, над sections); пусто — рисунок категории
     date      — дата публикации ('2026-12-14'); postUrl — ссылка на пост в канале
   ========================================================================== */

window.OKEYBRO_PRODUCTS_UPDATED_AT = '';
window.OKEYBRO_PRODUCTS = [
  // ---------- Одежда ----------
  { id: 1,  title: 'Худи оверсайз',              category: 'hoodies',      icon: 'hoodie', price: 4990,  oldPrice: 0,     badge: 'Новинка', colors: ['чёрный', 'серый', 'светло-серый'], sizes: ['S', 'M', 'L', 'XL'], description: 'Плотный футер с начёсом, свободный крой, капюшон на кулиске.', source: 'demo' },
  { id: 2,  title: 'Футболка оверсайз с принтом', category: 'tees',        icon: 'tee',    price: 2490,  oldPrice: 0,     badge: 'Новинка', colors: ['белый', 'чёрный'], sizes: ['S', 'M', 'L', 'XL', 'XXL'], description: 'Хлопок 100%, спущенное плечо, принт на спине.', source: 'demo' },
  { id: 3,  title: 'Бомбер',                     category: 'outer',        icon: 'puffer', price: 6990,  oldPrice: 0,     badge: 'Новинка', colors: ['хаки', 'чёрный'], sizes: ['M', 'L', 'XL'], description: 'Лёгкий бомбер на молнии, манжеты и низ в рубчик, нашивка на рукаве.', source: 'demo' },
  { id: 4,  title: 'Джинсы прямые',              category: 'jeans',        icon: 'pants',  price: 4990,  oldPrice: 0,     badge: 'Хит',     colors: ['графит', 'синий'], sizes: ['30', '31', '32', '33', '34'], description: 'Свободная посадка, плотный деним с потёртостями.', source: 'demo' },
  { id: 5,  title: 'Куртка утеплённая',          category: 'outer',        icon: 'puffer', price: 9990,  oldPrice: 11990, badge: 'Хит',     colors: ['графит', 'светло-серый'], sizes: ['M', 'L', 'XL'], description: 'Стёганая, высокий воротник, на зиму.', source: 'demo' },
  { id: 6,  title: 'Рубашка из хлопка',          category: 'shirts',       icon: 'shirt',  price: 3990,  oldPrice: 0,     badge: '',        colors: ['графит', 'белый'], sizes: ['S', 'M', 'L'], description: 'Прямой крой, нагрудный карман.', source: 'demo' },
  { id: 7,  title: 'Футболка базовая',           category: 'tees',         icon: 'tee',    price: 1490,  oldPrice: 0,     badge: 'Хит',     colors: ['чёрный', 'серый', 'белый'], sizes: ['S', 'M', 'L', 'XL'], description: 'Плотный хлопок, круглый вырез.', source: 'demo' },
  { id: 8,  title: 'Поло трикотажное',           category: 'polo',         icon: 'polo',   price: 2790,  oldPrice: 3290,  badge: '',        colors: ['чёрный', 'белый', 'синий'], sizes: ['M', 'L', 'XL'], description: 'Пике, воротник на пуговицах.', source: 'demo' },
  { id: 9,  title: 'Свитшот базовый',            category: 'sweatshirts',  icon: 'hoodie', price: 3790,  oldPrice: 0,     badge: '',        colors: ['светло-серый', 'чёрный'], sizes: ['S', 'M', 'L', 'XL'], description: 'Мягкий футер, без капюшона.', source: 'demo' },
  { id: 10, title: 'Джемпер-полузамок',          category: 'jumpers',      icon: 'zip',    price: 4290,  oldPrice: 0,     badge: 'Новинка', colors: ['графит', 'бежевый'], sizes: ['M', 'L', 'XL'], description: 'Вязаный, воротник-стойка на короткой молнии.', source: 'demo' },
  { id: 11, title: 'Брюки классические',         category: 'pants',        icon: 'pants',  price: 4490,  oldPrice: 0,     badge: '',        colors: ['чёрный', 'серый'], sizes: ['30', '32', '34', '36'], description: 'Прямой крой, стрелки.', source: 'demo' },
  { id: 12, title: 'Спортивные штаны',           category: 'joggers',      icon: 'pants',  price: 2990,  oldPrice: 0,     badge: '',        colors: ['чёрный', 'серый'], sizes: ['S', 'M', 'L', 'XL'], description: 'Трикотаж, резинка по низу, карманы на молнии.', source: 'demo' },
  { id: 13, title: 'Жилетка стёганая',           category: 'vests',        icon: 'vest',   price: 4990,  oldPrice: 5990,  badge: '',        colors: ['чёрный', 'хаки'], sizes: ['M', 'L', 'XL'], description: 'Лёгкий утеплитель, воротник-стойка.', source: 'demo' },
  { id: 14, title: 'Шорты карго',                category: 'shorts',       icon: 'shorts', price: 2490,  oldPrice: 0,     badge: '',        colors: ['бежевый', 'чёрный'], sizes: ['S', 'M', 'L', 'XL'], description: 'Накладные карманы, хлопок.', source: 'demo' },
  { id: 15, title: 'Спортивный костюм',          category: 'tracksuits',   icon: 'zip',    price: 6990,  oldPrice: 0,     badge: 'Хит',     colors: ['чёрный', 'графит'], sizes: ['M', 'L', 'XL', 'XXL'], description: 'Олимпийка на молнии и штаны, плотный трикотаж.', source: 'demo' },
  { id: 16, title: 'Летний костюм: поло и шорты', category: 'summer-suits', icon: 'polo',  price: 4490,  oldPrice: 0,     badge: '',        colors: ['белый', 'бежевый'], sizes: ['M', 'L', 'XL'], description: 'Лёгкий хлопок, комплект из двух вещей.', source: 'demo' },
  { id: 17, title: 'Худи на молнии',             category: 'hoodies',      icon: 'zip',    price: 5490,  oldPrice: 0,     badge: '',        colors: ['серый', 'чёрный'], sizes: ['M', 'L', 'XL'], description: 'На молнии, два кармана, манжеты в рубчик.', source: 'demo' },

  // ---------- Аксессуары ----------
  { id: 101, title: 'Ремень кожаный',            category: 'belts',        icon: 'belt',      price: 1990, oldPrice: 0,    badge: 'Хит',     colors: ['чёрный', 'коричневый'], sizes: ['105', '115', '125'], description: 'Натуральная кожа, металлическая пряжка.', source: 'demo' },
  { id: 102, title: 'Портмоне кожаное',          category: 'wallets',      icon: 'wallet',    price: 2290, oldPrice: 2790, badge: '',        colors: ['коричневый', 'чёрный'], sizes: [], description: 'Кожа, 8 отделений для карт, отсек для монет.', source: 'demo' },
  { id: 103, title: 'Сумка через плечо',         category: 'bags',         icon: 'bag',       price: 2490, oldPrice: 0,    badge: 'Хит',     colors: ['чёрный', 'графит'], sizes: [], description: 'Регулируемый ремень, два отделения.', source: 'demo' },
  { id: 104, title: 'Кепка',                     category: 'hats',         icon: 'cap',       price: 1490, oldPrice: 0,    badge: '',        colors: ['чёрный', 'бежевый'], sizes: ['One size'], description: 'Хлопок, регулировка сзади.', source: 'demo' },
  { id: 105, title: 'Шапка бини',                category: 'hats',         icon: 'beanie',    price: 1290, oldPrice: 0,    badge: 'Новинка', colors: ['серый', 'чёрный'], sizes: ['One size'], description: 'Вязаная, с отворотом.', source: 'demo' },
  { id: 106, title: 'Сумка-бананка',             category: 'waist-bags',   icon: 'waist',     price: 1990, oldPrice: 0,    badge: 'Новинка', colors: ['чёрный', 'графит'], sizes: [], description: 'Носится на поясе или через плечо.', source: 'demo' },
  { id: 107, title: 'Рюкзак городской',          category: 'backpacks',    icon: 'backpack',  price: 3990, oldPrice: 0,    badge: 'Хит',     colors: ['чёрный', 'графит'], sizes: [], description: 'Отделение для ноутбука, карман спереди.', source: 'demo' },
  { id: 108, title: 'Портфель для документов',   category: 'briefcases',   icon: 'briefcase', price: 4490, oldPrice: 0,    badge: '',        colors: ['чёрный', 'коричневый'], sizes: [], description: 'Формат А4, ручка и съёмный плечевой ремень.', source: 'demo' },
  { id: 109, title: 'Дорожная сумка',            category: 'travel-bags',  icon: 'duffel',    price: 3490, oldPrice: 0,    badge: '',        colors: ['чёрный', 'хаки'], sizes: [], description: 'Вместительная, для спортзала и поездок.', source: 'demo' },
  { id: 110, title: 'Носки, набор 5 пар',        category: 'socks',        icon: 'socks',     price: 790,  oldPrice: 0,    badge: '',        colors: ['чёрный', 'белый', 'серый'], sizes: ['39–42', '43–46'], description: 'Хлопок с эластаном.', source: 'demo' },
  { id: 111, title: 'Трусы-боксеры, набор 3 шт.', category: 'underwear',   icon: 'underwear', price: 1290, oldPrice: 0,    badge: '',        colors: ['чёрный', 'серый'], sizes: ['M', 'L', 'XL'], description: 'Мягкий хлопок, широкая резинка.', source: 'demo' },
  { id: 112, title: 'Ремень текстильный',        category: 'belts',        icon: 'belt',      price: 990,  oldPrice: 0,    badge: '',        colors: ['чёрный', 'хаки'], sizes: ['One size'], description: 'Плотная стропа, пряжка-скоба.', source: 'demo' },

  // ---------- Чемоданы ----------
  { id: 201, title: 'Чемодан из полипропилена, M', category: 'suitcases-pp',     icon: 'suitcase', price: 7990, oldPrice: 0,    badge: 'Новинка', colors: ['чёрный', 'серый'], sizes: ['S', 'M', 'L'], description: 'Лёгкий прочный корпус, 4 колеса, кодовый замок.', source: 'demo' },
  { id: 202, title: 'Чемодан из полипропилена, L', category: 'suitcases-pp',     icon: 'suitcase', price: 9490, oldPrice: 0,    badge: '',        colors: ['графит', 'белый'], sizes: ['L'], description: 'Большой: для поездок на 2 недели.', source: 'demo' },
  { id: 203, title: 'Чемодан тканевый',            category: 'suitcases-fabric', icon: 'suitcase', price: 6990, oldPrice: 7990, badge: '',        colors: ['чёрный', 'синий'], sizes: ['S', 'M'], description: 'Плотная ткань, внешние карманы, расширение по высоте.', source: 'demo' },
];
