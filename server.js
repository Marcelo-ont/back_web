import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json());

let products = [];
let nextId = 1;

app.get('/', (req, res) => res.json({ ok: true }));

app.get('/products', (req, res) => res.json(products));

app.get('/products/:id', (req, res) => {
  const p = products.find(p => p.id === Number(req.params.id));
  if (!p) return res.status(404).json({ error: 'No encontrado' });
  res.json(p);
});

app.post('/products', (req, res) => {
  const { name, price, description, stock } = req.body;
  if (!name || price == null) return res.status(400).json({ error: 'name y price son obligatorios' });
  const product = { id: nextId++, name, price, description, stock };
  products.push(product);
  res.status(201).json(product);
});

app.put('/products/:id', (req, res) => {
  const i = products.findIndex(p => p.id === Number(req.params.id));
  if (i === -1) return res.status(404).json({ error: 'No encontrado' });
  products[i] = { ...products[i], ...req.body, id: products[i].id };
  res.json(products[i]);
});

app.delete('/products/:id', (req, res) => {
  const i = products.findIndex(p => p.id === Number(req.params.id));
  if (i === -1) return res.status(404).json({ error: 'No encontrado' });
  products.splice(i, 1);
  res.status(204).end();
});

const PORT = process.env.PORT || 8000;
app.listen(PORT, '0.0.0.0', () => console.log(`Escuchando en ${PORT}`));