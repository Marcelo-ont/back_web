import mongoose from "mongoose";

const bitacoraSchema = new mongoose.Schema({
  accion: { type: String, enum: ["editar", "reimprimir", "eliminar"], required: true },
  folio: { type: Number, required: true },
  empleado: { type: Number, required: true },
  empleadoNombre: { type: String, required: true },
  detalle: { type: String, default: "" },
  fecha: { type: Date, default: Date.now },
});

export default mongoose.model("Bitacora", bitacoraSchema);
