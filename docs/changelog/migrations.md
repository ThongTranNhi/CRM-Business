# Migration

## Cách áp (SQL Editor của Supabase)

Chạy **đúng thứ tự** dưới đây, mỗi lần dán **nguyên một file**. Mỗi file mới (từ 20261006…) bọc trong
`begin; … commit;` — lỗi giữa chừng thì không thay đổi gì. File mới kiểm tra file trước đã chạy chưa;
chưa thì dừng với thông báo `Chạy <tên file> trước`. Lỡ chạy lại một file đã chạy không làm hỏng dữ liệu.

| #   | File                                                  | Ngày chạy (chủ dự án điền) |
| --- | ----------------------------------------------------- | -------------------------- |
| 1   | `20261005120000_employee_directory.sql`               | 06/10/2026                 |
| 2   | `20261005160000_registration_profiles.sql`            | 06/10/2026                 |
| 3   | `20261005200000_username_admin_directory.sql`         | 06/10/2026                 |
| 4   | `20261005210000_sync_local_usernames.sql`             | 06/10/2026                 |
| 5   | `20261006090000_migration_tracking.sql`               | 06/10/2026                 |
| 6   | `20261006090100_departments_optional_manager.sql`     | 06/10/2026                 |
| 7   | `20261006090200_department_management_rpcs.sql`       | 06/10/2026                 |
| 8   | `20261006090300_employee_soft_delete.sql`             | 06/10/2026                 |
| 9   | `20261006090400_employee_restore_previous_status.sql` | 06/10/2026                 |
| 10  | `20261006090500_super_admin_titles.sql`               | 06/10/2026                 |
| 11  | `20261006090600_work_management_tables.sql`           | 06/10/2026                 |
| 12  | `20261006090700_work_management_rpcs.sql`             | 06/10/2026                 |
| 13  | `20261006090800_employee_delete_handover.sql`         | 06/10/2026                 |
| 14  | `20261007090000_task_restore.sql`                     | 07/10/2026                 |
| 15  | `20261007100000_task_trash.sql`                       | 07/10/2026                 |
| 16  | `20261008090000_handover_writable_boards.sql`         | 08/10/2026                 |
| 17  | `20261009090000_projects.sql`                         | 09/10/2026                 |
| 18  | `20261010090000_projects_review_fixes.sql`            | 09/10/2026                 |
| 19  | `20261011090000_my_tasks.sql`                         | 09/10/2026                 |
| 20  | `20261012090000_project_owner_handover.sql`           | 11/10/2026                 |
| 21  | `20261013090000_notifications.sql`                    | 14/10/2026                 |
| 22  | `20261016090000_workload.sql`                         | 17/10/2026                 |
| 23  | `20261017090000_my_task_status_filter.sql`            |                            |
| 24  | `20261018090000_products.sql`                         |                            |
| 25  | `20261022090000_product_kind.sql`                     |                            |
| 26  | `20261023090000_executive_overview.sql`               |                            |
| 27  | `20261103090000_issued_assets.sql`                    | 03/11/2026                 |
| 28  | `20261104090000_task_links.sql`                       | 03/11/2026                 |
| 29  | `20261105090000_employees_own_name_change.sql`        | 05/11/2026                 |
| 30  | `20261109090000_product_portfolio.sql`                |                            |

Sau đó (chỉ môi trường dev): `supabase/seed.sql`, rồi chạy kiểm tra `supabase/tests/soft_delete_views.sql`
`supabase/tests/employee_restore_status.sql` và `supabase/tests/work_management_rpcs.sql`, `supabase/tests/task_restore.sql`, `supabase/tests/task_trash.sql`, `supabase/tests/projects.sql`, `supabase/tests/projects_review_fixes.sql`, `supabase/tests/my_tasks.sql`, `supabase/tests/project_owner_handover.sql`, `supabase/tests/notifications.sql`, `supabase/tests/workload.sql`, `supabase/tests/my_task_status_filter.sql`, `supabase/tests/products.sql`, `supabase/tests/product_kind.sql`, `supabase/tests/product_portfolio.sql`, `supabase/tests/executive_overview.sql`, `supabase/tests/issued_assets.sql`, `supabase/tests/task_links.sql`, `supabase/tests/employees_own_name_change.sql` (tự ROLLBACK, thấy
thông báo `soft_delete_views: đạt`, `employee_restore_status: đạt`, `work_management_rpcs: đạt`, `task_restore: đạt`, `task_trash: đạt`, `projects: đạt`, `projects_review_fixes: đạt`, `my_tasks: đạt`, `project_owner_handover: đạt`, `notifications: đạt`, `workload: đạt`, `my_task_status_filter: đạt`, `products: đạt`, `product_kind: đạt`, `product_portfolio: đạt`, `executive_overview: đạt`, `issued_assets: đạt`, `task_links: đạt`, `employees_own_name_change: đạt` là đúng).

