/* ==========================================================================
   ОКЕЙ БРО — товары.
   СЕЙЧАС ЗДЕСЬ ДЕМО (source: 'demo'): названия, цены, размеры и цвета — примеры для показа дизайна.
   Потом этот файл будет целиком перезаписывать tools/tg_sync.py из Telegram-канала магазина
   (как каталог авто на сайте «КОМФОРТ»). Пока синхронизации нет — товары можно править здесь вручную.

   Поля товара:
     id        — число, у товаров из канала — номер поста
     title     — название
     category  — id категории из data/content.js (sections → categories): tees, hoodies, shirts, pants, outer,
                 clothes-other, bags, belts, wallets, hats, acc-other. Раздел (одежда / аксессуары) сайт определяет сам
     price     — число без пробелов; 0 — «Цена в магазине»;  oldPrice — старая цена (зачёркнутая) или 0
     badge     — 'Новинка', 'Хит' или ''. Товар из канала считается новинкой и без badge первые newDays дней
     colors    — названия цветов из content.js (colors); первый — цвет рисунка, пока нет фото
     sizes     — размеры; у аксессуаров можно []
     description — текст для окна товара
     photos    — ['assets/products/<id>/01.webp', …]; thumb — обложка для карточки; пусто — рисунок по icon
     icon      — рисунок вместо фото: tee, hoodie, zip, shirt, pants, puffer, cap, beanie, bag, belt, wallet
     date      — дата публикации ('2026-12-14'); postUrl — ссылка на пост в канале
   ========================================================================== */

