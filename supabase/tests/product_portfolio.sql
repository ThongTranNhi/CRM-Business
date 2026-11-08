-- Kiểm tra bằng database thật: migration 20261109090000_product_portfolio.sql (Portfolio, Ngành nghề, Khách hàng).
-- Chạy trong SQL Editor ở môi trường dev. Kết thúc bằng ROLLBACK nên không để lại dữ liệu.
-- Thành công: hiện thông báo "product_portfolio: đạt". Sai: dừng bằng exception.
begin;

do $$
declare
  admin_user uuid := gen_random_uuid();
  owner_user uuid := gen_random_uuid();
  department_a uuid := gen_random_uuid();
  owner_employee uuid; old_style_uuid uuid; portfolio_uuid uuid; summary record;
begin
  insert into public.departments (id, name) values (department_a, '[TEST] phòng A ' || department_a);
  insert into auth.users (id, email, raw_app_meta_data, raw_user_meta_data) values
    (admin_user, 'test-pp-admin-' || admin_user || '@example.test', '{}', '{"full_name":"[TEST] admin"}'),
    (owner_user, 'test-pp-1-' || owner_user || '@example.test', '{}', '{"full_name":"[TEST] 1"}');
  update public.app_accounts set role = 'super_admin' where auth_user_id = admin_user;
  update public.employees e set department_id = department_a from public.app_accounts a
  where a.id = e.account_id and a.auth_user_id = owner_user returning e.id into owner_employee;

  -- Cách gọi cũ (không có 2 tham số mới) → ngành nghề, khách hàng để trống.
  old_style_uuid := public.crm_create_product(admin_user, department_a, 'Web công ty',
    'https://company.example.test', null, 'active', owner_employee, null, '{}', 'partner');
  select * into summary from public.product_summaries where id = old_style_uuid;
  if summary.industry is not null or summary.customer_name is not null then
    raise exception 'Cách gọi cũ phải để trống ngành nghề / khách hàng: %', row_to_json(summary);
  end if;

  -- Portfolio có ngành nghề + khách hàng; khoảng trắng thừa bị cắt.
  portfolio_uuid := public.crm_create_product(admin_user, department_a, 'Portfolio kiến trúc',
    'https://portfolio.example.test', null, 'developing', owner_employee, null, '{}', 'portfolio',
    '  Kiến trúc  ', ' Công ty ABC ');
  select * into summary from public.product_summaries where id = portfolio_uuid;
  if summary.kind <> 'portfolio' or summary.industry <> 'Kiến trúc'
      or summary.customer_name <> 'Công ty ABC' then
    raise exception 'Tạo portfolio sai: %', row_to_json(summary);
  end if;
  if not exists (select 1 from public.audit_logs where resource_id = portfolio_uuid
      and action = 'product.create' and new_values ->> 'industry' = 'Kiến trúc'
      and new_values ->> 'customerName' = 'Công ty ABC') then
    raise exception 'Audit tạo thiếu ngành nghề / khách hàng';
  end if;

  -- Chữ rỗng = để trống; quá 120 ký tự bị check chặn.
  perform public.crm_update_product(admin_user, portfolio_uuid, '{"industry":"   "}');
  select * into summary from public.product_summaries where id = portfolio_uuid;
  if summary.industry is not null or summary.customer_name <> 'Công ty ABC' then
    raise exception 'Xoá ngành nghề sai: %', row_to_json(summary);
  end if;
  begin
    perform public.crm_update_product(admin_user, portfolio_uuid,
      jsonb_build_object('customerName', repeat('a', 121)));
    raise exception 'Tên khách hàng quá dài phải bị chặn';
  exception when check_violation then null;
  end;

  -- Sửa: chỉ đổi khoá gửi lên; audit có cả cũ và mới.
  perform public.crm_update_product(admin_user, old_style_uuid,
    '{"industry":"Giáo dục","customerName":"Trung tâm XYZ"}');
  select * into summary from public.product_summaries where id = old_style_uuid;
  if summary.industry <> 'Giáo dục' or summary.customer_name <> 'Trung tâm XYZ'
      or summary.kind <> 'partner' or summary.status <> 'active' then
    raise exception 'Sửa ngành nghề / khách hàng sai: %', row_to_json(summary);
  end if;
  if not exists (select 1 from public.audit_logs where resource_id = old_style_uuid
      and action = 'product.update' and old_values ->> 'industry' is null
      and new_values ->> 'customerName' = 'Trung tâm XYZ') then
    raise exception 'Audit sửa thiếu ngành nghề / khách hàng';
  end if;

  -- Loại không hợp lệ vẫn bị chặn.
  begin
    perform public.crm_update_product(admin_user, old_style_uuid, '{"kind":"vendor"}');
    raise exception 'Loại sai phải bị chặn';
  exception when check_violation then null;
  end;

  -- Chỉ còn một hàm tạo (bản 10 tham số đã bỏ); quyền vẫn chỉ cho service_role.
  if (select count(*) from pg_proc p join pg_namespace n on n.oid = p.pronamespace
      where n.nspname = 'public' and p.proname = 'crm_create_product') <> 1 then
    raise exception 'Còn nhiều hơn một crm_create_product';
  end if;
  -- Tra theo tên (không ghi cứng chữ ký) để migration sau thêm tham số không làm gãy test này.
  if exists (select 1 from pg_proc p join pg_namespace n on n.oid = p.pronamespace
      where n.nspname = 'public' and p.proname = 'crm_create_product'
        and has_function_privilege('authenticated', p.oid, 'execute')) then
    raise exception 'authenticated không được gọi crm_create_product';
  end if;
  if has_function_privilege('authenticated', 'public.crm_update_product(uuid, uuid, jsonb)', 'execute') then
    raise exception 'authenticated không được gọi crm_update_product';
  end if;
  if has_table_privilege('authenticated', 'public.product_summaries', 'select') then
    raise exception 'authenticated không được đọc product_summaries';
  end if;

  raise notice 'product_portfolio: đạt';
end;
$$;

rollback;
