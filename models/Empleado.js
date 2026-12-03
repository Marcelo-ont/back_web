import mongoose from "mongoose";

const empleadoSchema = new mongoose.Schema({
  numero: { type: Number, required: true, unique: true },
  nombre: { type: String, required: true },
  apellido: { type: String, required: true },
  turno: { type: String, enum: ["Matutino", "Vespertino", "Nocturno"], required: true },
  rol: { type: String, enum: ["operador", "administrador"], default: "operador" },
  password: { type: String, required: true },
});

export default mongoose.model("Empleado", empleadoSchema);
