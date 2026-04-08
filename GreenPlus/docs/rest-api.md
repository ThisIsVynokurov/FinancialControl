# GreenPlus REST API Contract

Base URL: `http://<server>/api`

## 1) Get Full DB

`GET /db`

Response body:

```json
{
  "transactions": [
    {
      "id": 1,
      "datetime": "2023-05-11 15:54:38",
      "amount": -3198.94,
      "category": "Transport",
      "storeName": "Houston Group",
      "description": "Recently company detail form range a.",
      "updatedAt": 1711200000000
    }
  ],
  "userSettings": {
    "id": 1,
    "nickname": "GreenUser",
    "averageIncome": 4200,
    "familyStatus": "Single",
    "age": 25,
    "updatedAt": 1711200000000
  },
  "updatedAt": 1711200000000
}
```

## 2) Send Full DB

`POST /db`

Request body: same shape as `GET /db` response.

Example response:

```json
{
  "ok": true
}
```

## 3) Get One Transaction

`GET /transaction/:id`

Response body:

```json
{
  "id": 1,
  "datetime": "2023-05-11 15:54:38",
  "amount": -3198.94,
  "category": "Transport",
  "storeName": "Houston Group",
  "description": "Recently company detail form range a.",
  "updatedAt": 1711200000000
}
```

If not found:

- `404` or
- `200` with `null`

## Client Sync Rules Implemented

1. On app start:
- try `GET /db`
- if server snapshot is newer (`updatedAt` bigger) => replace local DB
- if local snapshot is newer => `POST /db` with local snapshot
- if server unavailable => keep local DB

2. On transaction details open:
- try `GET /transaction/:id`
- if server has data => update local row
- if server unavailable or empty => use local row

3. On app close/background:
- try `POST /db` with local snapshot