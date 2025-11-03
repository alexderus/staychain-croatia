const express = require('express');
const path = require('path');
const app = express();

app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'public')));

// In-memory demo
const PROPERTIES = [
  { id: 'p1', title: 'Seaview Apartment Split', city: 'Split', price: 80, address: 'Obala 1, Split', desc: 'Modern 1BR close to beach' },
  { id: 'p2', title: 'Old Town Studio Dubrovnik', city: 'Dubrovnik', price: 120, address: 'Stradun 10, Dubrovnik', desc: 'Cozy studio inside city walls' },
  { id: 'p3', title: 'Zadar Marina Loft', city: 'Zadar', price: 70, address: 'Ulica Obala 3, Zadar', desc: 'Loft with terrace near marina' }
];

app.get('/', (req, res) => {
  res.render('index', { cities: ['Split','Dubrovnik','Zadar','Šibenik','Trogir','Makarska','Pula','Rovinj','Hvar','Brač'] });
});

app.get('/properties', (req, res) => {
  const { city = '', from = '', to = '' } = req.query;
  const items = city ? PROPERTIES.filter(p => p.city === city) : PROPERTIES;
  res.render('properties', { items, city, from, to });
});

app.get('/property/:id', (req, res) => {
  const p = PROPERTIES.find(x => x.id === req.params.id);
  if (!p) return res.status(404).send('Not found');
  const { from = '', to = '' } = req.query;
  res.render('property', { p, from, to });
});

app.post('/book', (req, res) => {
  const { property_id, guest_name, guest_email, from, to } = req.body;
  const p = PROPERTIES.find(x => x.id === property_id);
  if (!p) return res.status(404).send('Not found');
  const oneDay = 24*60*60*1000;
  const nights = Math.max(1, Math.round((new Date(to) - new Date(from)) / oneDay));
  const serviceFee = Math.round(p.price * nights * 0.02 * 100) / 100;
  const total = Math.round((p.price * nights + serviceFee) * 100) / 100;
  res.render('success', { p, guest_name, guest_email, from, to, nights, total });
});

// write views and css at runtime (for single-file upload convenience)
const fs = require('fs');
const viewsDir = path.join(__dirname, 'views');
const publicDir = path.join(__dirname, 'public');
if (!fs.existsSync(viewsDir)) fs.mkdirSync(viewsDir, { recursive: true });
if (!fs.existsSync(publicDir)) fs.mkdirSync(publicDir, { recursive: true });

fs.writeFileSync(path.join(viewsDir, 'layout.ejs'), `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>StayChain — Croatia MVP</title>
<link rel="stylesheet" href="/style.css">
</head>
<body>
<header class="header"><div class="container">
  <a href="/" class="brand">StayChain <span class="flag">HR</span></a>
  <nav><a href="/">Home</a></nav>
</div></header>
<main class="container"><%- body %></main>
<footer class="footer"><div class="container">© <script>document.write(new Date().getFullYear())</script> StayChain — fair bookings</div></footer>
</body></html>`);

fs.writeFileSync(path.join(viewsDir, 'index.ejs'), `<% layout('layout') -%>
<section class="hero">
  <h1>Book apartments in Croatia — fair & transparent</h1>
  <p class="muted">Lower fees than big platforms. Pilot: Split, Dubrovnik, Zadar.</p>
</section>
<form class="search" action="/properties" method="get">
  <label>City
    <select name="city">
      <option value="">Any</option>
      <% cities.forEach(c => { %><option value="<%= c %>"><%= c %></option><% }) %>
    </select>
  </label>
  <label>From <input type="date" name="from" required></label>
  <label>To <input type="date" name="to" required></label>
  <button type="submit" class="btn">Search</button>
</form>`);

