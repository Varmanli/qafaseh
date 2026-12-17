"use client";
export default function ReaderError({ reset }: { reset: () => void }) {
  return <div dir="rtl" role="alert" className="p-10"><p>دریافت متن ممکن نشد.</p><button onClick={reset}>تلاش دوباره</button></div>;
}
