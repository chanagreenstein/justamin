# Just a Minute — Status Archive (Draft)

A clean, mobile-first archive of past WhatsApp Status posts, organized by week with clickable links, category filters (`Deals & Links`, `Laughs`, `Q&A`), and both **Swipe** and **Grid** views.

## How to add a new week
1. Drop the week's JPEG images into `img/` (e.g. `dec6-01.jpg`).
2. Add a new week object at the top of `posts.json` (and mirror into `data.js`):
```json
{
  "id": "dec6",
  "label": "Dec 6",
  "range": "Dec 6 – 11",
  "cover": "img/dec6-01.jpg",
  "posts": [
    {
      "day": "Sun Dec 6",
      "src": "img/dec6-01.jpg",
      "cap": "Caption text here",
      "cat": "deals",
      "link": "https://amzn.to/...",
      "linkLabel": "Shop on Amazon"
    }
  ]
}
```
Categories: `deals`, `laughs`, `qa`, `notes`.
