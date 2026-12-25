import { forbidden } from '../../lib/app-error';
import { toPage } from '../../lib/pagination';
import {
  canManageProducts,
  productPermissions,
  type ProductViewer,
} from '../../lib/product-access';
import type { RequestScope } from '../../lib/request-scope';
import { getEmployeeSummary } from '../auth/auth.service';
import { listProjectOptions } from '../projects/projects.service';
import { listPeopleOptions } from '../users/users.service';
import { productNotFound } from './assets.errors';
import * as productsRepository from './assets.products.repository';
import type { CreateProductInput, ListProductsQuery, UpdateProductInput } from './assets.schema';
import type { Product, ProductFormOptions, ProductRecord } from './assets.types';

// Tab Sản phẩm của /app/assets. Quyền: lib/product-access.ts. RPC kiểm tra lại toàn vẹn dữ liệu: phòng còn hoạt
// động, người phụ trách còn làm việc, dự án cùng phòng, tên không trùng, link http(s).

/** Trường người phụ trách (chính / cùng phụ trách) được sửa; trường khác cần quyền quản lý. */
const CONTENT_FIELDS = new Set<keyof UpdateProductInput>(['url', 'description']);

async function viewerOf({ env, actor }: RequestScope): Promise<ProductViewer> {
  const employee = await getEmployeeSummary(env, actor.id);
  return {
    role: actor.role,
    employeeId: employee?.employeeId ?? null,
    managedDepartmentId: employee?.managedDepartmentId ?? null,
  };
}

const withPermissions = (viewer: ProductViewer, product: ProductRecord): Product => ({
  ...product,
  permissions: productPermissions(viewer, {
    departmentId: product.department.id,
    ownerEmployeeId: product.owner.id,
    memberIds: product.members.map((member) => member.id),
  }),
});

/** Mọi người xem mọi sản phẩm (chưa xoá, phòng chưa xoá) — `{ data, meta: { page, pageSize, total } }`. */
export async function listProducts(scope: RequestScope, query: ListProductsQuery) {
  const [{ rows, total }, viewer] = await Promise.all([
    productsRepository.listProducts(scope.env, query),
    viewerOf(scope),
  ]);
  return toPage(
    rows.map((row) => withPermissions(viewer, row)),
    total,
    { page: query.page, pageSize: query.pageSize },
  );
}

async function loadProduct(scope: RequestScope, productId: string) {
  const [product, viewer] = await Promise.all([
    productsRepository.findProduct(scope.env, productId),
    viewerOf(scope),
  ]);
  if (!product) throw productNotFound();
  return withPermissions(viewer, product);
}

const startsUpper = (value: string) => value.charAt(0) !== value.charAt(0).toLocaleLowerCase('vi');

/** a nên gợi ý hơn b: dùng nhiều hơn; bằng nhau → viết hoa chữ đầu; rồi theo bảng chữ cái. */
const isPreferred = ([a, countA]: [string, number], [b, countB]: [string, number]) =>
  (countA - countB || Number(startsUpper(a)) - Number(startsUpper(b)) || b.localeCompare(a, 'vi')) >
  0;

/** Cách viết nên gợi ý trong các cách viết của cùng một ngành (không phụ thuộc thứ tự DB trả về). */
const preferredSpelling = (counts: Map<string, number>): string =>
  [...counts].reduce((best, entry) => (isPreferred(entry, best) ? entry : best))[0];

/** Ngành nghề khác nhau (không phân biệt hoa thường), theo bảng chữ cái tiếng Việt. */
export function uniqueIndustries(values: string[]): string[] {
  const byKey = new Map<string, Map<string, number>>();
  for (const value of values) {
    const key = value.toLocaleLowerCase('vi');
    const spellings = byKey.get(key) ?? new Map<string, number>();
    spellings.set(value, (spellings.get(value) ?? 0) + 1);
    byKey.set(key, spellings);
  }
  return [...byKey.values()].map(preferredSpelling).sort((a, b) => a.localeCompare(b, 'vi'));
}

/** Người + dự án + gợi ý ngành nghề cho form của một phòng; chỉ người quản lý sản phẩm phòng đó. */
export async function getFormOptions(
  scope: RequestScope,
  departmentId: string,
): Promise<ProductFormOptions> {
  if (!canManageProducts(await viewerOf(scope), departmentId)) throw forbidden();
  const [people, projects, industries] = await Promise.all([
    listPeopleOptions(scope.env),
    listProjectOptions(scope.env, departmentId),
    productsRepository.listIndustries(scope.env),
  ]);
  return { people, projects, industries: uniqueIndustries(industries) };
}

export async function createProduct(scope: RequestScope, input: CreateProductInput) {
  if (!canManageProducts(await viewerOf(scope), input.departmentId)) throw forbidden();
  const productId = await productsRepository.createProduct(scope.env, scope.actor.id, input);
  return loadProduct(scope, productId);
}

/** Người phụ trách chỉ gửi được link / mô tả; gửi trường khác mà không có quyền quản lý → 403. */
export async function updateProduct(
  scope: RequestScope,
  productId: string,
  input: UpdateProductInput,
) {
  const { permissions } = await loadProduct(scope, productId);
  const keys = Object.keys(input) as (keyof UpdateProductInput)[];
  const isContentOnly = keys.every((key) => CONTENT_FIELDS.has(key));
  if (!(isContentOnly ? permissions.canEditContent : permissions.canEdit)) throw forbidden();
  await productsRepository.updateProduct(scope.env, scope.actor.id, productId, input);
  return loadProduct(scope, productId);
}

export async function archiveProduct(scope: RequestScope, productId: string) {
  const { permissions } = await loadProduct(scope, productId);
  if (!permissions.canArchive) throw forbidden();
  await productsRepository.archiveProduct(scope.env, scope.actor.id, productId);
}
