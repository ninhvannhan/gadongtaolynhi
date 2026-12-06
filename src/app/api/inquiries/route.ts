/**
 * POST /api/inquiries – khách gửi yêu cầu đặt hàng (api-specification.md §2).
 * Thứ tự: Origin → kích thước → rate limit IP → Zod → chống spam → idempotency → rate limit SĐT → lưu.
 */
import { after, type NextRequest } from "next/server";
import { jsonError, jsonInternalError, jsonOk } from "@/lib/api-response";
import { db } from "@/lib/db";
import { getServerEnv } from "@/lib/env";
import { AppError } from "@/lib/errors";
import { logger } from "@/lib/logger";
import { hitRateLimit, RATE_LIMITS } from "@/lib/rate-limit";
import { clientIp, isSameOriginRequest, newRequestId, saltedHash } from "@/lib/request";
import { checkSpamSignals } from "@/modules/inquiry/domain/anti-spam";
import { createInquiry, findIdempotentReplay } from "@/modules/inquiry/server/create-inquiry";
import { createInquiryInputSchema } from "@/modules/inquiry/schemas";
import { dispatchPendingNotifications } from "@/modules/notification/server/outbox";
import { buildSenders, configuredChannels } from "@/modules/notification/server/senders";

const MAX_BODY_BYTES = 16 * 1024;

const GENERIC_SPAM = "Chưa gửi được yêu cầu. Vui lòng thử lại hoặc gọi hotline để đặt hàng.";
const RATE_LIMITED =
  "Bạn vừa gửi nhiều yêu cầu. Vui lòng thử lại sau ít phút, hoặc gọi hotline để được hỗ trợ ngay.";

function successBody(inquiryCode: string) {
  return { inquiryCode, redirectTo: `/cam-on?ma=${encodeURIComponent(inquiryCode)}` };
}

export async function POST(req: NextRequest) {
  const requestId = newRequestId();
  try {
    const env = getServerEnv();

    if (!isSameOriginRequest(req.headers, env.SITE_URL)) {
      return jsonError(new AppError("FORBIDDEN", "Yêu cầu không hợp lệ."), requestId);
    }
    if (!req.headers.get("content-type")?.toLowerCase().startsWith("application/json")) {
      return jsonError(new AppError("BAD_REQUEST", "Định dạng dữ liệu không hợp lệ."), requestId);
    }
    const declared = Number(req.headers.get("content-length") ?? 0);
    if (declared > MAX_BODY_BYTES) {
      return jsonError(new AppError("PAYLOAD_TOO_LARGE", "Dữ liệu gửi lên quá lớn."), requestId);
    }
    const raw = await req.text();
    if (Buffer.byteLength(raw) > MAX_BODY_BYTES) {
      return jsonError(new AppError("PAYLOAD_TOO_LARGE", "Dữ liệu gửi lên quá lớn."), requestId);
    }

    const now = new Date();
    const ip = clientIp(req.headers, env.TRUST_PROXY);
    const ipHash = ip ? saltedHash(ip, env.IP_HASH_SALT) : null;

    const ipLimit = await hitRateLimit(db, `inq:ip:${ipHash ?? "unknown"}`, RATE_LIMITS.inquiryPerIp, now);
    if (!ipLimit.ok) {
      logger.info({ requestId, scope: "ip" }, "inquiry.rate_limited");
      return jsonError(
        new AppError("RATE_LIMITED", RATE_LIMITED, { retryAfterSec: ipLimit.retryAfterSec }),
        requestId,
      );
    }

    let json: unknown;
    try {
      json = JSON.parse(raw);
    } catch {
      return jsonError(new AppError("BAD_REQUEST", "Định dạng dữ liệu không hợp lệ."), requestId);
    }
    const parsed = createInquiryInputSchema.safeParse(json);
    if (!parsed.success) {
      const fields: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const path = issue.path.join(".") || "_form";
        fields[path] ??= issue.message;
      }
      return jsonError(new AppError("VALIDATION_ERROR", "Dữ liệu chưa hợp lệ", { fields }), requestId);
    }
    const data = parsed.data;

    const spam = checkSpamSignals(
      { honeypot: data.antiSpam.hp, startedAt: data.antiSpam.startedAt },
      now.getTime(),
    );
    if (!spam.ok) {
      logger.info({ requestId, reason: spam.reason }, "inquiry.spam");
      return jsonError(new AppError("SPAM_DETECTED", GENERIC_SPAM), requestId);
    }

    const replay = await findIdempotentReplay(db, data.idempotencyKey, data.phone);
    if (replay === "conflict") {
      return jsonError(new AppError("CONFLICT", "Yêu cầu không hợp lệ. Vui lòng tải lại trang."), requestId);
    }
    if (replay) return jsonOk(successBody(replay.inquiryCode), 200);

    const phoneLimit = await hitRateLimit(
      db,
      `inq:phone:${saltedHash(data.phone, env.IP_HASH_SALT)}`,
      RATE_LIMITS.inquiryPerPhone,
      now,
    );
    if (!phoneLimit.ok) {
      logger.info({ requestId, scope: "phone" }, "inquiry.rate_limited");
      return jsonError(
        new AppError("RATE_LIMITED", RATE_LIMITED, { retryAfterSec: phoneLimit.retryAfterSec }),
        requestId,
      );
    }

    const senders = buildSenders(env, db);
    const channels = configuredChannels(senders);
    const result = await createInquiry(db, data, {
      now,
      ipHash,
      userAgent: req.headers.get("user-agent"),
      siteHost: new URL(env.SITE_URL).hostname,
      siteUrl: env.SITE_URL,
      allowUnpublished: env.CONTENT_PREVIEW,
      notifyChannels: channels,
    });

    if (!result.ok) {
      if (result.kind === "conflict") {
        return jsonError(
          new AppError("CONFLICT", "Yêu cầu không hợp lệ. Vui lòng tải lại trang."),
          requestId,
        );
      }
      return jsonError(
        new AppError("VALIDATION_ERROR", "Dữ liệu chưa hợp lệ", { fields: result.fields }),
        requestId,
      );
    }

    logger.info(
      {
        requestId,
        inquiryCode: result.inquiryCode,
        products: data.items.map((i) => i.productCode),
        replayed: result.replayed,
      },
      "inquiry.created",
    );
    if (channels.length > 0) {
      // Gửi thông báo sau khi đã trả phản hồi cho khách; lỗi kênh ngoài không ảnh hưởng yêu cầu đã lưu.
      after(async () => {
        try {
          await dispatchPendingNotifications(db, senders, { limit: 10 });
        } catch (e) {
          logger.error({ err: e }, "notify.dispatch.error");
        }
      });
    }
    return jsonOk(successBody(result.inquiryCode), result.replayed ? 200 : 201);
  } catch (e) {
    return jsonInternalError(e, requestId, "inquiry");
  }
}
