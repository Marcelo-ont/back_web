# Empresa BIC: control de etiquetas (backend)

API del sistema de control de etiquetas de producción. Maneja el inicio de sesión, los empleados, los pedidos importados y las etiquetas de cada caja.

- **Frontend:** https://github.com/Marcelo-ont/proyecto_final_web
- **Aplicación desplegada:** _(pegar aquí la IP o dominio de EC2)_

## Tecnologías

| Tecnología | Para qué se usó |
|---|---|
| Node.js + Express | Servidor y rutas de la API |
| MongoDB + Mongoose | Base de datos y modelos |
| bcryptjs | Guardar las contraseñas cifradas |
| jsonwebtoken (JWT) | Sesión del usuario y permisos por rol |
| Docker + Docker Compose | Contenedores de front, back y base de datos |

## Estructura

```
back/
├── server.js                 # Arranca Express, conecta Mongo y registra las rutas
├── config/db.js              # Conexión a MongoDB
├── middleware/auth.js        # Revisa el token y el rol del usuario
├── models/                   # Empleado, Pedido, Etiqueta y Bitacora
├── routes/                   # auth, empleados, pedidos y etiquetas
├── utils/pedidos.js          # Siguiente caja, estatus del pedido y fechas
├── utils/usuariosIniciales.js# Crea un administrador y un operador la primera vez
├── Dockerfile                # Imagen del backend
├── docker-compose.yml        # Levanta mongo + back + front
└── respaldo.sh               # Respaldo de la base de datos
```

## Reglas del negocio

- **Cajas por pedido:** al importar un pedido se calcula `cajas = cantidad ÷ piezas por caja` (redondeado hacia arriba). La última caja lleva las piezas que sobran.
- **Caja y piezas automáticas:** al generar una etiqueta el sistema asigna la siguiente caja libre del pedido.
- **No se generan etiquetas de más:** si el pedido ya tiene todas sus cajas, la API responde con un error.
- **Estatus del pedido:** cambia solo a `no iniciado` (0 etiquetas), `progreso` o `terminado` (todas las cajas).
- **Eliminar pedidos:** solo si están `no iniciado`.
- **Eliminar etiquetas:** solo el operador, solo las suyas y solo las del día (su turno). El administrador no puede eliminar.
- **Editar etiquetas:** solo pedido, cliente y producto. La caja no se puede repetir dentro de un pedido.
- **Bitácora:** cada edición, reimpresión y eliminación guarda quién lo hizo y cuándo.

## Rutas de la API

Todas empiezan con `/api` y, excepto el login, necesitan el encabezado `Authorization: Bearer <token>`.

| Método | Ruta | Quién | Qué hace |
|---|---|---|---|
| POST | `/auth/login` | Todos | Inicia sesión con `numero` y `password` |
| GET | `/empleados` | Admin | Lista empleados |
| POST | `/empleados` | Admin | Agrega un empleado |
| PUT | `/empleados/:id` | Admin | Edita un empleado |
| DELETE | `/empleados/:id` | Admin | Elimina un empleado |
| GET | `/pedidos` | Todos | Lista pedidos con avance (%) |
| GET | `/pedidos/:id/siguiente` | Todos | Siguiente caja y piezas del pedido |
| POST | `/pedidos/importar` | Admin | Importa pedidos (filas leídas del Excel/CSV) |
| DELETE | `/pedidos/:id` | Admin | Elimina un pedido no iniciado |
| GET | `/etiquetas` | Todos | Operador: las suyas. Admin: todas |
| POST | `/etiquetas` | Operador | Genera la etiqueta de la siguiente caja |
| PUT | `/etiquetas/:id` | Todos | Edita pedido, cliente y producto |
| POST | `/etiquetas/:id/reimpresion` | Todos | Registra una reimpresión |
| DELETE | `/etiquetas/:id` | Operador | Elimina una etiqueta de su turno |
| GET | `/etiquetas/bitacora` | Admin | Historial de cambios |

## Usuarios iniciales

La primera vez que arranca con la base vacía crea:

| Número | Contraseña | Rol |
|---|---|---|
| 1 | `admin123` | Administrador |
| 2 | `operador123` | Operador |

Cambia esas contraseñas desde la pantalla **Empleados** después de entrar.

---

## Tutorial: correrlo en tu computadora (sin Docker)

Requisitos: Node.js 22 y MongoDB corriendo en `localhost:27017` (por ejemplo con `docker run -d -p 27017:27017 mongo:7`).

```bash
git clone https://github.com/Marcelo-ont/back_web.git back
cd back
npm install
cp .env.example .env
npm run dev
```

La API queda en http://localhost:8000/api. Para la interfaz, corre el frontend con `npm run dev` en su carpeta: Vite manda las llamadas a `/api` a este servidor.

## Tutorial: correr todo con Docker Compose

El `docker-compose.yml` construye el frontend desde la carpeta `../proyecto_final`, así que los dos repos deben quedar uno al lado del otro:

```
carpeta/
├── back/              ← este repo
└── proyecto_final/    ← repo del frontend
```

```bash
git clone https://github.com/Marcelo-ont/back_web.git back
git clone https://github.com/Marcelo-ont/proyecto_final_web.git proyecto_final
cd back
docker compose up -d --build
```

Abre http://localhost. Se levantan tres contenedores:

| Contenedor | Qué es |
|---|---|
| `mongo` | Base de datos (los datos se guardan en el volumen `datos_mongo`) |
| `back` | Esta API en el puerto 8000 (solo visible dentro de Docker) |
| `front` | nginx en el puerto 80: sirve la app de React y manda `/api` al back |

Comandos útiles:

```bash
docker compose ps          # ver los contenedores
docker compose logs back   # ver los logs de la API
docker compose down        # apagar todo (los datos se conservan)
```

## Tutorial: desplegar en AWS EC2

1. **Crear la instancia:** en la consola de AWS → EC2 → *Launch instance*. Ubuntu 24.04, tipo `t2.micro` o `t3.small`, crea o elige un *key pair*.
2. **Abrir puertos:** en el *Security group* permite **SSH (22)** desde tu IP y **HTTP (80)** desde cualquier lugar.
3. **Conectarse:**
   ```bash
   ssh -i tu-llave.pem ubuntu@IP_PUBLICA
   ```
4. **Instalar Docker:**
   ```bash
   curl -fsSL https://get.docker.com | sudo sh
   sudo usermod -aG docker ubuntu
   exit
   ```
   Vuelve a conectarte con `ssh` para que tome el permiso.
5. **Clonar y levantar:**
   ```bash
   git clone https://github.com/Marcelo-ont/back_web.git back
   git clone https://github.com/Marcelo-ont/proyecto_final_web.git proyecto_final
   cd back
   echo "JWT_SECRET=$(openssl rand -hex 32)" > .env
   docker compose up -d --build
   ```
6. Abre `http://IP_PUBLICA` en el navegador.

Para actualizar después de un cambio:

```bash
cd ~/proyecto_final && git pull
cd ~/back && git pull && docker compose up -d --build
```

## Respaldos diarios

`respaldo.sh` guarda una copia de la base en `respaldos/bic-AAAA-MM-DD.archive`. Para que corra todos los días a las 2 a.m., en la instancia ejecuta `crontab -e` y agrega:

```
0 2 * * * /home/ubuntu/back/respaldo.sh
```

Para restaurar un respaldo:

```bash
docker compose exec -T mongo mongorestore --archive < respaldos/bic-AAAA-MM-DD.archive
```

## Equipo

Marcelo, Massimo y Wyatt.
