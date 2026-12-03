# Empresa BIC: control de etiquetas (backend)

API del sistema de control de etiquetas de producción. Maneja el inicio de sesión, los empleados, los pedidos importados y las etiquetas de cada caja.

- **Frontend:** https://github.com/Marcelo-ont/proyecto_final_web
- **Aplicación desplegada:** http://3.12.41.78

## Tecnologías

| Tecnología | Para qué se usó |
|---|---|
| Node.js + Express | Servidor y rutas de la API |
| MongoDB + Mongoose | Base de datos y modelos |
| bcryptjs | Guardar las contraseñas cifradas |
| jsonwebtoken (JWT) | Sesión del usuario y permisos por rol |
| Docker + Docker Compose | 4 contenedores: proxy, front, back y base de datos |

## Estructura

```
back/
├── server.js                 # Arranca Express, conecta Mongo y registra las rutas
├── config/db.js              # Conexión a MongoDB
├── middleware/auth.js        # Revisa el token y el rol del usuario
├── models/                   # Empleado, Pedido, Etiqueta y Bitacora
├── routes/                   # auth, empleados, pedidos y etiquetas
├── utils/pedidos.js          # Siguiente caja, estatus del pedido y fechas
├── utils/usuariosIniciales.js# Crea los usuarios del equipo la primera vez
├── Dockerfile                # Imagen del backend
├── docker-compose.yml        # Levanta proxy + front + back + mongo
├── docker-compose.dominio.yml# Ajustes para el dominio (nginx-proxy)
├── proxy/nginx.conf          # Reparte /api al back y lo demás al front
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

| Número | Nombre | Contraseña | Rol |
|---|---|---|---|
| 1 | Marcelo | `admin123` | Administrador |
| 2 | Massimo | `operador123` | Operador |
| 3 | Wyatt | `operador123` | Operador |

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

Abre http://localhost. Se levantan cuatro contenedores:

| Contenedor | Qué es |
|---|---|
| `mongo` | Base de datos (los datos se guardan en el volumen `datos_mongo`) |
| `back` | Esta API en el puerto 8000 (solo visible dentro de Docker) |
| `front` | nginx que sirve la app de React ya compilada |
| `proxy` | nginx en el puerto 80: la entrada de todo. Manda `/api` al back y lo demás al front |

Comandos útiles:

```bash
docker compose ps          # ver los contenedores
docker compose logs back   # ver los logs de la API
docker compose down        # apagar todo (los datos se conservan)
```

## Tutorial: desplegar en AWS EC2

1. **Lanzar la instancia:** consola de AWS → EC2 → *Lanzar instancia*:
   - **Imagen:** Ubuntu Server 24.04 LTS.
   - **Tipo:** `t3.micro` (capa gratuita).
   - **Par de claves:** *Continuar sin un par de claves* (para entrar se usa *EC2 Instance Connect* desde el navegador).
   - **Red:** permitir **SSH** y marcar **Permitir el tráfico de HTTP desde Internet**.
   - **Almacenamiento: 20 GiB.** Con los 8 GiB que vienen por defecto el disco se llena y Mongo no arranca.
2. **Detalles avanzados → Datos de usuario:** pegar este script, que instala todo al arrancar:
   ```bash
   #!/bin/bash
   fallocate -l 2G /swapfile
   chmod 600 /swapfile
   mkswap /swapfile
   swapon /swapfile
   echo '/swapfile none swap sw 0 0' >> /etc/fstab

   curl -fsSL https://get.docker.com | sh
   usermod -aG docker ubuntu

   cd /home/ubuntu
   git clone https://github.com/Marcelo-ont/back_web.git back
   git clone https://github.com/Marcelo-ont/proyecto_final_web.git proyecto_final
   echo "JWT_SECRET=$(openssl rand -hex 32)" > back/.env
   chown -R ubuntu:ubuntu back proyecto_final

   cd back
   docker compose up -d --build
   ```
   El swap de 2 GB es necesario porque la `t3.micro` solo tiene 1 GB de RAM.
3. **Lanzar** y esperar unos **10 minutos** a que el script termine.
4. Abrir `http://IP_PUBLICA` en el navegador (con **http**, no https).

Para revisar o actualizar, entra con **Conectar → EC2 Instance Connect**:

```bash
cd ~/back && sudo docker compose ps          # estado de los contenedores
sudo docker compose logs back --tail 20      # logs de la API
df -h /                                      # espacio en disco

cd ~/proyecto_final && git pull              # actualizar después de un cambio
cd ~/back && git pull && sudo docker compose up -d --build
```

Si el disco se llenó (`no space left on device`): agranda el volumen en *EC2 → Volúmenes → Modificar volumen* y luego:

```bash
sudo swapoff /swapfile && sudo rm /swapfile
sudo growpart /dev/nvme0n1 1 && sudo resize2fs /dev/nvme0n1p1
sudo fallocate -l 2G /swapfile && sudo chmod 600 /swapfile && sudo mkswap /swapfile && sudo swapon /swapfile
sudo systemctl restart docker
cd ~/back && sudo docker compose down --remove-orphans && sudo docker compose up -d
```

## Dominio: pajedon.jorgeup.fun

El dominio apunta (por Cloudflare) a una instancia que ya tiene **nginx-proxy** con Let's Encrypt en la red de Docker `web`. Ahí el contenedor `proxy` no publica el puerto 80; se anuncia a nginx-proxy con `VIRTUAL_HOST` (archivo `docker-compose.dominio.yml`):

```bash
cd ~/bic/back
sudo docker compose -f docker-compose.yml -f docker-compose.dominio.yml up -d --build
```

`HTTPS_METHOD=noredirect` evita el ciclo de redirecciones con Cloudflare en modo SSL *Flexible*.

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
