/**
 * Tạo tài khoản OWNER đầu tiên – chạy trên máy chủ/máy dev, nhập tương tác (mật khẩu không hiện ra màn hình).
 *   npm run user:create-owner
 * Không có mật khẩu mặc định; chỉ chạy được khi chưa có OWNER.
 */
import { createInterface } from "node:readline/promises";
import { Writable } from "node:stream";
import { db } from "../src/lib/db";
import { isAppError } from "../src/lib/errors";
import { createFirstOwner } from "../src/modules/auth/server/users";

async function main() {
  if (!process.stdin.isTTY) throw new Error("Cần chạy trong terminal tương tác.");
  let muted = false;
  const output = new Writable({
    write(chunk, _enc, cb) {
      if (!muted) process.stdout.write(chunk);
      cb();
    },
  });
  const rl = createInterface({ input: process.stdin, output, terminal: true });
  const askHidden = async (q: string) => {
    process.stdout.write(q);
    muted = true;
    const v = await rl.question("");
    muted = false;
    process.stdout.write("\n");
    return v;
  };

  const email = await rl.question("Email OWNER: ");
  const name = await rl.question("Họ tên: ");
  const password = await askHidden("Mật khẩu (≥ 12 ký tự): ");
  const confirm = await askHidden("Nhập lại mật khẩu: ");
  rl.close();
  if (password !== confirm) throw new Error("Hai lần nhập mật khẩu không khớp.");

  const user = await createFirstOwner(db, { email, name, password });
  console.log(`Đã tạo OWNER ${user.email}.`);
}

main()
  .catch((e) => {
    console.error(isAppError(e) || e instanceof Error ? `Lỗi: ${e.message}` : e);
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