Xem migration đã chạy:

```sql
select name, applied_at from app_private.applied_migrations order by name;
```

## Nhật ký

- `20261105090000_employees_own_name_change.sql` (05/11/2026): `update_own_profile` thêm tham số `new_full_name`
  (mặc định null = giữ tên) — nhân viên tự đổi họ tên ở Hồ sơ của tôi; tên 1–120 ký tự, audit qua trigger
  `employees_audit`. Bỏ chữ ký 4 tham số (API gọi theo tên tham số nên bản API cũ vẫn chạy). Áp **trước** khi deploy
  API mới. Kiểm tra: `supabase/tests/employees_own_name_change.sql`. Đã áp trên dev 05/11/2026.

- `20261104090000_task_links.sql` (link kết quả / tài liệu của công việc, chốt 03/11/2026): bảng `task_links`
  (tối đa 10 link http(s) mỗi task, tên tuỳ chọn, xoá mềm), RPC `crm_add_task_link`, `crm_remove_task_link` ghi
  activity, view `task_cards` thêm cột `link_count` ở cuối. Kiểm tra file trước (`20261103090000`) đã chạy. Áp
  trước khi deploy API (`/api/tasks/:id/links`, board trả `linkCount`). Kiểm tra: `supabase/tests/task_links.sql`.
  Đã áp trên dev 03/11/2026 (QA xác minh, `task_links: đạt`).

- `20261103090000_issued_assets.sql` (Tài sản → Tài sản được cấp, chốt 03/11/2026): bảng `issued_assets`,
  `asset_assignments` (lịch sử cấp / thu hồi; đối tượng sử dụng là cá nhân, phòng ban hoặc công ty; người cấp là
  một nhân viên), view `issued_asset_summaries`, `asset_assignment_rows`, RPC tạo / sửa / xoá / cấp / thu hồi chỉ
  Super Admin / HR Admin, ghi audit. Kiểm tra file trước (`20261023090000`) đã chạy. Áp trước khi deploy API
  (`/api/assets/issued`). Kiểm tra: `supabase/tests/issued_assets.sql`. Đã áp trên dev 03/11/2026.

- `20261023090000_executive_overview.sql` (Đợt 4, Tổng quan điều hành, chốt 22/10/2026): hàm đọc
  `crm_executive_task_stats(period, department_uuid)` — việc tạo trong kỳ tuần / tháng / quý theo phòng; view
  `upcoming_task_rows` (hạn chót 7 ngày tới); index `tasks_department_created_idx`. Không đổi bảng. Kiểm tra file
  trước (`20261022090000`) đã chạy. Áp trước khi deploy API (`/api/overview/executive`). Kiểm tra:
  `supabase/tests/executive_overview.sql`.

- `20261022090000_product_kind.sql` (Tài sản → Sản phẩm, chủ dự án chốt 22/10/2026): thêm Loại sản phẩm
  `products.kind` — `company` (Sản phẩm công ty, mặc định cho mọi sản phẩm cũ) · `partner` (Website doanh nghiệp
  hợp tác); tách khỏi trạng thái. View `product_summaries` thêm cột `kind` ở cuối; `crm_create_product` thêm tham số
  `product_kind` có mặc định (DROP chữ ký 9 tham số — API cũ gọi theo tên vẫn chạy); `crm_update_product` nhận khoá
  `kind`. Kiểm tra file trước (`20261018090000`) đã chạy. Áp trước khi deploy API mới. Kiểm tra:
  `supabase/tests/product_kind.sql`.

