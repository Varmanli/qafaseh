"use client";
export default function SearchError({ reset }: { reset: () => void }) {
  return <div dir="rtl" role="alert" className="p-10"><p>جست‌وجو اکنون در دسترس نیست؛ لطفاً دوباره تلاش کنید.</p><button onClick={reset}>تلاش دوباره</button></div>;
}
