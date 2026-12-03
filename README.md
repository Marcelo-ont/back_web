# Empresa BIC: control de etiquetas (backend)

API del sistema de control de etiquetas de producción. Maneja el inicio de sesión, los empleados, los pedidos importados y las etiquetas de cada caja.

- **Frontend:** https://github.com/Marcelo-ont/proyecto_final_web
- **Aplicación desplegada:** https://pajedon.jorgeup.fun

## Tecnologías

| Tecnología | Para qué se usó |
|---|---|
| Node.js + Express | Servidor y rutas de la API |
| MongoDB Atlas + Mongoose | Base de datos en la nube (fuera del servidor) y modelos |
| bcryptjs | Guardar las contraseñas cifradas |
| jsonwebtoken (JWT) | Sesión del usuario y permisos por rol |
| Docker + Docker Compose | 4 contenedores: proxy, front, back y respaldo |

## Estructura

```
back/
├── server.js                 # Arranca Express, conecta a Atlas y registra las rutas
├── config/db.js              # Conexión a MongoDB
├── middleware/auth.js        # Revisa el token y el rol del usuario
├── models/                   # Empleado, Pedido, Etiqueta y Bitacora
├── routes/                   # auth, empleados, pedidos y etiquetas
├── utils/pedidos.js          # Siguiente caja, estatus del pedido y fechas
├── utils/usuariosIniciales.js# Crea los usuarios del equipo la primera vez
├── Dockerfile                # Imagen del backend
├── docker-compose.yml        # Levanta proxy + front + back + respaldo
├── docker-compose.dominio.yml# Ajustes para el dominio (nginx-proxy y red web)
├── proxy/nginx.conf          # Reparte /api al back y lo demás al front
└── respaldo/respaldo.sh      # Respaldo diario de Atlas (contenedor respaldo)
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

| Número | Nombre | Contraseña | Rol |
|---|---|---|---|
| 1 | Marcelo | `admin123` | Administrador |
| 2 | Massimo | `operador123` | Operador |
| 3 | Wyatt | `operador123` | Operador |

Cambia esas contraseñas desde la pantalla **Empleados** después de entrar.

---

## Base de datos: MongoDB Atlas

La base **no** está en el servidor: es un servicio externo, un cluster gratuito **M0** de [MongoDB Atlas](https://www.mongodb.com/atlas) en AWS. El back se conecta con la variable `MONGO_URI` del archivo `.env`:

```
MONGO_URI=mongodb+srv://bic:CONTRASEÑA@cluster0.3bz44j0.mongodb.net/bic?retryWrites=true&w=majority
```

- El usuario `bic` de Atlas solo tiene permiso `readWrite` sobre la base `bic`.
- En Atlas, *Network Access* debe permitir la IP del servidor.
- La cadena se copia de Atlas en **Connect → Drivers**. La parte `/bic` antes del `?` es el nombre de la base.
- El `.env` no se sube a GitHub porque tiene la contraseña.

## Tutorial: correrlo en tu computadora (sin Docker)

Requisitos: Node.js 22 y la cadena `MONGO_URI` de Atlas (o un MongoDB local, por ejemplo `docker run -d -p 27017:27017 mongo:7` con `MONGO_URI=mongodb://localhost:27017/bic`).

```bash
git clone https://github.com/Marcelo-ont/back_web.git back
cd back
npm install
cp .env.example .env      # y pon tu MONGO_URI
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
cp .env.example .env      # pon MONGO_URI y JWT_SECRET
docker compose up -d --build
```

Abre http://localhost. Se levantan cuatro contenedores:

| Contenedor | Qué es |
|---|---|
| `back` | Esta API en el puerto 8000 (solo visible dentro de Docker) |
| `front` | nginx que sirve la app de React ya compilada |
| `proxy` | nginx en el puerto 80: la entrada de todo. Manda `/api` al back y lo demás al front |
| `respaldo` | Imagen `mongo:7`: cada 24 horas hace un `mongodump` de Atlas en la carpeta `respaldos/` |

Comandos útiles:

```bash
docker compose ps          # ver los contenedores
docker compose logs back   # ver los logs de la API
docker compose down        # apagar todo (los datos están en Atlas)
```

## Despliegue: https://pajedon.jorgeup.fun

La app está en una instancia **EC2** (Ubuntu, `t3.micro`) que ya tenía **nginx-proxy** con **Let's Encrypt** en Docker. El dominio se administra en **Cloudflare**.

```
                 ┌──────────────── instancia EC2 ────────────────┐
Navegador ──► Cloudflare ──► nginx-proxy ──► proxy ──┬──► front   │
              (https)                                └──► back ───┼──► MongoDB Atlas
                             respaldo (cada 24 h) ────────────────┼──►   (fuera de AWS EC2)
                 └────────────────────────────────────────────────┘
```

