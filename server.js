const express = require("express");
const axios = require("axios");
const cheerio = require("cheerio");

const app = express();
const PORT = 3000;

const URLS = [
  "https://www.ceneo.pl/28726030",
  "https://www.ceneo.pl/96145654"
];

async function fetchPage(url) {
  try {
    const res = await axios.get(url, {
      headers: {
        "User-Agent": "Mozilla/5.0"
      },
      timeout: 15000
    });

    return res.data;
  } catch (e) {
    return null;
  }
}

function extractPrice($) {
  const selectors = [
    '[itemprop="price"]',
    '.product-top__price',
    '.price',
    '.value'
  ];

  for (const s of selectors) {
    const text = $(s).first().text().trim();

    if (text && /\d/.test(text)) {
      return text;
    }
  }

  return "nie znaleziono";
}

function parseProduct(html, url) {
  if (!html) {
    return {
      status: "ERROR",
      url
    };
  }

  const $ = cheerio.load(html);

  return {
    status: "OK",
    url,
    title: $("h1").first().text().trim() || "brak",
    price: extractPrice($),
    scrapedAt: new Date().toLocaleString("pl-PL")
  };
}

app.get("/", async (req, res) => {
  const pages = await Promise.all(
    URLS.map(fetchPage)
  );

  const results = pages.map((page, i) =>
    parseProduct(page, URLS[i])
  );

  let html = `
  <!DOCTYPE html>
  <html lang="pl">
  <head>
    <meta charset="UTF-8">
    <title>Ceneo Scraper</title>
    <style>
      body{
        font-family:Arial;
        margin:40px;
      }

      table{
        border-collapse:collapse;
        width:100%;
      }

      th,td{
        border:1px solid #ccc;
        padding:10px;
      }

      th{
        background:#eee;
      }

      a{
        word-break:break-all;
      }
    </style>
  </head>
  <body>

    <h1>Produkty Ceneo</h1>

    <table>
      <tr>
        <th>Status</th>
        <th>Nazwa</th>
        <th>Cena</th>
        <th>URL</th>
        <th>Pobrano</th>
      </tr>
  `;

  for (const p of results) {
    html += `
      <tr>
        <td>${p.status}</td>
        <td>${p.title || "-"}</td>
        <td>${p.price || "-"}</td>
        <td><a href="${p.url}" target="_blank">${p.url}</a></td>
        <td>${p.scrapedAt || "-"}</td>
      </tr>
    `;
  }

  html += `
    </table>

    <br>

    <button onclick="location.reload()">
      Odśwież dane
    </button>

  </body>
  </html>
  `;

  res.send(html);
});

app.listen(PORT, () => {
  console.log(`Serwer działa: http://localhost:${PORT}`);
});