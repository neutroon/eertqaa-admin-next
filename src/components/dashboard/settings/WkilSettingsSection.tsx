"use client";

import { useId, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  FlaskConical,
  KeyRound,
  Link2,
  Loader2,
  MessageCircle,
  Power,
  RefreshCw,
  ShieldAlert,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import {
  useSetWkilEnabled,
  useTestWkilConnection,
  useUpdateWkilSettings,
  useWkilSettings,
} from "@/hooks/useWkilSettings";
import {
  getWkilFieldErrors,
  WkilSettingsView,
  WkilValidationError,
} from "@/services/wkilSettings";

function errorMessage(error: unknown, fallback: string) {
  if (error instanceof Error && error.message) return error.message;
  return fallback;
}

function formatDate(value: string | null) {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleString("ar-EG", { dateStyle: "medium", timeStyle: "short" });
}

export default function WkilSettingsSection() {
  const { data, isLoading, isError, error, refetch, isFetching } = useWkilSettings();

  if (isLoading) return <WkilSettingsSkeleton />;

  if (isError || !data) {
    return (
      <div className="p-12 flex flex-col items-center justify-center text-center space-y-4">
        <div className="h-20 w-20 rounded-full bg-red-50 flex items-center justify-center text-red-600">
          <XCircle className="h-10 w-10" />
        </div>
        <h3 className="text-xl font-bold text-gray-900">تعذر تحميل إعدادات واتساب</h3>
        <p className="text-gray-500 max-w-sm">
          {errorMessage(error, "حدث خطأ أثناء جلب الإعدادات. حاول مرة أخرى.")}
        </p>
        <Button
          onClick={() => refetch()}
          disabled={isFetching}
          className="bg-emerald-600 hover:bg-emerald-700 rounded-xl px-8 h-12 font-bold"
        >
          {isFetching ? (
            <Loader2 className="h-5 w-5 animate-spin" />
          ) : (
            <>
              <RefreshCw className="h-4 w-4" />
              إعادة المحاولة
            </>
          )}
        </Button>
      </div>
    );
  }

  return <WkilSettingsContent settings={data} />;
}

function WkilSettingsSkeleton() {
  return (
    <div className="p-8 space-y-8" aria-busy="true" aria-label="جارٍ تحميل الإعدادات">
      <Skeleton className="h-36 w-full rounded-2xl" />
      <div className="space-y-4">
        <Skeleton className="h-6 w-40" />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-12 w-full rounded-xl" />
          ))}
        </div>
      </div>
      <Skeleton className="h-28 w-full rounded-2xl" />
      <Skeleton className="h-20 w-full rounded-2xl" />
    </div>
  );
}

// ---------------------------------------------------------------------------

interface FormState {
  apiBaseUrl: string;
  integrationKey: string;
  signingSecret: string;
}

function toForm(settings: WkilSettingsView): FormState {
  return {
    apiBaseUrl: settings.apiBaseUrl ?? "",
    integrationKey: settings.integrationKey ?? "",
    signingSecret: "",
  };
}

function isDirty(form: FormState, settings: WkilSettingsView) {
  const saved = toForm(settings);
  return (
    form.apiBaseUrl.trim() !== saved.apiBaseUrl ||
    form.integrationKey.trim() !== saved.integrationKey ||
    form.signingSecret !== ""
  );
}

