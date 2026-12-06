# FireMarket

Учебный маркетплейс на чистом стеке: **HTML5 + CSS3 + Vanilla JavaScript (ES6+)** с интеграцией **Firebase (Auth + Firestore)**.

---

## 📁 Структура проекта

```
FireMarket/
├── index.html          # Структура страниц (каталог, корзина, магазин, авторизация, модальные окна)
├── styles.css          # Полное оформление (темная тема, градиенты, анимации, CSS Grid)
├── app.js              # Логика Firebase, роутинг, корзина, CRUD
└── README.md           # Документация
```

---

## 🚀 Как подключить Firebase

### 1. Создайте проект в Firebase Console

1. Зайдите на **[console.firebase.google.com](https://console.firebase.google.com)**
2. Создайте проект (например, `fir-market-demo`)
3. Активируйте:
   - **Authentication** → Email/Password + Anonymous
   - **Cloud Firestore** → нажмите **Start in Test Mode** (даёт 30 дней свободного использования)

### 2. Получите `firebaseConfig`

1. В консоли Firebase откройте **Project Settings** (их ⚙️)
2. В разделе **Your apps** нажмите **</>** (Web)
3. Скопируйте объект `firebaseConfig`

### 3. Вставьте в `app.js`

Найдите в файле `app.js` блок **«ИНИЦИАЛИЗАЦИЯ FIREBASE»** (около начала файла) и замените весь объект `firebaseConfig` на скопированный:

```javascript
const firebaseConfig = {
  apiKey: "ВАШ_API_KEY",
  authDomain: "ВАШ_PROJECT.firebaseapp.com",
  projectId: "ВАШ_PROJECT_ID",
  storageBucket: "ВАШ_PROJECT.appspot.com",
  messagingSenderId: "ВАШ_SENDER_ID",
  appId: "ВАШ_APP_ID"
};
```

> ⚠️ Важно: не изменяйте ключи объекта, только значения.

---

## 📦 Импорт тестовых данных в Firestore

Скопируйте содержимое файла `products_test_data.json` в `/data/` (или создайте отдельно):

```json
[
  {
    "name": "Говяжий отборный",
    "price": 450,
    "image": "https://via.placeholder.com/400x300/1a1a1a/ff8c00?text=Govya+lyi",
    "category": "Сосиски",
    "sellerId": "guest_user_001",
    "sellerName": "Мясная фабрика",
    "createdAt": "2024-01-15T10:00:00Z"
  },
  {
    "name": "Колбаса докторская",
    "price": 320,
    "image": "https://via.placeholder.com/400x300/1a1a1a/ff8c00?text=Kolba+doctorskaya",
    "category": "Колбаса",
    "sellerId": "guest_user_002",
    "sellerName": "Солнцевар",
    "createdAt": "2024-01-16T12:00:00Z"
  },
  ...
]
```

### Способ импорта

1. Откройте **[Firebase Console → Firestore Database](https://console.firebase.google.com/project/_/firestore)**
2. Нажмите **Create Database** (если ещё не создано) → **Start in Test Mode**
3. Нажмите **+ Add collection**
4. Назовите коллекцию **`products`**
5. Добавьте документы вручную (нажмите **+ Add document** и вставьте поля)
6. Дайте короткий ID документа: `sausage-001`, `sausage-002`, …

### Альтернатива: импорт через Firebase CLI

```bash
firebase setup:import /путь/к/firestore_import.json
```

Где `firestore_import.json` — JSON с структурой:

```json
{
  "import": [
    {
      "collection": "products",
      "documents": [
        {
          "id": "sausage-001",
          "name": "Говяжий отборный",
          "price": 450,
          "image": "https://via.placeholder.com/400x300/1a1a1a/ff8c00?text=Govya+lyi",
          "sellerId": "guest_user_001",
          "sellerName": "Мясная фабрика",
          "category": "Сосиски"
        }
      ]
    }
  ]
}
```

---

## ⚙️ Настройка GitHub Pages

### 1. Инициализируйте Git-репозиторий

```bash
git init
git add .
git commit -m "FireMarket: учебный маркетплейс"
```

### 2. Создайте репозиторий на GitHub

```bash
git remote add origin https://github.com/ВАШ_НИК/FireMarket.git
git branch -M main
git push -u origin main
```

### 3. Включите GitHub Pages

1. Откройте репозиторий на GitHub
2. Зайдите в **Settings** → **Pages**
3. В **Source** выберите **Deploy from a branch**
4. Выберите branch: `main` (или `master`)
5. Секция: `/ (root)`
6. Нажмите **Save**

### 4. Доступ к сайту

URL будет выглядеть так:

```
https://ВАШ_НИК.github.io/FireMarket/
```

---

## 🛠 Технологические детали

### Firebase SDK

- Версия: v9+ (Modular)
- Загрузка: CDN (ESM-импорты)
- Используемые модули:
  - `firebase-app`
  - `firebase-auth` (Email/PW + Anonymous)
  - `firebase-firestore` (products, orders)

### Firebase Security Rules (рекомендация)

Режим **Test Mode** запускается по умолчанию, но для реального использования добавьте правила:

```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    // Товары: чтение всем, запись только владельцу товара
    match /products/{productId} {
      allow read: if true;
      allow write: if request.auth != null && request.auth.uid == resource.data.sellerId;
    }

    // Заказы: запись любым авторизованным
    match /orders/{orderId} {
      allow read: if true;
      allow write: if request.auth != null;
    }

    // Пользователи (англоязычный набор) — ещё не реализовано
  }
}
```

### Корзина

- Хранится локально в массиве `cart` в `app.js`
- Данные товара копируются в корзину при клике «В корзину»
- При оформлении заказа: данные отправляются в Firestore в коллекцию `orders`

### Роутинг

- Одностраничное приложение (SPA)
- Переключение видов через `route(name)` в `app.js`
- Скрытие/показ секций через атрибут `hidden`

---

## 🎨 Дизайн

| Параметр        | Значение      |
|-----------------|---------------|
| Фон             | `#000`          |
| Блоки           | `#1a1a1a`       |
| Акцент          | `#ff8c00`       |
| Навбар          | Градиент 135°   |
| Сетка товаров   | CSS Grid        |
| Модальные окна  | Custom `<dialog>`-свободные (блоки-overlays) |
| Анимации        | Hover scale, fade, smooth scroll |

---

## ✅ Стандартные уведомления (согласно ТЗ)

| Событие                     | Сообщение                     |
|-----------------------------|-------------------------------|
| Регистрация успешна         | `Регистрация прошла успешно!` |
| Вход успешен                | `Добро пожаловать!`           |
| Ошибка формы товара         | `Поля заполнены некорректно`  |
| Товар добавлен              | `Товар добавлен`              |
| Товар в корзину             | `Товар добавлен в корзину!`   |
| Пустая корзина при заказе   | `Корзина пуста`               |

---

## 🔮 Дальнейшие улучшения (если хотите расширить)

- [ ] Аутентификация по Google/Twitter
- [ ] WebSocket-уведомления по заказам
- [ ] История заказов пользователя
- [ ] Фильтрация по цене и рейтингу
- [ ] Управление изображениями через storage
- [ ] Слайд-инг для каталога
- [ ] Локальное хранилище для корзины (localStorage)
