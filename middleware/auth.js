import jwt from "jsonwebtoken";

export function verificarToken(req, res, next) {
  const encabezado = req.headers.authorization || "";
  const token = encabezado.replace("Bearer ", "");

  try {
    req.usuario = jwt.verify(token, process.env.JWT_SECRET);
    next();
  } catch {
    res.status(401).json({ error: "Inicia sesión para continuar" });
  }
}

export function soloRol(rol) {
  return (req, res, next) => {
    if (req.usuario.rol !== rol) {
      return res.status(403).json({ error: "No tienes permiso para esta acción" });
    }
    next();
  };
}