- `20261018090000_products.sql` (Tài sản → tab Sản phẩm, chủ dự án chốt 17/10/2026): bảng `products` (link chỉ
  `http(s)://`, trạng thái 4 giá trị, 1 người phụ trách chính, dự án cùng phòng qua khoá ngoại ghép — BR-30),
  `product_members` (người cùng phụ trách, mọi phòng), view `product_summaries`, RPC `crm_create_product`,
  `crm_update_product`, `crm_archive_product` (ghi `audit_logs` cùng giao dịch). RLS bật, chỉ `service_role` đọc.
  Kiểm tra file trước (`20261017090000`) đã chạy. Áp trước khi deploy API (`/api/assets/products`). Kiểm tra:
  `supabase/tests/products.sql`.

- `20261017090000_my_task_status_filter.sql` (Đợt 4 S2, Tổng quan cá nhân): view `my_task_rows` thêm 2 cột ở cuối —
  `is_done_this_week` (xong từ 00:00 Thứ Hai, giờ Việt Nam) và `is_due_soon` (chưa xong, hạn hôm nay → 6 ngày sau).
  `crm_my_task_counts` thêm tham số `task_status`, `done_this_week` (áp vào mọi số đếm) và trả thêm `todo`,
  `in_progress`, `done_this_week`; DROP chữ ký 5 tham số. Không đổi bảng. API cũ vẫn chạy sau khi áp (gọi bằng tên 5
  tham số, tham số mới có mặc định) → **áp migration trước khi deploy API**. Kiểm tra file trước (`20261016090000`)
  đã chạy. Kiểm tra: `supabase/tests/my_task_status_filter.sql`.

- 17/10/2026: đã áp `20261016090000_workload.sql` trên project dev `CRM-Local-company`
  (`umsabjhsemgsbrqmqjgv`). Tracking: `2026-10-16 17:09:05.470156+00` (00:09 ngày 17/10 giờ Việt Nam).
  Đã chạy nguyên `supabase/tests/workload.sql` ở commit `e0d079c`, gồm biên 29/30 ngày và nhân viên không có
  việc; kết quả `workload: đạt`. SELECT chỉ đọc sau ROLLBACK xác nhận view `employee_workload` tồn tại và
  không còn tài khoản test có email `test-load-%@example.test`. Chưa bấm thử trang Khối lượng việc.

- `20261016090000_workload.sql` (Đợt 4 S1, Khối lượng việc): view `employee_workload` — mỗi nhân viên chưa xoá một
  dòng, đếm việc người đó là **người phụ trách chính** trên mọi Dashboard (không cộng việc phối hợp; bỏ task lưu
  trữ và task của phòng đã xoá): `todo_count`, `in_progress_count`, `open_count`, `overdue_count`, `done_30d_count`
  (ngày Việt Nam), kèm `dashboard_id` của phòng nhân viên. Chỉ thêm view, không đổi bảng; dùng index có sẵn
  `tasks_assignee_idx`. Kiểm tra file trước (`20261013090000`) đã chạy. Áp trước khi deploy API (`/api/workload`
  đọc view này). Kiểm tra: `supabase/tests/workload.sql`.

- `20261013090000_notifications.sql` (Đợt 3 S3): bảng `notifications`, view `notification_feed`; trigger trên
  `task_activities` ghi thông báo giao việc / thêm người phối hợp cùng giao dịch; `crm_add_comment` nhận
  `mention_uuids` (DROP chữ ký cũ); RPC `crm_generate_due_notifications` (Cron Trigger 08:00 giờ Việt Nam, không
  tạo trùng) và `crm_mark_notifications_read`. **Áp migration trước khi deploy API**: API mới gửi
  `mention_uuids` và đọc `notification_feed`; API cũ vẫn chạy sau khi áp (tham số mới có mặc định). Kiểm tra:
  `supabase/tests/notifications.sql`.
- 11/10/2026: đã áp `20261012090000_project_owner_handover.sql` trên project dev
  `CRM-Local-company` (`umsabjhsemgsbrqmqjgv`, môi trường dev do chủ dự án xác nhận).
  Bảng tracking ghi `2026-10-10 17:46:06.756748+00`, tương ứng 11/10/2026 giờ Việt Nam.
  Đã chạy nguyên `supabase/tests/project_owner_handover.sql` và thêm một SELECT chỉ đọc sau
  `ROLLBACK` để SQL Editor hiển thị kết quả: `project_owner_handover: đạt`.
  Xác minh view `owned_writable_projects` tồn tại và không còn tài khoản thử có tiền tố `test-poh-`.

