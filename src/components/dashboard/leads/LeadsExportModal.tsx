"use client";

import { useEffect, useState } from "react";
import {
  ArrowDownTrayIcon,
  CalendarDaysIcon,
  FunnelIcon,
  Squares2X2Icon,
  XMarkIcon,
} from "@heroicons/react/24/outline";
import LoadingSpinner from "@/components/ui/LoadingSpinner";

interface LeadsExportModalProps {
  onClose: () => void;
  currentFilters: {
    search: string;
    status?: string;
    isLocked?: string;
    source?: string;
  };
  isExporting: boolean;
  onExport: (options: {
    scope: "all" | "filtered";
    dateFrom?: string;
    dateTo?: string;
  }) => void;
}

const STATUS_LABELS: Record<string, string> = {
  pending: "في الانتظار",
  contacted: "تم التواصل",
  converted: "تم الحجز",
  rejected: "غير مهتم",
};

const LOCKED_LABELS: Record<string, string> = {
  true: "تم الاستلام",
  false: "متاح للاستلام",
};

const SOURCE_LABELS: Record<string, string> = {
  "Cairo University": "جامعة القاهرة",
  "Ain Shams University": "جامعة عين شمس",
  website: "الموقع الإلكتروني",
  facebook: "فيسبوك",
  whatsapp: "واتساب",
  messenger: "ماسنجر",
};

