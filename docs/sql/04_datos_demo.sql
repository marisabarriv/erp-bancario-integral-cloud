-- =====================================================================
-- ERP Bancario Integral Cloud — 04 DATOS DE DEMOSTRACIÓN
-- Ejecutar DESPUÉS de 01, 02 y 03. Se ejecuta como administrador en el SQL Editor,
-- por eso puede llamar a las funciones internas (_operacion) para que todo quede
-- registrado, validado, contabilizado y auditado igual que en la operación real.
-- =====================================================================

-- 5 sedes (una por ciudad de operación; renombrar con las ciudades reales si se desea)
insert into oficinas (nombre, ciudad) values
  ('Sede 1 - Principal','Ciudad 1'), ('Sede 2','Ciudad 2'), ('Sede 3','Ciudad 3'),
  ('Sede 4','Ciudad 4'), ('Sede 5','Ciudad 5');

-- 4 canales del enunciado
insert into canales (canal, activo, descripcion) values
  ('oficina', true, 'Oficinas (cajeros y asesores)'),
  ('web', true, 'Portal web / web corporativa'),
  ('movil', true, 'Aplicaciones móviles'),
  ('corporativo', true, 'Portal empresarial / canales corporativos');

-- Clientes de ejemplo (persona y empresa) con KYC aprobado
insert into clientes (tipo, documento, nombre, email, ingresos_mensuales, kyc_estado) values
  ('persona','1001','Ana Gómez','cliente@demo.test', 6000000, 'aprobado'),
  ('persona','1002','Carlos Ruiz', null, 4500000, 'aprobado'),
  ('empresa','900100200','Comercializadora Andina S.A.S.', null, 85000000, 'aprobado'),
  ('persona','1003','Laura Pérez', null, 3000000, 'pendiente');

-- Cuentas y saldos iniciales (depósito por el flujo completo de 4 pasos)
do $$
declare v_cli record; v_cta uuid; v_of uuid;
begin
  select id into v_of from oficinas order by nombre limit 1;
  for v_cli in select id, documento from clientes where kyc_estado = 'aprobado' loop
    insert into cuentas (cliente_id, tipo, numero, oficina_id, tasa_ea)
    values (v_cli.id, 'ahorro', '40' || lpad(v_cli.documento, 8, '0'), v_of, 0.015) returning id into v_cta;
    perform _publicar('CuentaAbierta', 'captacion', v_cta, jsonb_build_object('tipo','ahorro'));
    perform _operacion(v_cta, 'deposito', case when v_cli.documento = '900100200' then 90000000 else 8000000 end,
      'oficina', 1,
      jsonb_build_array(
        jsonb_build_object('cuenta','1105 Caja','debito', case when v_cli.documento = '900100200' then 90000000 else 8000000 end,'credito',0),
        jsonb_build_object('cuenta','2105 Depósitos de ahorro','debito',0,'credito', case when v_cli.documento = '900100200' then 90000000 else 8000000 end)));
  end loop;
end $$;

-- ---------------------------------------------------------------------
-- USUARIOS DE DEMO: créalos primero en Supabase > Authentication > Users > "Add user"
-- (marcar "Auto Confirm User"), con estos correos y una contraseña de prueba que
-- el equipo elija. El trigger crea su perfil con rol 'cliente'; luego ejecuta:
-- ---------------------------------------------------------------------
-- update perfiles set rol = 'asesor'              where email = 'asesor@demo.test';
-- update perfiles set rol = 'cajero'              where email = 'cajero@demo.test';
-- update perfiles set rol = 'analista_credito'    where email = 'analista@demo.test';
-- update perfiles set rol = 'gerente'             where email = 'gerente@demo.test';
-- update perfiles set rol = 'director_financiero' where email = 'director@demo.test';
-- update perfiles set rol = 'oficial_riesgos'     where email = 'riesgos@demo.test';
-- update perfiles set rol = 'oficial_seguridad'   where email = 'seguridad@demo.test';
-- update perfiles set rol = 'auditor'             where email = 'auditor@demo.test';
-- update perfiles set rol = 'admin_ti'            where email = 'admin@demo.test';
-- update perfiles set cliente_id = (select id from clientes where documento = '1001')
--   where email = 'cliente@demo.test';
