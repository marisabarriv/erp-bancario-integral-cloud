# 08 — Despliegue paso a paso (Supabase + GitHub + Vercel)

Requisitos: cuentas gratuitas en **supabase.com**, **github.com** y **vercel.com** (Vercel puede iniciar sesión con
GitHub), y **Node.js 20 o superior** y **Git** instalados en el computador.

## Paso 1 — Crear el proyecto en Supabase

1. Entra a supabase.com, ve a **New project**, ponle de nombre `erp-bancario` y elige una región cercana (por ejemplo, São Paulo).
2. Define una contraseña para la base de datos y **guárdala** en un gestor de contraseñas, no en el repositorio.
3. Espera 1 o 2 minutos a que el proyecto quede listo.

## Paso 2 — Crear la base de datos

1. En el menú izquierdo abre **SQL Editor** y luego **New query**.
2. Pega el contenido de `sql/01_esquema.sql`, pulsa **Run** y verifica que aparezca "Success".
3. Repite el mismo procedimiento, **en este orden**, con:
   - `sql/02_funciones.sql`
   - `sql/03_seguridad_rls.sql`
   - `sql/04_datos_demo.sql`
   - `sql/05_correcciones.sql` *(agregado al construir el prototipo: corrige la autorización de `abrir_cuenta` y
     `solicitar_credito` y agrega `buscar_cuenta_destino` y `actualizar_cliente`, que usa la app)*
4. Comprueba que todo quedó bien con `select * from v_kpis;` y `select * from eventos;`. Deben devolver filas.

> Si un script falla, lee el mensaje de error. Normalmente indica la línea. No sigas con el siguiente archivo
> hasta corregirlo.

## Paso 3 — Usuarios de demostración (roles)

> **Atajo:** `sql/06_usuarios_demo.sql` hace los puntos 1 a 3 de una vez. Reemplaza solo la contraseña de la
> línea 15 (no la de la línea 19, que es el control) y pulsa **Run**.
> Después ejecuta `sql/07_demo_ampliada.sql` (no pide contraseña): agrega `corporativo@demo.test` y datos de demostración.
> Por último ejecuta `sql/08_subdominios.sql`: tesorería, presupuesto, conciliaciones, expedientes digitales (crea el
> bucket privado `expedientes` de Storage), riesgo operacional y la vista de los modelos predictivos, con sus datos demo.

1. Ve a **Authentication**, luego **Users** y **Add user → Create new user**.
2. Crea estos 10 correos con **Auto Confirm User** activado y una contraseña de prueba **solo para el prototipo**:
   - `cliente@demo.test`
   - `asesor@demo.test`
   - `cajero@demo.test`
   - `analista@demo.test`
   - `gerente@demo.test`
   - `director@demo.test`
   - `riesgos@demo.test`
   - `seguridad@demo.test`
   - `auditor@demo.test`
   - `admin@demo.test`
3. En el SQL Editor, ejecuta las líneas `update perfiles …` que están comentadas al final de `sql/04_datos_demo.sql`
   (quita los `--`). Eso asigna los roles y vincula `cliente@demo.test` con la clienta "Ana Gómez".
4. Ve a **Authentication**, luego **URL Configuration**. En **Site URL** pon la URL de Vercel cuando la tengas
   (paso 6) y agrégala también en **Redirect URLs**.

## Paso 4 — Llaves del proyecto

En **Project Settings → API** copia estos dos valores:
- **Project URL**: va en `NEXT_PUBLIC_SUPABASE_URL`.
- **anon public key**: va en `NEXT_PUBLIC_SUPABASE_ANON_KEY`.

**Nunca uses la `service_role` key en el frontend ni la subas a GitHub.**

## Paso 5 — Repositorio y app en local

```powershell
npx create-next-app@latest erp-bancario --ts --tailwind --app --src-dir --eslint
```
```powershell
cd erp-bancario
```
```powershell
npm install @supabase/supabase-js @supabase/ssr recharts
```

Después:
1. Crea el archivo `.env.local` con las dos variables del paso 4. `.env.local` ya está en `.gitignore`; verifícalo.
2. Copia este paquete en `docs/` y usa el prompt de `07_PROMPT_PARA_AGENTE_IA.md` para construir la app.
3. Pruébala en local con `npm run dev` y abre http://localhost:3000.
4. Antes de subirla, comprueba que compila con `npm run build`.
5. Sube el código a GitHub:
   1. En GitHub, crea un repositorio nuevo llamado `erp-bancario-integral-cloud` (puede ser público para que el profesor lo vea).
   2. Ejecuta en la carpeta del proyecto:
      ```powershell
      git init
      git add .
      git commit -m "Prototipo ERP Bancario Integral Cloud"
      git branch -M main
      git remote add origin https://github.com/<usuario>/erp-bancario-integral-cloud.git
      git push -u origin main
      ```

## Paso 6 — Desplegar en Vercel

1. Entra a vercel.com, ve a **Add New → Project** e importa el repositorio de GitHub.
2. En **Environment Variables** agrega `NEXT_PUBLIC_SUPABASE_URL` y `NEXT_PUBLIC_SUPABASE_ANON_KEY`, para Production y Preview.
3. Pulsa **Deploy**. Al terminar, copia la URL (algo como `https://erp-bancario-xxxx.vercel.app`).
4. Vuelve a Supabase, a **Authentication → URL Configuration**, y pon esa URL en **Site URL** y en **Redirect URLs**.
5. Cada `git push` a `main` vuelve a desplegar automáticamente. Las demás ramas generan URLs de *preview*.

## Paso 7 — Rama de entrega

```powershell
git checkout -b prototipo-final
```
```powershell
git push -u origin prototipo-final
```

Entrega:
- **El link de producción de Vercel.**
- **La URL de la rama:** `https://github.com/<usuario>/erp-bancario-integral-cloud/tree/prototipo-final`.

## Solución de problemas

| Síntoma | Causa probable | Solución |
|---|---|---|
| "No autorizado: se requiere uno de los roles…" | El usuario no tiene el rol asignado | Revisa `select email, rol, cliente_id from perfiles;` |
| El cliente no ve sus cuentas | Su perfil no tiene `cliente_id` | Ejecuta el `update` de vinculación o usa `vincular_usuario_cliente` |
| La build de Vercel falla por variables | Faltan las variables en Vercel | Agrégalas en Settings → Environment Variables y redepliega |
| El login redirige a localhost | La Site URL de Supabase está mal | Corrígela en el paso 3.4 |
| Los eventos no aparecen en vivo | Realtime no está activo en la tabla | Ejecuta `alter publication supabase_realtime add table eventos;` |