export default function LeadsExportModal({
  onClose,
  currentFilters,
  isExporting,
  onExport,
}: LeadsExportModalProps) {
  const searchTerm = currentFilters.search?.trim() || "";
  const hasActiveFilters =
    searchTerm !== "" ||
    Boolean(currentFilters.status) ||
    Boolean(currentFilters.isLocked) ||
    Boolean(currentFilters.source);

  // The modal is mounted on demand, so the initial state doubles as the
  // per-open reset: scope defaults to the current filters when any exist.
  const [scope, setScope] = useState<"all" | "filtered">(
    hasActiveFilters ? "filtered" : "all",
  );
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");

  // ESC closes the modal.
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose();
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [onClose]);

  const filterChips: { key: string; label: string }[] = [];
  if (searchTerm) {
    filterChips.push({ key: "search", label: `البحث: "${searchTerm}"` });
  }
  if (currentFilters.status) {
    filterChips.push({
      key: "status",
      label: `الحالة: ${
        STATUS_LABELS[currentFilters.status] || currentFilters.status
      }`,
    });
  }
  if (currentFilters.isLocked) {
    filterChips.push({
      key: "isLocked",
      label:
        LOCKED_LABELS[currentFilters.isLocked] || currentFilters.isLocked,
    });
  }
  if (currentFilters.source) {
    filterChips.push({
      key: "source",
      label: `المصدر: ${
        SOURCE_LABELS[currentFilters.source] || currentFilters.source
      }`,
    });
  }

  const isRangeInvalid = Boolean(dateFrom && dateTo && dateFrom > dateTo);
  const isScopeInvalid = scope === "filtered" && !hasActiveFilters;
  const isExportDisabled = isExporting || isRangeInvalid || isScopeInvalid;

  const handleExport = () => {
    if (isExportDisabled) return;

    const options: {
      scope: "all" | "filtered";
      dateFrom?: string;
      dateTo?: string;
    } = { scope };

    if (dateFrom) {
      const fromDate = new Date(`${dateFrom}T00:00:00`);
      if (!Number.isNaN(fromDate.getTime())) {
        options.dateFrom = fromDate.toISOString();
      }
    }
    if (dateTo) {
      const toDate = new Date(`${dateTo}T23:59:59.999`);
      if (!Number.isNaN(toDate.getTime())) {
        options.dateTo = toDate.toISOString();
      }
    }

    onExport(options);
  };

  const hasDateRange = Boolean(dateFrom || dateTo);

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-0 sm:p-4">
      <div
        className="fixed inset-0 bg-gray-500/75 backdrop-blur-sm transition-opacity"
        onClick={onClose}
      />

      <div
        role="dialog"
        aria-modal="true"
        aria-label="تصدير العملاء إلى Excel"
        dir="rtl"
        className="relative w-full max-w-2xl max-h-screen sm:max-h-[90vh] overflow-y-auto text-right bg-white shadow-2xl sm:rounded-2xl z-10 animate-in fade-in zoom-in duration-200"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-green-100 rounded-full flex items-center justify-center">
              <ArrowDownTrayIcon className="w-5 h-5 text-green-600" />
            </div>
            <h3 className="text-lg font-bold text-gray-900">
              تصدير العملاء إلى Excel
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-gray-400 hover:text-gray-500 transition-colors"
            aria-label="إغلاق"
          >
            <XMarkIcon className="w-6 h-6" />
          </button>
        </div>

        <div className="px-6 py-5 space-y-6">
          {/* Scope */}
          <div>
            <h4 className="text-sm font-bold text-gray-900 mb-3">
              نطاق التصدير
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setScope("all")}
                aria-pressed={scope === "all"}
                className={`text-right p-4 rounded-xl border transition-all ${
                  scope === "all"
                    ? "border-blue-500 bg-blue-50 ring-1 ring-blue-500"
                    : "border-gray-200 bg-white hover:border-gray-300 hover:bg-gray-50"
                }`}
              >
                <div className="flex items-center gap-2 mb-1">
                  <Squares2X2Icon
                    className={`w-5 h-5 ${
                      scope === "all" ? "text-blue-600" : "text-gray-400"
                    }`}
                  />
                  <span
                    className={`text-sm font-bold ${
                      scope === "all" ? "text-blue-700" : "text-gray-900"
                    }`}
                  >
                    كل البيانات
                  </span>
                </div>
                <p className="text-xs text-gray-500">
                  تصدير جميع العملاء المسجلين
                </p>
              </button>

              <button
                type="button"
                onClick={() => setScope("filtered")}
                disabled={!hasActiveFilters}
                aria-pressed={scope === "filtered"}
                className={`text-right p-4 rounded-xl border transition-all ${
                  !hasActiveFilters
                    ? "border-gray-200 bg-gray-50 opacity-60 cursor-not-allowed"
                    : scope === "filtered"
                      ? "border-blue-500 bg-blue-50 ring-1 ring-blue-500"
                      : "border-gray-200 bg-white hover:border-gray-300 hover:bg-gray-50"
                }`}
              >
                <div className="flex items-center gap-2 mb-1">
                  <FunnelIcon
                    className={`w-5 h-5 ${
                      !hasActiveFilters
                        ? "text-gray-300"
                        : scope === "filtered"
                          ? "text-blue-600"
                          : "text-gray-400"
                    }`}
                  />
                  <span
                    className={`text-sm font-bold ${
                      !hasActiveFilters
                        ? "text-gray-400"
                        : scope === "filtered"
                          ? "text-blue-700"
                          : "text-gray-900"
                    }`}
                  >
                    الفلاتر الحالية
                  </span>
                </div>
                <p
                  className={`text-xs ${
                    hasActiveFilters ? "text-gray-500" : "text-gray-400"
                  }`}
                >
                  تصدير نتائج الفلاتر المطبقة حالياً
                </p>
              </button>
            </div>

            {/* Active filters chips */}
            {scope === "filtered" && filterChips.length > 0 && (
              <div className="flex flex-wrap gap-2 mt-3">
                {filterChips.map((chip) => (
                  <span
                    key={chip.key}
                    className="inline-flex items-center rounded-full bg-blue-50 border border-blue-100 px-3 py-1 text-xs font-medium text-blue-700"
                  >
                    {chip.label}
                  </span>
                ))}
              </div>
            )}

            {scope === "filtered" && filterChips.length === 0 && (
              <p className="mt-3 text-xs text-amber-600">
                لا توجد فلاتر مطبقة حالياً، اختر «كل البيانات» أو قم بتطبيق فلتر
                أولاً.
              </p>
            )}
          </div>

          {/* Date range */}
          <div className="pt-5 border-t border-gray-100">
            <div className="flex items-center justify-between mb-3">
              <h4 className="text-sm font-bold text-gray-900 flex items-center gap-2">
                <CalendarDaysIcon className="w-4 h-4 text-gray-400" />
                فترة التسجيل (اختياري)
              </h4>
              <button
                type="button"
                onClick={() => {
                  setDateFrom("");
                  setDateTo("");
                }}
                disabled={!hasDateRange || isExporting}
                className="inline-flex items-center gap-1 text-xs font-medium text-gray-500 hover:text-gray-700 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
              >
                <XMarkIcon className="w-3.5 h-3.5" />
                مسح
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="leads-export-date-from"
                  className="block text-xs font-medium text-gray-600 mb-1.5"
                >
                  من تاريخ
                </label>
                <input
                  type="date"
                  id="leads-export-date-from"
                  value={dateFrom}
                  onChange={(event) => setDateFrom(event.target.value)}
                  disabled={isExporting}
                  className="block w-full px-3 py-2 border border-gray-300 rounded-lg shadow-sm text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent disabled:bg-gray-100 disabled:cursor-not-allowed"
                />
              </div>
              <div>
                <label
                  htmlFor="leads-export-date-to"
                  className="block text-xs font-medium text-gray-600 mb-1.5"
                >
                  إلى تاريخ
                </label>
                <input
                  type="date"
                  id="leads-export-date-to"
                  value={dateTo}
                  onChange={(event) => setDateTo(event.target.value)}
                  disabled={isExporting}
                  className="block w-full px-3 py-2 border border-gray-300 rounded-lg shadow-sm text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent disabled:bg-gray-100 disabled:cursor-not-allowed"
                />
              </div>
            </div>

            {isRangeInvalid ? (
              <p className="mt-2 text-xs text-red-600">
                تاريخ البداية يجب أن يكون قبل تاريخ النهاية
              </p>
            ) : (
              <p className="mt-2 text-xs text-gray-500">
                يتم تصدير العملاء المسجلين خلال الفترة المحددة بتوقيت جهازك
              </p>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="flex justify-end gap-3 px-6 py-4 border-t border-gray-200 bg-gray-50/50 sm:rounded-b-2xl">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 transition-colors"
          >
            إلغاء
          </button>
          <button
            type="button"
            onClick={handleExport}
            disabled={isExportDisabled}
            className="inline-flex items-center justify-center px-4 py-2 border border-transparent rounded-lg text-sm font-medium text-white bg-green-600 hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-green-500 transition-colors shadow-sm disabled:opacity-60 disabled:cursor-not-allowed"
          >
            {isExporting ? (
              <>
                <LoadingSpinner size="sm" className="ml-2 text-white" />
                جاري التصدير...
              </>
            ) : (
              <>
                <ArrowDownTrayIcon className="w-4 h-4 ml-2" />
                تصدير
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