window.OKEYBRO_PRODUCTS_UPDATED_AT = '';
window.OKEYBRO_PRODUCTS = [
  // ---------- Одежда ----------
  { id: 1,  title: 'Худи оверсайз',            category: 'hoodies', icon: 'hoodie', price: 4990,  oldPrice: 0,    badge: 'Новинка', colors: ['чёрный', 'серый', 'светло-серый'], sizes: ['S', 'M', 'L', 'XL'], description: 'Плотный футер с начёсом, свободный крой, капюшон на кулиске.', source: 'demo' },
  { id: 2,  title: 'Футболка оверсайз',        category: 'tees',    icon: 'tee',    price: 1990,  oldPrice: 0,    badge: 'Новинка', colors: ['белый', 'чёрный', 'серый'], sizes: ['S', 'M', 'L', 'XL', 'XXL'], description: 'Хлопок 100%, спущенное плечо.', source: 'demo' },
  { id: 3,  title: 'Зип-худи базовое',         category: 'hoodies', icon: 'zip',    price: 5490,  oldPrice: 0,    badge: 'Новинка', colors: ['серый', 'чёрный'], sizes: ['M', 'L', 'XL'], description: 'На молнии, два кармана, манжеты в рубчик.', source: 'demo' },
  { id: 4,  title: 'Брюки карго',              category: 'pants',   icon: 'pants',  price: 4490,  oldPrice: 0,    badge: 'Хит',     colors: ['графит', 'хаки', 'бежевый'], sizes: ['30', '32', '34', '36'], description: 'Накладные карманы, регулировка низа.', source: 'demo' },
  { id: 5,  title: 'Куртка утеплённая',        category: 'outer',   icon: 'puffer', price: 9990,  oldPrice: 11990, badge: 'Хит',    colors: ['графит', 'светло-серый'], sizes: ['M', 'L', 'XL'], description: 'Стёганая, высокий воротник, на зиму.', source: 'demo' },
  { id: 6,  title: 'Рубашка из хлопка',        category: 'shirts',  icon: 'shirt',  price: 3990,  oldPrice: 0,    badge: '',        colors: ['графит', 'белый'], sizes: ['S', 'M', 'L'], description: 'Прямой крой, нагрудный карман.', source: 'demo' },
  { id: 7,  title: 'Футболка базовая',         category: 'tees',    icon: 'tee',    price: 1490,  oldPrice: 0,    badge: 'Хит',     colors: ['чёрный', 'серый', 'белый'], sizes: ['S', 'M', 'L', 'XL'], description: 'Плотный хлопок, круглый вырез.', source: 'demo' },
  { id: 8,  title: 'Джинсы прямые',            category: 'pants',   icon: 'pants',  price: 4990,  oldPrice: 0,    badge: 'Новинка', colors: ['синий', 'чёрный'], sizes: ['30', '31', '32', '33', '34'], description: 'Классическая посадка, плотный деним.', source: 'demo' },
  { id: 9,  title: 'Свитшот базовый',          category: 'hoodies', icon: 'hoodie', price: 3790,  oldPrice: 0,    badge: '',        colors: ['светло-серый', 'чёрный'], sizes: ['S', 'M', 'L', 'XL'], description: 'Мягкий футер, без капюшона.', source: 'demo' },
  { id: 10, title: 'Рубашка свободного кроя',  category: 'shirts',  icon: 'shirt',  price: 3790,  oldPrice: 0,    badge: '',        colors: ['белый', 'чёрный'], sizes: ['M', 'L', 'XL'], description: 'Оверсайз, плотная ткань.', source: 'demo' },
  { id: 11, title: 'Куртка демисезонная',      category: 'outer',   icon: 'puffer', price: 7990,  oldPrice: 0,    badge: '',        colors: ['серый', 'чёрный'], sizes: ['M', 'L', 'XL'], description: 'Лёгкий утеплитель, на весну и осень.', source: 'demo' },
  { id: 12, title: 'Брюки джоггеры',           category: 'pants',   icon: 'pants',  price: 3490,  oldPrice: 0,    badge: '',        colors: ['чёрный', 'серый'], sizes: ['S', 'M', 'L', 'XL'], description: 'Трикотаж, резинка по низу.', source: 'demo' },
  { id: 13, title: 'Лонгслив',                 category: 'tees',    icon: 'tee',    price: 2290,  oldPrice: 0,    badge: '',        colors: ['белый', 'графит'], sizes: ['S', 'M', 'L'], description: 'Длинный рукав, хлопок.', source: 'demo' },
  { id: 14, title: 'Поло',                     category: 'shirts',  icon: 'shirt',  price: 2790,  oldPrice: 0,    badge: '',        colors: ['чёрный', 'белый'], sizes: ['M', 'L', 'XL'], description: 'Пике, воротник на пуговицах.', source: 'demo' },

  // ---------- Сумки и аксессуары ----------
  { id: 101, title: 'Ремень кожаный',          category: 'belts',   icon: 'belt',   price: 1990,  oldPrice: 0,    badge: 'Хит',     colors: ['чёрный', 'коричневый'], sizes: ['105', '115', '125'], description: 'Натуральная кожа, металлическая пряжка.', source: 'demo' },
  { id: 102, title: 'Кошелёк складной',        category: 'wallets', icon: 'wallet', price: 1790,  oldPrice: 0,    badge: 'Новинка', colors: ['чёрный', 'коричневый'], sizes: [], description: 'Отделения для карт и купюр, отсек для монет.', source: 'demo' },
  { id: 103, title: 'Сумка через плечо',       category: 'bags',    icon: 'bag',    price: 2490,  oldPrice: 0,    badge: 'Хит',     colors: ['чёрный', 'графит'], sizes: [], description: 'Регулируемый ремень, два отделения.', source: 'demo' },
  { id: 104, title: 'Кепка',                   category: 'hats',    icon: 'cap',    price: 1490,  oldPrice: 0,    badge: '',        colors: ['чёрный', 'бежевый'], sizes: ['One size'], description: 'Хлопок, регулировка сзади.', source: 'demo' },
  { id: 105, title: 'Шапка бини',              category: 'hats',    icon: 'beanie', price: 1290,  oldPrice: 0,    badge: 'Новинка', colors: ['серый', 'чёрный'], sizes: ['One size'], description: 'Вязаная, с отворотом.', source: 'demo' },
  { id: 106, title: 'Портмоне',                category: 'wallets', icon: 'wallet', price: 2290,  oldPrice: 2790, badge: '',        colors: ['коричневый', 'чёрный'], sizes: [], description: 'Кожа, 8 отделений для карт.', source: 'demo' },
  { id: 107, title: 'Ремень текстильный',      category: 'belts',   icon: 'belt',   price: 990,   oldPrice: 0,    badge: '',        colors: ['чёрный', 'хаки'], sizes: ['One size'], description: 'Плотная стропа, пряжка-скоба.', source: 'demo' },
  { id: 108, title: 'Сумка-слинг',             category: 'bags',    icon: 'bag',    price: 2190,  oldPrice: 0,    badge: 'Новинка', colors: ['графит', 'чёрный'], sizes: [], description: 'Носится через плечо или на поясе.', source: 'demo' },
  { id: 109, title: 'Ремень с узкой пряжкой',  category: 'belts',   icon: 'belt',   price: 1690,  oldPrice: 0,    badge: '',        colors: ['коричневый'], sizes: ['110', '120'], description: 'Под брюки и джинсы.', source: 'demo' },
  { id: 110, title: 'Картхолдер',              category: 'wallets', icon: 'wallet', price: 990,   oldPrice: 0,    badge: '',        colors: ['чёрный'], sizes: [], description: 'Тонкий, на 4 карты.', source: 'demo' },
];
