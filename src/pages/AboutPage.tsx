import { CAMPUS_INFO, HERO_CAFE_IMAGE } from '../data/campusData';
import type { PageRoute } from '../types';

export function AboutPage({ onNavigate }: { onNavigate: (route: PageRoute) => void }) {
  return (
    <article className="max-w-5xl mx-auto px-5 sm:px-8 py-12 sm:py-16 space-y-16">
      <header className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
        <div className="lg:col-span-7 space-y-4">
          <p className="text-xs font-medium text-[#B8502F]">About SSU Canteen</p>
          <h1 className="font-display text-4xl sm:text-5xl font-semibold text-[#261C15] leading-[1.1] text-balance">
            Built for warm breaks in the Kangra Valley.
          </h1>
          <p className="text-base text-[#6B5B4E] leading-relaxed max-w-[60ch]">
            Located on the Pathankot–Mandi highway at Palampur, {CAMPUS_INFO.university} serves
            thousands of students across Engineering, Computer Applications, Pharmacy, Management,
            Sciences, and Humanities. SSU Canteen brings our campus dining hall online so every
            lecture break feels unhurried.
          </p>
        </div>
        <div className="lg:col-span-5 rounded-2xl overflow-hidden border border-[#E5DACD] bg-[#F2EAE0] aspect-[4/3]">
          <img
            src={HERO_CAFE_IMAGE}
            alt="Campus cafe seating at Sri Sai University Palampur"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
        </div>
      </header>

      <section className="grid grid-cols-1 md:grid-cols-3 gap-8 pt-10 border-t border-[#E5DACD]">
        <div className="space-y-2">
          <p className="font-mono text-2xl font-semibold text-[#261C15] tabular-nums">
            {CAMPUS_INFO.established}
          </p>
          <h2 className="font-sans text-sm font-semibold text-[#261C15]">
            University Heritage
          </h2>
          <p className="text-sm text-[#6B5B4E] leading-relaxed">
            Sri Sai University was established in Himachal Pradesh with a calm, green campus set
            against the Dhauladhar foothills near Palampur.
          </p>
        </div>
        <div className="space-y-2">
          <p className="font-mono text-2xl font-semibold text-[#261C15] tabular-nums">
            SSU-101+
          </p>
          <h2 className="font-sans text-sm font-semibold text-[#261C15]">
            Token-First Pickup
          </h2>
          <p className="text-sm text-[#6B5B4E] leading-relaxed">
            Every order receives a unique sequential pickup token so students skip crowded lines
            and pay directly at the counter once their tray is ready.
          </p>
        </div>
        <div className="space-y-2">
          <p className="font-mono text-2xl font-semibold text-[#261C15] tabular-nums">
            8:00 AM
          </p>
          <h2 className="font-sans text-sm font-semibold text-[#261C15]">
            Fresh Morning Kitchen
          </h2>
          <p className="text-sm text-[#6B5B4E] leading-relaxed">
            From crispy masala dosa and kulhad chai to comforting Himachali rajma chawal, dishes
            are cooked in batches throughout the teaching day.
          </p>
        </div>
      </section>

      <section className="bg-[#FFFDF9] border border-[#E5DACD] rounded-2xl p-8 sm:p-10 grid grid-cols-1 md:grid-cols-12 gap-8 items-center">
        <div className="md:col-span-8 space-y-3">
          <p className="text-xs font-medium text-[#6B5B4E]">Project Author</p>
          <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#261C15]">
            {CAMPUS_INFO.creatorName} — {CAMPUS_INFO.creatorProgram}
          </h2>
          <p className="text-sm sm:text-base text-[#6B5B4E] leading-relaxed">
            This Canteen Management System was designed and built as a final-year BCA college
            project at {CAMPUS_INFO.university}. It combines real cloud authentication, live order
            status synchronization, role-based administration, and complete institutional policy
            pages into one practical web application.
          </p>
        </div>
        <div className="md:col-span-4 flex flex-col sm:flex-row md:flex-col gap-3">
          <button
            type="button"
            onClick={() => onNavigate('home')}
            className="w-full py-2.5 px-5 text-sm font-medium bg-[#B8502F] text-[#FFFDF9] rounded-lg hover:bg-[#9C4124] transition-colors cursor-pointer"
          >
            Browse Today&apos;s Menu
          </button>
          <button
            type="button"
            onClick={() => onNavigate('contact')}
            className="w-full py-2.5 px-5 text-sm font-medium border border-[#E5DACD] bg-[#FAF6F0] text-[#261C15] rounded-lg hover:bg-[#F2EAE0] transition-colors cursor-pointer"
          >
            Contact the Desk
          </button>
        </div>
      </section>
    </article>
  );
}
