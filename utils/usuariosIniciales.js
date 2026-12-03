import bcrypt from "bcryptjs";
import Empleado from "../models/Empleado.js";

export async function crearUsuariosIniciales() {
  const total = await Empleado.countDocuments();
  if (total > 0) return;

  await Empleado.create([
    {
      numero: 1,
      nombre: "Alejandro",
      apellido: "Briseño",
      turno: "Matutino",
      rol: "administrador",
      password: await bcrypt.hash("admin123", 10),
    },
    {
      numero: 2,
      nombre: "Ramón",
      apellido: "Briseño",
      turno: "Matutino",
      rol: "operador",
      password: await bcrypt.hash("operador123", 10),
    },
  ]);

  console.log("Usuarios iniciales creados (1/admin123 y 2/operador123)");
}
