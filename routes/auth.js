import { Router } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import Empleado from "../models/Empleado.js";

const router = Router();

router.post("/login", async (req, res) => {
  const { numero, password } = req.body;

  const empleado = await Empleado.findOne({ numero: Number(numero) });
  const correcta = empleado && (await bcrypt.compare(String(password), empleado.password));

  if (!correcta) {
    return res.status(401).json({ error: "Número de empleado o contraseña incorrectos" });
  }

  const usuario = {
    id: empleado.id,
    numero: empleado.numero,
    nombre: empleado.nombre,
    apellido: empleado.apellido,
    turno: empleado.turno,
    rol: empleado.rol,
  };
  const token = jwt.sign(usuario, process.env.JWT_SECRET, { expiresIn: "12h" });

  res.json({ token, usuario });
});

export default router;
