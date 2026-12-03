import mongoose from "mongoose";

mongoose.set("toJSON", {
  virtuals: true,
  versionKey: false,
  transform: (doc, ret) => {
    delete ret._id;
    delete ret.password;
    return ret;
  },
});

export async function conectarDB() {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log("MongoDB conectado");
  } catch (error) {
    console.log("Error al conectar MongoDB:", error.message);
    process.exit(1);
  }
}
