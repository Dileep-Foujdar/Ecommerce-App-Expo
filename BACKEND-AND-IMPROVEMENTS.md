# Kirnya — Backend needs + how to improve

Current API: `https://valios-lux-fashion.vercel.app/api`  
This app is the **client only**. Jo cheez yahan toot-ti / slow / galat dikhti hai, uska bada hissa backend contract se aata hai.

---

## 1. Backend se ab kya already use ho raha hai

App yeh endpoints call karti hai. Inhe **stable, documented, aur consistent** rakhna zaroori hai.

### Auth
- `GET /auth/check-email`
- `POST /auth/otp/request`
- `POST /auth/otp/verify` → `{ token, refreshToken, user }`
- `GET /auth/me`
- `POST /auth/refresh`
- `POST /auth/logout`
- `POST /auth/google-login` (client ready, UI mein properly wired nahi)

### Catalog
- `GET /products` (search, category, brand, price, color, size, rating, flags, page, limit, sort)
- `GET /products/:id`
- `GET /products/categories`
- `GET /products/brands-stats` (client mein hai, screens use nahi karti)
- `GET /catalog/items` (home banners)
- `GET /catalog/categories`

### User / bag
- `GET|PUT /users/profile`
- `PUT /users/permissions`
- `POST /users/geocode/reverse`
- `POST /users/address` + `DELETE /users/address/:id`
- `GET|POST /users/cart` + `PUT /users/cart/:itemId`
- `POST /users/wishlist`
- `POST /users/like`
- `POST /coupons/validate`

### Orders
- `POST /orders` (abhi app sirf **COD** place karti hai)
- `GET /orders/my`
- `GET /orders/:id`
- `PUT /orders/:id/cancel`

---

## 2. Backend se ab kya chahiye (priority)

Yeh list real app testing se aayi hai. Pehle **P0**, phir **P1**.

### P0 — bina inke shop/filter/checkout sahi nahi lagenge

**1. Product list filters jo API ignore karti hai**

App bhejti hai, backend ignore karta hai:

| Query | Expected | Ab kya hota hai |
|---|---|---|
| `sort=salePrice` / `-salePrice` | price low→high / high→low | order change nahi hota |
| `newArrival=true` | sirf new products | saari list aa jaati hai |
| `latest=true` | same as new | ignore |
| `featured=1` | featured only | ignore (`featured=true` kaam karta hai) |

**Fix:** har filter/sort ke liye **ek consistent rule**:

```
featured=true | featured=1 | featured=yes  →  boolean true
sort=salePrice | price | priceAsc          →  salePrice ASC
sort=-salePrice | -price | priceDesc       →  salePrice DESC
sort=featured                               →  featured first, then rating
sort=-createdAt                             →  newest first
newArrival=true                             →  newArrival OR latest === true
```

Boolean query hamesha string aati hai (`"true"`). Backend ko `true` / `"true"` / `1` teeno accept karne chahiye.

**2. Pagination contract**

App shop par page-by-page dikhana chahti hai. Response hamesha yeh shape mein aana chahiye:

```json
{
  "success": true,
  "products": [],
  "total": 67,
  "page": 1,
  "pages": 7,
  "count": 10
}
```

- `page` kabhi `0` mat bhejo (1-based).
- `limit` + `page` actually alag pages return karein.
- `total` / `pages` filtered result par hon, poori catalog par nahi.

**3. Reverse geocode — House / Flat**

`POST /users/geocode/reverse` abhi sirf `{ city, state, country, formatted }` deta hai.

Address form ko yeh chahiye:

```json
{
  "success": true,
  "address": {
    "houseNo": "12A",
    "street": "MG Road",
    "landmark": "Near City Mall",
    "city": "Jaipur",
    "state": "Rajasthan",
    "zipCode": "302001",
    "country": "India",
    "formatted": "12A, MG Road, Jaipur, Rajasthan 302001"
  }
}
```

**4. Cart item hamesha populated product object**

Kabhi `product` sirf id string aa jata hai. App tab line skip karti hai (bag empty dikhta hai).

Har cart item:

```json
{
  "_id": "cartItemId",
  "quantity": 1,
  "color": "Black",
  "size": "M",
  "product": { "_id": "...", "title": "...", "images": [], "salePrice": 1299, "mrp": 1999, "brand": "..." }
}
```

**5. Checkout pricing server se aaye**

App khud GST 18% + FREE shipping calculate karti hai. Ye galat ho sakta hai.

