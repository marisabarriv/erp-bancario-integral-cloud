-- =====================================================================
-- ERP Bancario Integral Cloud — 06 USUARIOS DE DEMO (ejecutar DESPUÉS de 01 a 05)
-- Alternativa a crear los 10 usuarios a mano en Authentication > Users > "Add user".
-- Crea los 10 usuarios ya confirmados (equivale a "Auto Confirm User"), todos con la
-- MISMA contraseña de prueba, y luego asigna los roles (los "update perfiles" de 04).
--
-- ANTES DE EJECUTAR: reemplaza PON_AQUI_LA_CONTRASENA por la contraseña de prueba.
-- La contraseña NO se guarda en el repositorio: va en CREDENCIALES_DEMO.txt (ignorado
-- por git) y se envía al profesor en el mensaje de entrega.
-- Se puede ejecutar varias veces: los correos que ya existen se omiten.
-- =====================================================================

do $$
declare
  v_pw     text := 'PON_AQUI_LA_CONTRASENA';
  v_correo text;
  v_id     uuid;
begin
  if v_pw = 'PON_AQUI_LA_CONTRASENA' or length(v_pw) < 8 then
    raise exception 'Primero reemplaza PON_AQUI_LA_CONTRASENA por la contraseña de prueba';
  end if;

  foreach v_correo in array array[
    'cliente@demo.test','asesor@demo.test','cajero@demo.test','analista@demo.test',
    'gerente@demo.test','director@demo.test','riesgos@demo.test','seguridad@demo.test',
    'auditor@demo.test','admin@demo.test']
  loop
    continue when exists (select 1 from auth.users where email = v_correo);
    v_id := gen_random_uuid();

    insert into auth.users (
      instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
      raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
      confirmation_token, recovery_token, email_change_token_new, email_change)
    values (
      '00000000-0000-0000-0000-000000000000', v_id, 'authenticated', 'authenticated', v_correo,
      extensions.crypt(v_pw, extensions.gen_salt('bf')), now(),
      '{"provider":"email","providers":["email"]}', '{}', now(), now(),
      '', '', '', '');
    -- El trigger on_auth_user_created (02) crea su fila en perfiles con rol 'cliente'.

    insert into auth.identities (user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
    values (v_id, v_id::text,
            jsonb_build_object('sub', v_id::text, 'email', v_correo, 'email_verified', true),
            'email', now(), now(), now());
  end loop;
end $$;

-- Roles (las líneas comentadas al final de 04_datos_demo.sql)
update perfiles set rol = 'asesor'              where email = 'asesor@demo.test';
update perfiles set rol = 'cajero'              where email = 'cajero@demo.test';
update perfiles set rol = 'analista_credito'    where email = 'analista@demo.test';
update perfiles set rol = 'gerente'             where email = 'gerente@demo.test';
update perfiles set rol = 'director_financiero' where email = 'director@demo.test';
update perfiles set rol = 'oficial_riesgos'     where email = 'riesgos@demo.test';
update perfiles set rol = 'oficial_seguridad'   where email = 'seguridad@demo.test';
update perfiles set rol = 'auditor'             where email = 'auditor@demo.test';
update perfiles set rol = 'admin_ti'            where email = 'admin@demo.test';
update perfiles set cliente_id = (select id from clientes where documento = '1001')
  where email = 'cliente@demo.test';

-- Verificación
select email, rol, cliente_id is not null as vinculado from perfiles order by email;