- `20261012090000_project_owner_handover.sql` (Đợt 3 S1, BR-53): xoá nhân viên đang làm chủ dự án → người nhận
  bàn giao nhận quyền chủ dự án (view `owned_writable_projects` — dự án chưa lưu trữ, phòng chưa xoá); chủ mới
  chưa là thành viên thì được thêm (audit `project.members`), đổi chủ ghi `project.update`. Người nhận không đủ
  điều kiện Q6 → `HANDOVER_EMPLOYEE_NOT_PROJECT_ELIGIBLE` kèm danh sách dự án (`detail` JSON), không đổi gì;
  `crm_delete_employee` trả thêm `{ ownedProjectCount, handedOverProjectCount }`. Kiểm tra:
  `supabase/tests/project_owner_handover.sql`.

- `20261011090000_my_tasks.sql` (Đợt 3 S2, Việc của tôi): view `my_task_rows` (mỗi dòng = nhân viên × task mình
  phụ trách / phối hợp; bỏ task lưu trữ, phòng đã xoá, board không còn xem được; cờ `is_overdue`, `is_due_today`,
  `is_due_this_week` theo ngày Việt Nam, tuần Thứ Hai → Chủ nhật; `done_column_id`), RPC `crm_my_task_counts` (số
  việc 5 tab trong 1 truy vấn). Chỉ `service_role`. Kiểm tra file trước (`20261010090000`) đã chạy. Kiểm tra:
  `supabase/tests/my_tasks.sql`.
- `20261010090000_projects_review_fixes.sql` (sửa theo review S1): `crm_update_project` — đổi chủ làm chủ mới tự
  vào `project_members` thì ghi audit `project.members` (cũ → mới); `app_private.crm_assert_task_project` đọc dự án
  `FOR SHARE` để không gắn task vào dự án đang bị lưu trữ ở giao dịch khác. Chỉ thay thân hàm. Kiểm tra:
  `supabase/tests/projects_review_fixes.sql` (cuối file có cách thử tay FOR SHARE bằng hai phiên).
- `20261009090000_projects.sql` (Đợt 3 S1, BR-30, BR-31): bảng `projects` (tên không trùng trong phòng khi chưa
  lưu trữ), `project_members` (Q6); khoá ngoại ghép `tasks(project_id, department_id)` → `projects(id,
department_id)`; view `project_summaries` (tiến độ, quá hạn, số thành viên — 1 truy vấn),
  `project_activity_feed` (audit dự án); `task_cards` thêm `project_id`, `project_name`; RPC
  `crm_create_project`, `crm_update_project`, `crm_set_project_members`, `crm_archive_project`,
  `crm_restore_project` (ghi audit); `crm_create_task` thêm `project_uuid` (DROP chữ ký cũ), `crm_update_task`
  nhận khoá `projectId` và ghi activity `project_changed`. Kiểm tra: `supabase/tests/projects.sql`.
- `20261008090000_handover_writable_boards.sql` (sửa review L6, BR-53): view `open_assigned_tasks` — việc
  đang mở trên Dashboard còn ghi được (bỏ phòng đã xoá, BR-06), dùng cho số đếm và bàn giao; người nhận
  không thuộc board → lỗi kèm danh sách việc / Dashboard bị chặn (`detail` JSON); `crm_delete_employee`
  trả `{ openTaskCount, handedOverTaskCount }`. Kiểm tra: `supabase/tests/employee_handover.sql`.
- `20261007100000_task_trash.sql`: thùng rác công việc — view `task_trash` (việc đã xoá kèm cột cũ, người phụ
  trách, người xoá; chỉ `service_role`) cho `GET /api/boards/:boardId/trash`; index
  `tasks_board_archived_idx`. Không đổi dữ liệu.
- `20261007090000_task_restore.sql`: hoàn tác xoá công việc — RPC `crm_restore_task` (về cuối cột cũ, activity
  `restored`, audit `task.restore`); `crm_work_access` thấy task đã lưu trữ (`isArchived`); view `task_cards` thêm
  `created_by` (quyền xoá từng thẻ).