`POST /orders` response / ek `POST /orders/preview` chahiye:

```json
{
  "subtotal": 3299,
  "couponDiscount": 200,
  "gst": 557,
  "shipping": 0,
  "walletUsed": 0,
  "total": 3656
}
```

Client ko yeh numbers display-only use karne chahiye, dubara calculate nahi.

---

### P1 — app complete ecommerce banane ke liye

**Payments**
- Razorpay / Stripe order create + verify webhook
- `paymentMethod: COD | Razorpay | Stripe` already types mein hai
- Success / fail / pending status

**Address**
- `PUT /users/address/:id` (edit)
- `PUT /users/address/:id/default`
- PIN → city/state lookup (`GET /users/pincode/:pin`)

**Orders**
- Return / replace request
- Invoice PDF link
- Tracking number + courier
- Cancel reason list

**Catalog**
- Reviews: `GET/POST /products/:id/reviews`
- Related products: `GET /products/:id/related`
- Stock reserve on checkout (oversell band)
- Image variants (thumb / card / zoom) — abhi ek hi Unsplash URL

**Search**
- Typo-tolerant search (`q=zra` → Zara)
- Facets in one response: available brands / colors / sizes / min-max price for current filter
- `GET /products/brands-stats` ko shop filters se actually use karna

**Auth**
- Google Sign-In: real Google token verify (abhi email+name POST hai — insecure)
- OTP expiry + rate limit
- Dev OTP production mein kabhi mat bhejo

**Banners**
- `catalog/items` ke `linkUrl` ko deep-link banana (`/catalog?category=...` / `/product/:id`)

---

### P2 — quality / scale

- `ETag` / `Cache-Control` products list par
- Image CDN + WebP
- Wishlist/cart counts ek light `GET /users/summary` se
- Error shape hamesha: `{ success, message, code }`
- Staging + production alag API URLs
- Admin se featured / trending / newArrival flags easily toggle

---

## 3. App ko tum kaise improve kar sakte ho

### Product (user feel)
- Checkout mein UPI / Razorpay, sirf COD nahi
- Product page: size guide, reviews, similar items
- Order tracking timeline (backend `trackingHistory` already type mein hai)
- Address edit, default star
- Search suggestions / recent searches
- Empty wishlist ko bhi bag jaisa clean rakhna
- App display name `EcommerceApp` → **Kirnya**

### Performance
- Product images ke liye chhote thumb URLs (backend se)
- Home hero 1–2 banners, 8 nahi
- Catalog cards par sirf image + price (CART/BUY product page par)
- `API_URL` env se (`EXPO_PUBLIC_API_URL`), hardcoded nahi

### Code quality
- `src/data/mock.ts` hatao — types `src/types/product.ts` mein rakho
- Expo leftover components (`themed-text`, `app-tabs`) delete
- Theme preference persist (AsyncStorage)
- Cart/wishlist ko AuthContext se nikal ke chhote stores
- Error toasts (Alert ki jagah)

### Reliability
- Offline: last catalog cache dikhana
- Retry button jab API fail ho
- Analytics: product view, add-to-cart, checkout start, purchase
- Crash reporting (Sentry)

### Release
- EAS preview APK se icon/splash test (Expo Go mein nahi dikhte)
- App name, package, Play listing
- Location permission copy clear rakho

---

## 4. Suggested backend sprint (2 weeks)

**Week 1**
1. Sort + boolean filters fix (`salePrice`, `newArrival`, `featured=true|1`)
2. Pagination `page/pages/total` sahi
3. Reverse geocode mein `houseNo`, `street`, `zipCode`
4. Cart hamesha populated product

**Week 2**
5. `POST /orders/preview` (GST/shipping server se)
6. Razorpay create + verify
7. Address update + set default
8. Product reviews + related

Iske baad frontend se client-side sort/filter hata kar seedha API use kar sakte ho — app tez aur sahi dono lagegi.

---

## 5. Response contract (copy-paste for backend)

Har success:

```json
{ "success": true, "message": "optional", "dataOrResource": {} }
```

Har error:

```json
{ "success": false, "message": "Out of stock", "code": "OUT_OF_STOCK" }
```

Auth headers: `Authorization: Bearer <accessToken>`  
401 + `code: "TOKEN_EXPIRED"` par app refresh karti hai.

Boolean query: `"true"` / `"false"` / `1` / `0` sab accept karo.
