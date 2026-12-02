export default function AuthLoadingState() {
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex items-center justify-center h-[60vh]"
    >
      <div
        aria-hidden="true"
        className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"
      />
      <span className="sr-only">جاري التحقق من الصلاحيات...</span>
    </div>
  );
}
