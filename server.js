import express from "express";
import cors from "cors";
import dotenv from "dotenv";

import { conectarDB } from "./config/db.js";
import { verificarToken, soloRol } from "./middleware/auth.js";
import { crearUsuariosIniciales } from "./utils/usuariosIniciales.js";
import authRoutes from "./routes/auth.js";
import empleadosRoutes from "./routes/empleados.js";
import pedidosRoutes from "./routes/pedidos.js";
import etiquetasRoutes from "./routes/etiquetas.js";

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json({ limit: "5mb" }));

app.get("/api", (req, res) => res.json({ ok: true }));

app.use("/api/auth", authRoutes);
app.use("/api/empleados", verificarToken, soloRol("administrador"), empleadosRoutes);
app.use("/api/pedidos", verificarToken, pedidosRoutes);
app.use("/api/etiquetas", verificarToken, etiquetasRoutes);

app.use((err, req, res, next) => {
  if (err.code === 11000) {
    return res.status(400).json({ error: "Ya existe un registro con ese número" });
  }
  if (err.name === "ValidationError" || err.name === "CastError") {
    return res.status(400).json({ error: "Datos inválidos: revisa los campos" });
  }
  console.log(err);
  res.status(500).json({ error: "Error del servidor" });
});

const PORT = process.env.PORT || 8000;

await conectarDB();
await crearUsuariosIniciales();
app.listen(PORT, "0.0.0.0", () => console.log(`Servidor escuchando en el puerto ${PORT}`));