La base de datos es un **servicio web externo** (MongoDB Atlas), fuera de la máquina virtual de AWS.

- `nginx-proxy` ya ocupa los puertos 80 y 443 de la instancia, así que nuestro `proxy` **no publica puertos**: se conecta a la red de Docker `web` y se anuncia con `VIRTUAL_HOST=pajedon.jorgeup.fun`. Eso está en `docker-compose.dominio.yml`.
- `HTTPS_METHOD=noredirect` evita un ciclo de redirecciones: Cloudflare (modo SSL *Flexible*) ya pone el https y le habla a la instancia por http.

### Instalarlo en la instancia

Entra con **EC2 → Conectar → EC2 Instance Connect**:

```bash
# 1. Swap de 2 GB (la t3.micro solo tiene 1 GB de RAM y la compilación se traba sin él)
sudo fallocate -l 2G /swapfile && sudo chmod 600 /swapfile && sudo mkswap /swapfile && sudo swapon /swapfile
echo '/swapfile none swap sw 0 0' | sudo tee -a /etc/fstab

# 2. Descargar los dos repos, uno al lado del otro
mkdir -p ~/bic && cd ~/bic
git clone https://github.com/Marcelo-ont/back_web.git back
git clone https://github.com/Marcelo-ont/proyecto_final_web.git proyecto_final

# 3. El .env: la cadena de Atlas, la clave del JWT y los dos archivos de compose
echo 'MONGO_URI=mongodb+srv://bic:CONTRASEÑA@cluster0.3bz44j0.mongodb.net/bic?retryWrites=true&w=majority' > back/.env
echo "JWT_SECRET=$(openssl rand -hex 32)" >> back/.env
echo "COMPOSE_FILE=docker-compose.yml:docker-compose.dominio.yml" >> back/.env

# 4. Levantar los 4 contenedores (5 a 10 minutos)
cd ~/bic/back
sudo docker compose up -d --build
```

Con `COMPOSE_FILE` en el `.env`, cualquier `docker compose` dentro de `~/bic/back` usa los dos archivos sin escribir `-f`.

Si otro contenedor de la instancia ya usaba el mismo dominio, hay que detenerlo para que nginx-proxy no reparta las visitas entre los dos:

```bash
sudo docker stop NOMBRE && sudo docker update --restart=no NOMBRE
```

### Revisar y actualizar

```bash
cd ~/bic/back
sudo docker compose ps                     # los 4 contenedores
sudo docker compose logs back --tail 20    # logs de la API
curl -H "Host: pajedon.jorgeup.fun" http://localhost/api/   # debe responder {"ok":true}

# después de un cambio en GitHub
cd ~/bic/proyecto_final && git pull
cd ~/bic/back && git pull && sudo docker compose up -d --build
```

### Sin dominio (instancia nueva)

En una instancia sin nginx-proxy basta con `docker compose up -d --build` (sin `COMPOSE_FILE`): el `proxy` publica el puerto 80 y la app abre en `http://IP_PUBLICA`. Al lanzarla:

- **Almacenamiento: 20 GiB.** Las imágenes de Docker y la compilación del front llenan los 8 GiB que vienen por defecto.
- En el grupo de seguridad, **permitir HTTP** (puerto 80).
- Agregar el mismo swap de 2 GB.

Si el disco se llenó (`no space left on device`): agranda el volumen en *EC2 → Volúmenes → Modificar volumen* y luego:

```bash
sudo swapoff /swapfile && sudo rm /swapfile
sudo growpart /dev/nvme0n1 1 && sudo resize2fs /dev/nvme0n1p1
sudo fallocate -l 2G /swapfile && sudo chmod 600 /swapfile && sudo mkswap /swapfile && sudo swapon /swapfile
sudo systemctl restart docker
```

## Respaldos diarios

El contenedor `respaldo` (imagen `mongo:7`, script `respaldo/respaldo.sh`) hace un `mongodump` de Atlas **un minuto después de arrancar y luego cada 24 horas**. Las copias quedan en el servidor, en `respaldos/bic-AAAA-MM-DD.archive`, y las de más de 7 días se borran solas.

```bash
cd ~/bic/back
sudo docker compose logs respaldo     # "Respaldo guardado: ..."
ls respaldos/                         # las copias
```

Para restaurar un respaldo en Atlas:

```bash
cd ~/bic/back
sudo docker compose exec respaldo sh -c 'mongorestore --uri "$MONGO_URI" --archive=/respaldos/bic-AAAA-MM-DD.archive --gzip --drop'
```

## Equipo

Marcelo, Massimo y Wyatt.