function WkilSettingsContent({ settings }: { settings: WkilSettingsView }) {
  const [form, setForm] = useState<FormState>(() => toForm(settings));
  // The server copy this form was last synced from. When fresher settings
  // arrive (refetch, another admin), adopt them unless the admin has edits.
  const [syncedFrom, setSyncedFrom] = useState(settings);
  if (settings !== syncedFrom) {
    if (!isDirty(form, syncedFrom)) setForm(toForm(settings));
    setSyncedFrom(settings);
  }
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const updateMutation = useUpdateWkilSettings();
  const testMutation = useTestWkilConnection();
  const enabledMutation = useSetWkilEnabled();

  const anyPending =
    updateMutation.isPending || testMutation.isPending || enabledMutation.isPending;

  const dirty = isDirty(form, settings);
  const isConfigured =
    !!settings.apiBaseUrl && !!settings.integrationKey && settings.hasSigningSecret;

  const setField = <K extends keyof FormState>(key: K, value: FormState[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    setFieldErrors((prev) => {
      if (!(key in prev)) return prev;
      const next = { ...prev };
      delete next[key];
      return next;
    });
  };

  // The server binds the stored secret to its destination, so changing the
  // URL or integration key requires entering the secret again.
  const destinationChanged =
    settings.hasSigningSecret &&
    (form.apiBaseUrl.trim().replace(/\/+$/, "") !== (settings.apiBaseUrl ?? "") ||
      form.integrationKey.trim() !== (settings.integrationKey ?? ""));

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!settings.encryptionReady) return;

    const localErrors: Record<string, string> = {};
    if (!form.apiBaseUrl.trim()) localErrors.apiBaseUrl = "هذا الحقل مطلوب";
    if (!form.integrationKey.trim()) localErrors.integrationKey = "هذا الحقل مطلوب";
    if (!settings.hasSigningSecret && !form.signingSecret) {
      localErrors.signingSecret = "مفتاح التوقيع مطلوب عند الإعداد لأول مرة";
    } else if (destinationChanged && !form.signingSecret) {
      localErrors.signingSecret = "أعد إدخال مفتاح التوقيع عند تغيير رابط الواجهة أو مفتاح التكامل";
    }
    if (Object.keys(localErrors).length) {
      setFieldErrors(localErrors);
      return;
    }

    setFieldErrors({});
    updateMutation.mutate(
      {
        apiBaseUrl: form.apiBaseUrl.trim(),
        integrationKey: form.integrationKey.trim(),
        signingSecret: form.signingSecret || undefined,
      },
      {
        onSuccess: (data) => {
          setForm(toForm(data));
          setSyncedFrom(data);
          toast.success(
            settings.enabled && !data.enabled
              ? "تم حفظ بيانات الاتصال. تم إيقاف الإرسال مؤقتًا حتى تختبر الاتصال من جديد."
              : "تم حفظ بيانات الاتصال بنجاح"
          );
        },
        onError: (error) => {
          const errs = getWkilFieldErrors(error);
          setFieldErrors(errs);
          toast.error(errorMessage(error, "تعذر حفظ بيانات الاتصال"));
        },
      }
    );
  };

  const handleTest = () => {
    testMutation.mutate(undefined, {
      onSuccess: (data) => {
        if (data.validation.status === "passed") {
          toast.success("نجح اختبار الاتصال. يمكنك الآن تفعيل الإرسال.");
        } else {
          toast.error(data.validation.message || "فشل اختبار الاتصال. راجع التفاصيل أدناه.");
        }
      },
      onError: (error) => {
        toast.error(errorMessage(error, "تعذر تشغيل اختبار الاتصال"));
      },
    });
  };

  const handleToggle = () => {
    const next = !settings.enabled;
    enabledMutation.mutate(next, {
      onSuccess: (data) => {
        toast.success(data.enabled ? "تم تفعيل تأكيدات واتساب" : "تم إيقاف تأكيدات واتساب");
      },
      onError: (error) => {
        toast.error(errorMessage(error, "تعذر تغيير حالة التفعيل"));
      },
    });
  };

  return (
    <div className="p-8 space-y-8">
      <StatusHeader settings={settings} />

      {settings.deliveryPaused && (
        <div
          role="alert"
          className="bg-red-50 border border-red-200 rounded-2xl p-4 flex items-start gap-3"
        >
          <ShieldAlert className="h-5 w-5 text-red-600 shrink-0 mt-0.5" />
          <div className="text-sm text-red-800 leading-relaxed space-y-1">
            <p className="font-bold">الإرسال متوقف: تعذّر قراءة مفتاح التوقيع المحفوظ</p>
            <p>
              تغيّر مفتاح التشفير على الخادم، لذلك لا تُرسل أي رسائل حاليًا. أعد إدخال مفتاح
              التوقيع واحفظه، ثم اختبر الاتصال وفعّله من جديد.
            </p>
          </div>
        </div>
      )}

      {!settings.encryptionReady && (
        <div
          role="alert"
          className="bg-amber-50 border border-amber-200 rounded-2xl p-4 flex items-start gap-3"
        >
          <ShieldAlert className="h-5 w-5 text-amber-600 shrink-0 mt-0.5" />
          <div className="text-sm text-amber-800 leading-relaxed space-y-1">
            <p className="font-bold">مفتاح التشفير غير مُهيّأ على الخادم</p>
            <p>
              لا يمكن حفظ بيانات الاتصال حاليًا. يجب على مسؤول الخادم ضبط مفتاح تشفير
              الإعدادات أولًا، ثم أعد تحميل هذه الصفحة.
            </p>
          </div>
        </div>
      )}

      {/* Step 1 */}
      <StepCard step={1} title="بيانات الاتصال" description="أدخل بيانات الربط التي حصلت عليها من وكيل. لغة الرسالة وقالبها يُضبطان من إعدادات الربط داخل وكيل.">
        <form onSubmit={handleSave} className="space-y-6" noValidate>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Field
              id="wkil-api-base-url"
              label="رابط واجهة API"
              icon={Link2}
              error={fieldErrors.apiBaseUrl}
              className="md:col-span-2"
            >
              {(props) => (
                <Input
                  {...props}
                  type="url"
                  dir="ltr"
                  inputMode="url"
                  autoComplete="off"
                  placeholder="https://api.example.com"
                  value={form.apiBaseUrl}
                  onChange={(e) => setField("apiBaseUrl", e.target.value)}
                />
              )}
            </Field>

            <Field
              id="wkil-integration-key"
              label="مفتاح التكامل"
              icon={KeyRound}
              error={fieldErrors.integrationKey}
            >
              {(props) => (
                <Input
                  {...props}
                  dir="ltr"
                  autoComplete="off"
                  spellCheck={false}
                  value={form.integrationKey}
                  onChange={(e) => setField("integrationKey", e.target.value)}
                />
              )}
            </Field>

            <Field
              id="wkil-signing-secret"
              label="مفتاح التوقيع (Signing secret)"
              icon={KeyRound}
              error={fieldErrors.signingSecret}
              hint={
                settings.hasSigningSecret
                  ? destinationChanged
                    ? "غيّرت رابط الواجهة أو مفتاح التكامل، لذا أعد إدخال مفتاح التوقيع"
                    : "اتركه فارغًا للإبقاء على المفتاح الحالي"
                  : "مطلوب عند الإعداد لأول مرة. لا يُعرض المفتاح بعد حفظه."
              }
            >
              {(props) => (
                <Input
                  {...props}
                  type="password"
                  dir="ltr"
                  autoComplete="new-password"
                  placeholder={
                    settings.hasSigningSecret
                      ? settings.signingSecretHint || "••••••••"
                      : ""
                  }
                  value={form.signingSecret}
                  onChange={(e) => setField("signingSecret", e.target.value)}
                />
              )}
            </Field>
          </div>

          {settings.enabled && dirty && (
            <div className="bg-amber-50 border border-amber-100 rounded-2xl p-4 flex items-start gap-3">
              <AlertTriangle className="h-5 w-5 text-amber-600 shrink-0 mt-0.5" />
              <p className="text-sm text-amber-800 leading-relaxed">
                الإرسال مفعّل حاليًا. حفظ هذه التغييرات سيوقف تأكيدات واتساب مؤقتًا حتى
                تختبر الاتصال وتفعّله من جديد.
              </p>
            </div>
          )}

          <div className="flex justify-end">
            <Button
              type="submit"
              disabled={!settings.encryptionReady || anyPending || !dirty}
              className="bg-emerald-600 hover:bg-emerald-700 rounded-xl px-10 h-12 font-bold shadow-lg"
            >
              {updateMutation.isPending ? (
                <Loader2 className="h-5 w-5 animate-spin" />
              ) : (
                "حفظ بيانات الاتصال"
              )}
            </Button>
          </div>
        </form>
      </StepCard>

      {/* Step 2 */}
      <StepCard
        step={2}
        title="اختبار الاتصال"
        description="يتحقق من الإعدادات المحفوظة باستخدام بيانات تجريبية فقط. لا يُرسل أي رسالة واتساب حقيقية ولا يستخدم أي عميل فعلي."
      >
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-3">
            <Button
              type="button"
              onClick={handleTest}
              disabled={!isConfigured || anyPending}
              className="bg-blue-600 hover:bg-blue-700 rounded-xl px-8 h-12 font-bold"
            >
              {testMutation.isPending ? (
                <Loader2 className="h-5 w-5 animate-spin" />
              ) : (
                <>
                  <FlaskConical className="h-4 w-4" />
                  اختبار الاتصال
                </>
              )}
            </Button>
            {!isConfigured && (
              <p className="text-sm text-gray-500">
                احفظ رابط الواجهة ومفتاح التكامل ومفتاح التوقيع أولًا.
              </p>
            )}
            {isConfigured && dirty && (
              <p className="text-sm text-amber-700">
                لديك تغييرات غير محفوظة؛ الاختبار يستخدم الإعدادات المحفوظة فقط.
              </p>
            )}
          </div>

          <ValidationResult settings={settings} />
        </div>
      </StepCard>

      {/* Step 3 */}
      <StepCard
        step={3}
        title="التفعيل"
        description="عند التفعيل تُرسل رسالة تأكيد عبر واتساب لكل عميل محتمل جديد. تأكد أولًا أن الربط مُفعّل داخل وكيل وأن استدعاءات الطلبات (callbacks) معطّلة؛ إذا رفض وكيل الاتصال سيتوقف الإرسال تلقائيًا وتبقى الرسائل معلّقة حتى تعيد الاختبار."
      >
        <EnableToggle
          settings={settings}
          pending={enabledMutation.isPending}
          disabledByOtherAction={updateMutation.isPending || testMutation.isPending}
          onToggle={handleToggle}
        />
      </StepCard>
    </div>
  );
}

