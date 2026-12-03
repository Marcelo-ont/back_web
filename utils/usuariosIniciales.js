import bcrypt from "bcryptjs";
import Empleado from "../models/Empleado.js";

export async function crearUsuariosIniciales() {
  const total = await Empleado.countDocuments();
  if (total > 0) return;

  await Empleado.create([
    {
      numero: 1,
      nombre: "Marcelo",
      turno: "Matutino",
      rol: "administrador",
      password: await bcrypt.hash("admin123", 10),
    },
    {
      numero: 2,
      nombre: "Massimo",
      turno: "Matutino",
      rol: "operador",
      password: await bcrypt.hash("operador123", 10),
    },
    {
      numero: 3,
      nombre: "Wyatt",
      turno: "Vespertino",
      rol: "operador",
      password: await bcrypt.hash("operador123", 10),
    },
  ]);

  console.log("Usuarios iniciales creados: Marcelo (1), Massimo (2) y Wyatt (3)");
}
