import { useId } from 'react';
import { Input } from '@/components/ui';
import type { ProductForm, ProductFormErrors } from '../schemas/product.schema';

interface ProductClientFieldsProps {
  form: ProductForm;
  errors: ProductFormErrors;
  /** Ngành nghề đã có ở sản phẩm khác — gợi ý để viết thống nhất. */
  industries: string[];
  onChange: (changes: Partial<ProductForm>) => void;
}

/** Ô Khách hàng + Ngành nghề (gõ tự do, không bắt buộc; ngành nghề có gợi ý qua <datalist>). */
export function ProductClientFields({
  form,
  errors,
  industries,
  onChange,
}: ProductClientFieldsProps) {
  const industryListId = useId();
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <Input
        label="Khách hàng (tuỳ chọn)"
        placeholder="Ví dụ: Công ty ABC"
        value={form.customerName}
        maxLength={120}
        error={errors.customerName}
        onChange={(event) => onChange({ customerName: event.target.value })}
      />
      <Input
        label="Ngành nghề (tuỳ chọn)"
        placeholder="Ví dụ: Giáo dục"
        value={form.industry}
        maxLength={120}
        list={industryListId}
        autoComplete="off"
        error={errors.industry}
        onChange={(event) => onChange({ industry: event.target.value })}
      />
      <datalist id={industryListId}>
        {industries.map((industry) => (
          <option key={industry} value={industry} />
        ))}
      </datalist>
    </div>
  );
}