// ---------------------------------------------------------------------------

type BadgeKind = "enabled" | "paused" | "disabled" | "needs-test" | "failed";

function getBadge(settings: WkilSettingsView): BadgeKind {
  if (settings.enabled && settings.deliveryPaused) return "paused";
  if (settings.enabled) return "enabled";
  if (settings.validation.status === "failed") return "failed";
  if (settings.validation.status === "never" || settings.validation.status === "stale") {
    return "needs-test";
  }
  return "disabled";
}

const BADGES: Record<BadgeKind, { label: string; className: string; icon: typeof CheckCircle2 }> = {
  enabled: {
    label: "مفعّل",
    className: "bg-green-50 text-green-700 border-green-100",
    icon: CheckCircle2,
  },
  paused: {
    label: "متوقف مؤقتًا",
    className: "bg-red-50 text-red-700 border-red-100",
    icon: ShieldAlert,
  },
  disabled: {
    label: "غير مفعّل",
    className: "bg-gray-100 text-gray-600 border-gray-200",
    icon: Power,
  },
  "needs-test": {
    label: "يحتاج إلى اختبار",
    className: "bg-amber-50 text-amber-700 border-amber-100",
    icon: Clock,
  },
  failed: {
    label: "فشل الاختبار",
    className: "bg-red-50 text-red-700 border-red-100",
    icon: XCircle,
  },
};

