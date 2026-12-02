-- =====================================================================
-- ERP Bancario Integral Cloud — 07 DEMO AMPLIADA (ejecutar DESPUÉS de 01 a 06)
-- 1. Crea el actor "cliente corporativo" (corporativo@demo.test) vinculado a la empresa demo,
--    con la MISMA contraseña de prueba de los demás usuarios (copia el hash; aquí no va ninguna
--    contraseña).
-- 2. Carga operaciones de demostración para que ninguna pantalla aparezca vacía: créditos en
--    distintos estados, tabla de amortización con una cuota vencida, un CDT, una cuenta corriente,
--    transferencias, un retiro rechazado y alertas AML.
-- Todo pasa por las MISMAS funciones del core (02 y 05) actuando como cada usuario demo, así que
-- cada operación queda registrada, validada, contabilizada, auditada y publicada como evento.
-- Solo se ejecuta una vez: si ya hay créditos, se detiene sin cambiar nada.
-- =====================================================================

-- ---------- 1. Actor: cliente corporativo -----------------------------
-- (Se omite si el usuario ya existe.)
do $$
declare v_id uuid := gen_random_uuid();
begin
  if exists (select 1 from auth.users where email = 'corporativo@demo.test') then return; end if;
  if not exists (select 1 from auth.users where email = 'cliente@demo.test') then
    raise exception 'Primero ejecuta 06_usuarios_demo.sql';
  end if;

  insert into auth.users (
    instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
    raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
    confirmation_token, recovery_token, email_change_token_new, email_change)
  select '00000000-0000-0000-0000-000000000000', v_id, 'authenticated', 'authenticated',
         'corporativo@demo.test', u.encrypted_password, now(),
         '{"provider":"email","providers":["email"]}', '{}', now(), now(), '', '', '', ''
    from auth.users u where u.email = 'cliente@demo.test';

  insert into auth.identities (user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
  values (v_id, v_id::text,
          jsonb_build_object('sub', v_id::text, 'email', 'corporativo@demo.test', 'email_verified', true),
          'email', now(), now(), now());
end $$;

update clientes set email = 'corporativo@demo.test' where documento = '900100200';
update perfiles set rol = 'cliente', cliente_id = (select id from clientes where documento = '900100200')
  where email = 'corporativo@demo.test';

-- ---------- 2. Operaciones de demostración ----------------------------
-- Actúa como un usuario demo dentro de esta transacción (auth.uid() lee estas variables).
create or replace function pg_temp.como(p_email text) returns void language plpgsql as $$
declare v_id uuid;
begin
  select id into v_id from perfiles where email = p_email;
  if v_id is null then raise exception 'No existe el usuario demo %', p_email; end if;
  perform set_config('request.jwt.claim.sub', v_id::text, true);
  perform set_config('request.jwt.claims', jsonb_build_object('sub', v_id, 'role', 'authenticated')::text, true);
end $$;

do $$
declare
  v_ana uuid; v_carlos uuid; v_emp uuid;
  c_ana uuid; c_carlos uuid; c_emp uuid; c_emp_cte uuid;
  v_cred uuid; v_cuota uuid; v_alerta uuid;
begin
  if exists (select 1 from creditos) then
    raise exception 'La demo ampliada ya está cargada (hay créditos). No se cambió nada.';
  end if;

  select id into v_ana    from clientes where documento = '1001';
  select id into v_carlos from clientes where documento = '1002';
  select id into v_emp    from clientes where documento = '900100200';
  select id into c_ana    from cuentas where cliente_id = v_ana    and tipo = 'ahorro';
  select id into c_carlos from cuentas where cliente_id = v_carlos and tipo = 'ahorro';
  select id into c_emp    from cuentas where cliente_id = v_emp    and tipo = 'ahorro';

  -- UC-003 · El asesor abre una cuenta corriente a la empresa
  perform pg_temp.como('asesor@demo.test');
  c_emp_cte := abrir_cuenta(v_emp, 'corriente', (select id from oficinas order by nombre limit 1));

  -- UC-006 → UC-007 → UC-008/009 · Crédito de libre inversión de Ana: solicitado, aprobado y desembolsado
  v_cred := solicitar_credito(v_ana, 'libre_inversion', 10000000, 12, c_ana);
  perform pg_temp.como('analista@demo.test');
  perform evaluar_credito(v_cred, 'aprobar', 'Capacidad de pago y respaldo en depósitos suficientes');
  perform pg_temp.como('cajero@demo.test');
  perform desembolsar_credito(v_cred, 'oficina');
  -- Simula que el crédito se desembolsó hace 3 meses, para que la cartera muestre una cuota vencida.
  update cuotas set fecha_vencimiento = (fecha_vencimiento - interval '3 months')::date where credito_id = v_cred;
  -- UC-010 · Ana paga la cuota 1 desde la web; la cuota 2 queda vencida
  perform pg_temp.como('cliente@demo.test');
  select id into v_cuota from cuotas where credito_id = v_cred and numero = 1;
  perform pagar_cuota(v_cuota, c_ana, 'web');

  -- UC-004 · Ana constituye un CDT a 360 días desde la app móvil
  perform constituir_cdt(c_ana, 3000000, 0.11, 360, 'movil');

  -- UC-006 · Carlos solicita un crédito vehicular: queda pendiente para el analista
  perform pg_temp.como('asesor@demo.test');
  perform solicitar_credito(v_carlos, 'vehicular', 30000000, 60, c_carlos);

  -- UC-006 → UC-007 · Crédito de la empresa aprobado por el gerente: queda pendiente de desembolso
  --   (al desembolsarlo, el cajero verá la alerta AML de nivel medio por ser >= 10.000.000)
  v_cred := solicitar_credito(v_emp, 'libre_inversion', 80000000, 24, c_emp);
  perform pg_temp.como('gerente@demo.test');
  perform evaluar_credito(v_cred, 'aprobar', 'Aprobado por gerencia (comité)');

  -- UC-010 · Operaciones por distintos canales
  perform pg_temp.como('cajero@demo.test');
  perform transferir(c_carlos, c_ana, 500000, 'oficina');
  perform registrar_operacion(c_ana, 'retiro', 200000, 'oficina');
  perform registrar_operacion(c_carlos, 'retiro', 50000000, 'oficina');   -- RECHAZADA: saldo insuficiente
  perform pg_temp.como('corporativo@demo.test');
  perform transferir(c_emp, c_emp_cte, 15000000, 'corporativo');          -- alerta AML nivel medio
  perform pg_temp.como('cajero@demo.test');
  perform registrar_operacion(c_emp_cte, 'deposito', 4000000, 'corporativo');

  -- UC-013 · El oficial de riesgos cierra la alerta del depósito inicial de la empresa
  perform pg_temp.como('riesgos@demo.test');
  select a.id into v_alerta from alertas_riesgo a join transacciones t on t.id = a.transaccion_id
   where t.cuenta_id = c_emp and t.tipo = 'deposito' order by a.created_at limit 1;
  if v_alerta is not null then
    perform cerrar_alerta(v_alerta, 'Origen de fondos verificado: capital de trabajo de la empresa');
  end if;

  perform set_config('request.jwt.claim.sub', '', true);
  perform set_config('request.jwt.claims', '', true);
end $$;

-- Verificación
select (select count(*) from creditos)                         as creditos,
       (select string_agg(estado::text, ', ' order by estado) from creditos) as estados,
       (select count(*) from cuotas where estado = 'pendiente' and fecha_vencimiento < current_date) as cuotas_vencidas,
       (select count(*) from cdts)                             as cdts,
       (select count(*) from transacciones where estado = 'rechazada') as rechazadas,
       (select count(*) from alertas_riesgo)                   as alertas,
       (select count(*) from eventos)                          as eventos,
       (select rol || ' / ' || coalesce((select nombre from clientes where id = cliente_id), '-')
          from perfiles where email = 'corporativo@demo.test') as corporativo;
