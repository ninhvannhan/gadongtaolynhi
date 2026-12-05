import type { Metadata } from "next";
import { ActionForm, FieldError, SubmitButton } from "@/components/admin/action-form";
import { TextArea, TextField } from "@/components/admin/fields";
import { Card, EmptyState, inputCls, Label, Notice, PageHeader, Pill } from "@/components/admin/ui";
import { db } from "@/lib/db";
import { requireAdminPage } from "@/modules/admin/guard";
import { deleteFaqAction, saveFaqAction } from "../actions";

export const metadata: Metadata = { title: "Hỏi đáp (FAQ)" };

type Faq = {
  id: string;
  question: string;
  answer: string;
  productId: string | null;
  sortOrder: number;
  status: string;
};

function FaqFields({ faq, products }: { faq?: Faq; products: { id: string; name: string }[] }) {
  return (
    <div className="grid gap-4">
      {faq && <input type="hidden" name="id" value={faq.id} />}
      <TextField name="question" label="Câu hỏi" required maxLength={300} defaultValue={faq?.question} />
      <TextArea
        name="answer"
        label="Câu trả lời"
        required
        rows={4}
        maxLength={3000}
        defaultValue={faq?.answer}
      />
      <div className="grid gap-4 sm:grid-cols-3">
        <div>
          <Label htmlFor={`p-${faq?.id ?? "new"}`}>Áp dụng cho</Label>
          <select
            id={`p-${faq?.id ?? "new"}`}
            name="productId"
            defaultValue={faq?.productId ?? ""}
            className={inputCls}
          >
            <option value="">Câu hỏi chung (trang chủ)</option>
            {products.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
          <FieldError name="productId" />
        </div>
        <div>
          <Label htmlFor={`s-${faq?.id ?? "new"}`}>Trạng thái</Label>
          <select
            id={`s-${faq?.id ?? "new"}`}
            name="status"
            defaultValue={faq?.status ?? "DRAFT"}
            className={inputCls}
          >
            <option value="DRAFT">Nháp (ẩn)</option>
            <option value="PUBLISHED">Hiển thị</option>
          </select>
        </div>
        <TextField name="sortOrder" label="Thứ tự" type="number" defaultValue={faq?.sortOrder ?? 0} />
      </div>
    </div>
  );
}

export default async function FaqAdminPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  await requireAdminPage({ permission: "content.edit", path: "/admin/noi-dung/faq" });
  const sp = await searchParams;
  const [faqs, products] = await Promise.all([
    db.faq.findMany({ orderBy: [{ productId: { sort: "asc", nulls: "first" } }, { sortOrder: "asc" }] }),
    db.product.findMany({ orderBy: { sortOrder: "asc" }, select: { id: true, name: true } }),
  ]);
  const productName = new Map(products.map((p) => [p.id, p.name]));

  return (
    <>
      <PageHeader
        title="Hỏi đáp (FAQ)"
        description="Câu hỏi chung hiện ở trang chủ; câu hỏi theo sản phẩm hiện ở trang sản phẩm."
      />
      {(sp.them || sp.xoa) && (
        <div className="mb-4">
          <Notice tone="success">{sp.them ? "Đã thêm câu hỏi." : "Đã xóa câu hỏi."}</Notice>
        </div>
      )}
      <div className="grid gap-5">
        <Card title="Danh sách" bodyClassName="grid gap-3">
          {faqs.length === 0 && <EmptyState>Chưa có câu hỏi nào.</EmptyState>}
          {faqs.map((f) => (
            <details key={f.id} className="rounded-sm border border-gray-200 p-4 [&[open]>summary]:mb-4">
              <summary className="flex cursor-pointer flex-wrap items-center gap-2 text-sm">
                <span className="font-semibold text-brown-900">{f.question}</span>
                {f.status === "PUBLISHED" ? <Pill tone="success">Hiển thị</Pill> : <Pill>Nháp</Pill>}
                <Pill tone="brand">{f.productId ? productName.get(f.productId) : "Chung"}</Pill>
              </summary>
              <ActionForm action={saveFaqAction} className="grid gap-4">
                <FaqFields faq={f} products={products} />
                <div>
                  <SubmitButton>Lưu</SubmitButton>
                </div>
              </ActionForm>
              <ActionForm
                action={deleteFaqAction}
                confirm="Xóa câu hỏi này? Không thể hoàn tác."
                className="mt-3"
              >
                <input type="hidden" name="id" value={f.id} />
                <SubmitButton variant="danger">Xóa câu hỏi</SubmitButton>
              </ActionForm>
            </details>
          ))}
        </Card>
        <Card title="Thêm câu hỏi">
          <ActionForm action={saveFaqAction} className="grid gap-4">
            <FaqFields products={products} />
            <div>
              <SubmitButton>Thêm</SubmitButton>
            </div>
          </ActionForm>
        </Card>
      </div>
    </>
  );
}