- `20261006090800_employee_delete_handover.sql`: `crm_delete_employee` thêm tham số tuỳ chọn
  `handover_employee_uuid` (BR-53) — chuyển việc đang mở sang người nhận (phải thuộc board của từng việc),
  ghi activity `assignee_changed`, audit ghi `handoverEmployeeId`, `handedOverTaskCount`.
- `20261006090700_work_management_rpcs.sql`: RPC tạo Dashboard + board + 3 cột mặc định (BR-04, BR-10), tạo /
  sửa / kéo thả theo cột / lưu trữ task, người phối hợp, checklist, bình luận trả lời 1 cấp (BR-11 → BR-14, BR-19); `crm_work_access` (dữ liệu để API
  kiểm tra quyền), `crm_list_dashboards` (BR-03, BR-41). Mỗi thao tác ghi `task_activities` cùng giao dịch.
- `20261006090600_work_management_tables.sql`: bảng `department_dashboards`, `boards`, `board_columns`,
  `board_members`, `tasks` (khoá ngoại ghép cột ↔ nhóm trạng thái), `task_collaborators`, `task_checklist_items`,
  `task_comments` (`parent_id`), `task_activities` (chỉ INSERT); view `dashboard_summaries`, `task_cards`, `account_profiles`, `task_activity_feed`,
  `task_comment_feed`.
- `20261006090500_super_admin_titles.sql`: cột `super_admin_allowlist.title` — nhãn hiển thị CEO
  (`jathong0107@gmail.com`) / Master (`thongtran2446@gmail.com`); `crm_session_context` trả thêm `adminTitle`
  (chỉ với `super_admin`). Không đổi quyền.
- `20261006090400_employee_restore_previous_status.sql`: khôi phục nhân viên trả tài khoản về trạng thái
  trước khi xoá (khoá trước khi xoá thì vẫn khoá) thay vì luôn `active`. `crm_delete_employee` lưu
  `previousAccountStatus` vào audit `employee.delete`; `crm_restore_employee` đọc audit gần nhất, không có thì
  `active`, và ghi `restoredAccountStatus` vào audit `employee.restore`.
- `20261006090300_employee_soft_delete.sql`: xoá / khôi phục nhân viên (BR-53) bằng RPC — khoá tài khoản,
  thu hồi phiên, gỡ chức trưởng phòng, audit; mã nhân viên chỉ unique giữa người chưa xoá; view
  `employee_directory`, `active_employees`.
- `20261006090200_department_management_rpcs.sql`: RPC tạo / sửa / chuyển nhân viên / xoá mềm (BR-09,
  chuyển toàn bộ nhân viên sang phòng nhận) / khôi phục phòng ban; thay `crm_admin_update_employee` để
  đổi phòng của trưởng phòng không còn lỗi khoá ngoại.
- `20261006090100_departments_optional_manager.sql`: trưởng phòng tuỳ chọn (BR-08); tên phòng unique
  chỉ giữa phòng chưa xoá; view `active_departments`.
- `20261006090000_migration_tracking.sql`: bảng `app_private.applied_migrations`, ghi nhận 4 migration cũ.

- `20261005210000_sync_local_usernames.sql`: sửa username map khi Auth Admin ghi
  app_metadata sau INSERT, backfill account cũ và RPC kiểm tra username đã tồn tại.

- `20261005200000_username_admin_directory.sql`: username và đăng ký không SMTP,
  phiên đăng nhập có thể thu hồi, bắt buộc đổi mật khẩu tạm, rate limit bền vững,
  RPC quản trị hồ sơ và reset có audit.

- `20261005160000_registration_profiles.sql`: mã nhân viên/chức vụ nullable,
  avatar_path, trigger tạo hồ sơ employee khi signup, backfill giữ quyền cũ,
  private Storage bucket/policy và RPC cập nhật hồ sơ có audit actor.

- `20261005120000_employee_directory.sql`: hồ sơ tối giản, mã nhân viên unique,
  phòng ban với một trưởng phòng cùng phòng, 5 vai trò hệ thống, trạng thái tài khoản,
  audit bất biến, RLS mặc định từ chối và cấp super_admin cho hai Google identity
  được allowlist.
