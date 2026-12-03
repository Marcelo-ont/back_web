import { Router } from "express";
import bcrypt from "bcryptjs";
import Empleado from "../models/Empleado.js";

const router = Router();

router.get("/", async (req, res) => {
  const empleados = await Empleado.find().sort({ numero: 1 });
  res.json(empleados);
});

router.post("/", async (req, res) => {
  const { numero, nombre, apellido, turno, rol, password } = req.body;

  if (!password) {
    return res.status(400).json({ error: "La contraseña es obligatoria" });
  }

  const empleado = await Empleado.create({
    numero,
    nombre,
    apellido,
    turno,
    rol,
    password: await bcrypt.hash(password, 10),
  });
  res.status(201).json(empleado);
});

router.put("/:id", async (req, res) => {
  const { numero, nombre, apellido, turno, rol, password } = req.body;
  const cambios = { numero, nombre, apellido, turno, rol };

  if (password) {
    cambios.password = await bcrypt.hash(password, 10);
  }

  const empleado = await Empleado.findByIdAndUpdate(req.params.id, cambios, {
    new: true,
    runValidators: true,
  });
  if (!empleado) return res.status(404).json({ error: "Empleado no encontrado" });

  res.json(empleado);
});

router.delete("/:id", async (req, res) => {
  if (req.params.id === req.usuario.id) {
    return res.status(400).json({ error: "No puedes eliminar tu propio usuario" });
  }

  const empleado = await Empleado.findByIdAndDelete(req.params.id);
  if (!empleado) return res.status(404).json({ error: "Empleado no encontrado" });

  res.status(204).end();
});

export default router;