function StatusHeader({ settings }: { settings: WkilSettingsView }) {
  const badge = BADGES[getBadge(settings)];
  const stats = settings.stats?.last24h ?? { accepted: 0, pending: 0, failed: 0 };
  const updated = formatDate(settings.updatedAt);

  return (
    <div className="rounded-2xl border border-gray-200/70 bg-gradient-to-br from-emerald-50/60 to-white p-6 space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="h-14 w-14 rounded-2xl bg-emerald-600 flex items-center justify-center text-white shadow-lg">
            <MessageCircle className="h-7 w-7" />
          </div>
          <div className="space-y-1">
            <h2 className="text-2xl font-bold text-gray-900">تأكيدات واتساب عبر وكيل</h2>
            <p className="text-gray-500 font-medium text-sm">
              إرسال رسالة تأكيد تلقائية لكل عميل محتمل جديد.
            </p>
          </div>
        </div>
        <span
          className={cn(
            "inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold border",
            badge.className
          )}
        >
          <badge.icon className="h-3.5 w-3.5" />
          {badge.label}
        </span>
      </div>

      <div>
        <p className="text-xs font-bold text-gray-500 mb-2">آخر 24 ساعة</p>
        <div className="grid grid-cols-3 gap-3">
          <StatTile label="تم القبول" value={stats.accepted} className="text-green-700" />
          <StatTile label="قيد الانتظار" value={stats.pending} className="text-amber-700" />
          <StatTile label="فشل" value={stats.failed} className="text-red-700" />
        </div>
      </div>

      {updated && <p className="text-xs text-gray-400">آخر تحديث للإعدادات: {updated}</p>}
    </div>
  );
}