fs.writeFileSync(path.join(viewsDir, 'properties.ejs'), `<% layout('layout') -%>
<h2>Results <% if (city) { %>in <%= city %><% } %></h2>
<p class="muted">Dates: <%= from || '—' %> → <%= to || '—' %></p>
<div class="grid">
  <% if (items.length === 0) { %><p>No properties found.</p><% } %>
  <% items.forEach(p => { %>
    <a class="card" href="/property/<%= p.id %>?from=<%= from %>&to=<%= to %>">
      <div class="thumb"></div>
      <h3><%= p.title %></h3>
      <p class="muted"><%= p.city %> • from €<%= p.price %>/night</p>
    </a>
  <% }) %>
</div>`);

fs.writeFileSync(path.join(viewsDir, 'property.ejs'), `<% layout('layout') -%>
<article class="property">
  <div class="gallery"><div class="thumb big"></div></div>
  <div class="info">
    <h2><%= p.title %></h2>
    <p class="muted"><%= p.address %>, <%= p.city %>, Croatia</p>
    <p><%= p.desc %></p>
    <p class="price">€<%= p.price %> <span>/ night</span></p>
    <form action="/book" method="post" class="booking-form">
      <input type="hidden" name="property_id" value="<%= p.id %>">
      <label>From <input type="date" name="from" value="<%= from %>" required></label>
      <label>To <input type="date" name="to" value="<%= to %>" required></label>
      <label>Your name <input name="guest_name" required></label>
      <label>Email <input type="email" name="guest_email" required></label>
      <button type="submit" class="btn">Confirm booking</button>
    </form>
  </div>
</article>`);

fs.writeFileSync(path.join(viewsDir, 'success.ejs'), `<% layout('layout') -%>
<h2>Booking confirmed 🎉</h2>
<p>Thank you, <%= guest_name %>! Your stay for <strong><%= p.title %></strong> is confirmed.</p>
<p>Dates: <%= from %> → <%= to %> (<%= nights %> nights)</p>
<table class="table">
  <tr><td>Price per night</td><td>€<%= p.price %></td></tr>
  <tr><td>Service fee (2%)</td><td>Included</td></tr>
  <tr><td><strong>Total</strong></td><td><strong>€<%= total %></strong></td></tr>
</table>
<p class="muted">* Demo only — no real payment.</p>
<p><a href="/">Back to search</a></p>`);

fs.writeFileSync(path.join(publicDir, 'style.css'), `*{box-sizing:border-box}body{margin:0;font-family:system-ui,-apple-system,Segoe UI,Roboto,Ubuntu,Arial}
.container{max-width:1000px;margin:0 auto;padding:16px}
.header{border-bottom:1px solid #eee;background:#fff;position:sticky;top:0}
.brand{font-weight:700;text-decoration:none;color:#111}
.flag{font-size:.8em;border:1px solid #e00;color:#e00;padding:1px 4px;border-radius:6px;margin-left:6px}
.hero{padding:24px 0}
.search{display:grid;grid-template-columns:1fr 1fr 1fr 1fr;gap:8px;margin:16px 0}
.search label{display:flex;flex-direction:column;font-size:.9rem;color:#333}
.btn{background:#111;color:#fff;border:0;border-radius:6px;padding:10px;cursor:pointer}
.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:16px;margin-top:12px}
.card{display:block;border:1px solid #eee;border-radius:10px;padding:12px;text-decoration:none;color:#111;transition:.2s}
.card:hover{box-shadow:0 4px 14px rgba(0,0,0,.08);transform:translateY(-2px)}
.thumb{background:#f2f2f2;height:140px;border-radius:8px}
.thumb.big{height:260px}
.property{display:grid;grid-template-columns:1fr 1fr;gap:20px}
.info .price{font-size:1.3rem;margin:.5rem 0}
.booking-form{display:grid;grid-template-columns:1fr 1fr;gap:10px;max-width:520px;margin:16px 0}
.table{width:100%;border-collapse:collapse;margin-top:10px}
.table td,.table th{border:1px solid #eee;padding:8px;text-align:left}
.footer{border-top:1px solid #eee;margin-top:40px;color:#666;font-size:.9rem}
@media (max-width:800px){.property{grid-template-columns:1fr}.search{grid-template-columns:1fr 1fr}}`);

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log('StayChain simple running on http://localhost:' + PORT));