function StatTile({ label, value, className }: { label: string; value: number; className: string }) {
  return (
    <div className="rounded-xl bg-white border border-gray-100 p-3 text-center">
      <p className={cn("text-2xl font-bold tabular-nums", className)}>
        {value.toLocaleString("ar-EG")}
      </p>
      <p className="text-xs font-bold text-gray-500">{label}</p>
    </div>
  );
}

function StepCard({
  step,
  title,
  description,
  children,
}: {
  step: number;
  title: string;
  description?: string;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-2xl border border-gray-200/70 p-6 space-y-5">
      <div className="flex items-start gap-3">
        <span className="h-8 w-8 shrink-0 rounded-full bg-gray-900 text-white flex items-center justify-center text-sm font-bold">
          {step.toLocaleString("ar-EG")}
        </span>
        <div className="space-y-1">
          <h3 className="text-lg font-bold text-gray-900">
            الخطوة {step.toLocaleString("ar-EG")} – {title}
          </h3>
          {description && <p className="text-sm text-gray-500 leading-relaxed">{description}</p>}
        </div>
      </div>
      {children}
    </section>
  );
}

interface FieldControlProps {
  id: string;
  "aria-invalid"?: boolean;
  "aria-describedby"?: string;
  className: string;
}

function Field({
  id,
  label,
  icon: Icon,
  error,
  hint,
  className,
  children,
}: {
  id: string;
  label: string;
  icon?: typeof Link2;
  error?: string;
  hint?: string;
  className?: string;
  children: (props: FieldControlProps) => React.ReactNode;
}) {
  const describedBy = [error ? `${id}-error` : null, hint ? `${id}-hint` : null]
    .filter(Boolean)
    .join(" ");
  return (
    <div className={cn("space-y-2", className)}>
      <Label htmlFor={id} className="text-gray-700 font-bold">
        {label}
      </Label>
      <div className="relative">
        {Icon && (
          <Icon className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400 pointer-events-none" />
        )}
        {children({
          id,
          "aria-invalid": error ? true : undefined,
          "aria-describedby": describedBy || undefined,
          className: cn(
            "h-12 rounded-xl",
            Icon && "pr-10",
            error && "border-red-300 focus-visible:ring-red-200"
          ),
        })}
      </div>
      {hint && (
        <p id={`${id}-hint`} className="text-xs text-gray-500">
          {hint}
        </p>
      )}
      {error && (
        <p id={`${id}-error`} className="text-xs font-bold text-red-600">
          {error}
        </p>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------

function describeValidationError(err: WkilValidationError) {
  const subject = err.field
    ? { kind: "الحقل", name: err.field }
    : err.placeholder
      ? { kind: "المتغير", name: err.placeholder }
      : err.component
        ? { kind: "المكوّن", name: err.component }
        : null;
  return {
    subject,
    component: err.field || err.placeholder ? err.component : undefined,
    reason: err.reason,
    paths: err.paths?.filter(Boolean) ?? [],
  };
}

function ValidationResult({ settings }: { settings: WkilSettingsView }) {
  const v = settings.validation;
  const checkedAt = formatDate(v.checkedAt);

  if (v.status === "never") {
    return (
      <p className="text-sm text-gray-500">لم يتم اختبار الاتصال بعد.</p>
    );
  }

  if (v.status === "stale") {
    return (
      <div className="rounded-xl bg-amber-50 border border-amber-100 p-4 text-sm text-amber-800 flex items-start gap-2">
        <Clock className="h-4 w-4 shrink-0 mt-0.5" />
        <p>
          تغيّرت بيانات الاتصال منذ آخر اختبار{checkedAt ? ` (${checkedAt})` : ""}. شغّل
          الاختبار من جديد قبل التفعيل.
        </p>
      </div>
    );
  }

  if (v.status === "passed") {
    return (
      <div className="rounded-xl bg-green-50 border border-green-100 p-4 space-y-3">
        <div className="flex items-center gap-2 text-green-800 font-bold">
          <CheckCircle2 className="h-5 w-5" />
          نجح الاختبار
        </div>
        <ul className="text-sm text-green-800 space-y-1">
          <li>بنية البيانات: {v.schemaValid === false ? "غير صالحة" : v.schemaValid ? "صالحة" : "—"}</li>
          <li>القالب: {v.templateReady === false ? "غير جاهز" : v.templateReady ? "جاهز" : "—"}</li>
          {checkedAt && <li>وقت الاختبار: {checkedAt}</li>}
        </ul>
        {v.preview && (
          <div className="space-y-1">
            <p className="text-xs font-bold text-green-900">معاينة الرسالة (ببيانات تجريبية)</p>
            <div
              dir="auto"
              className="whitespace-pre-wrap rounded-lg bg-white border border-green-100 p-3 text-sm text-gray-800 leading-relaxed"
            >
              {v.preview}
            </div>
          </div>
        )}
      </div>
    );
  }

  // failed
  return (
    <div className="rounded-xl bg-red-50 border border-red-100 p-4 space-y-3" role="status">
      <div className="flex items-center gap-2 text-red-800 font-bold">
        <XCircle className="h-5 w-5" />
        فشل الاختبار
      </div>
      <div className="text-sm text-red-800 space-y-1">
        {v.message && <p>{v.message}</p>}
        <p className="text-xs text-red-700">
          {v.code && (
            <>
              رمز الخطأ: <bdi className="font-mono">{v.code}</bdi>
            </>
          )}
          {v.code && v.httpStatus != null && " · "}
          {v.httpStatus != null && (
            <>
              حالة HTTP: <bdi className="font-mono">{v.httpStatus}</bdi>
            </>
          )}
        </p>
        {checkedAt && <p className="text-xs text-red-700">وقت الاختبار: {checkedAt}</p>}
      </div>
      {v.errors?.length > 0 && (
        <ul className="text-sm text-red-800 space-y-1.5 list-disc pr-5">
          {v.errors.map((err, i) => {
            const d = describeValidationError(err);
            return (
              <li key={i}>
                {d.subject ? (
                  <>
                    {d.subject.kind} <bdi className="font-mono">{d.subject.name}</bdi>
                  </>
                ) : (
                  "خطأ"
                )}
                {d.component && (
                  <>
                    {" "}
                    (في <bdi className="font-mono">{d.component}</bdi>)
                  </>
                )}
                {d.reason && (
                  <>
                    : <bdi className="font-mono">{d.reason}</bdi>
                  </>
                )}
                {d.paths.length > 0 && (
                  <span className="block text-xs text-red-700">
                    المسارات: <bdi className="font-mono">{d.paths.join(", ")}</bdi>
                  </span>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------

function EnableToggle({
  settings,
  pending,
  disabledByOtherAction,
  onToggle,
}: {
  settings: WkilSettingsView;
  pending: boolean;
  disabledByOtherAction: boolean;
  onToggle: () => void;
}) {
  const labelId = useId();
  const descId = useId();
  const on = settings.enabled;
  const blocked = !on && !settings.canEnable;
  const disabled = blocked || pending || disabledByOtherAction;

  return (
    <div className="flex items-start justify-between gap-4">
      <div className="space-y-1">
        <p id={labelId} className="font-bold text-gray-900">
          {on ? "تأكيدات واتساب مفعّلة" : "تأكيدات واتساب متوقفة"}
        </p>
        <p id={descId} className="text-sm text-gray-500 leading-relaxed">
          {blocked
            ? "لا يمكن التفعيل قبل نجاح اختبار الاتصال بالإعدادات الحالية. أكمل الخطوة ٢ أولًا."
            : on
              ? "يمكنك الإيقاف في أي وقت؛ الرسائل المعلّقة تتوقف مؤقتًا ولا تُحذف."
              : "الاتصال مُختبر وجاهز. فعّل الإرسال لبدء تأكيد العملاء الجدد."}
        </p>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={on}
        aria-labelledby={labelId}
        aria-describedby={descId}
        disabled={disabled}
        onClick={onToggle}
        className={cn(
          "relative inline-flex h-8 w-14 shrink-0 items-center rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2",
          on ? "bg-emerald-600" : "bg-gray-300",
          disabled ? "opacity-50 cursor-not-allowed" : "cursor-pointer"
        )}
      >
        <span
          className={cn(
            "inline-flex h-6 w-6 items-center justify-center rounded-full bg-white shadow transition-transform",
            // RTL: "on" sits at the visual left.
            on ? "-translate-x-7" : "-translate-x-1"
          )}
        >
          {pending && <Loader2 className="h-3.5 w-3.5 animate-spin text-gray-500" />}
        </span>
      </button>
    </div>
  );
}
